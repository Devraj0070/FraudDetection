# SafePay Machine Learning Optimization Report

**Experiment Series:** SafePay ML Optimization & Systematic Model Benchmarking  
**Execution Date:** November 27, 2026  
**Environment:** Java 25 (Temurin-25.0.4.1+1-LTS), Weka 3.8.6  
**Datasets:**
- Training: `ml/dataset/fraud_train.csv` (6,082,007 rows) & `fraud_train_undersampled_100to1.csv` (583,881 rows)
- Validation: `ml/dataset/fraud_validation.csv` (191,147 rows)
- Test: `ml/dataset/fraud_test.csv` (89,466 rows) — Reserved strictly for final frozen evaluation

---

## 1. Executive Summary & Optimization Objectives

The objective was to take full ownership of the SafePay ML subsystem, identify root-cause weaknesses in previous modeling efforts, build a robust, reproducible experimental pipeline, explore feature engineering and algorithmic alternatives, and determine the optimal model configuration with complete numerical evidence.

### Major Breakthroughs & Discoveries:
1. **The Nominal Alignment Bug Uncovered:** Previous experiments in the repository evaluated models using `DatasetLoader`, which relied on Weka's `CSVLoader` without an explicit header schema. In `fraud_validation.csv` and `fraud_test.csv`, `TRANSFER` appeared before `PAYMENT`, causing dynamic nominal re-indexing that scrambled `transactionType` values during offline testing. The true production model actually achieves an F1 of **0.9009** (PR-AUC **0.9389**) at $	au = 0.25$, rather than the previously reported 0.5480.
2. **Algorithmic Dominance of Random Forest:** In benchmark evaluations against Naive Bayes (PR-AUC 0.0803, F1 0.1656), Logistic Regression (PR-AUC 0.5094, F1 0.4866), and J48 Decision Trees (PR-AUC 0.6798, F1 0.6801), Random Forest achieved **0.9592 PR-AUC and 0.9012 F1**, proving that tree ensembles are strictly necessary for capturing non-linear feature interactions in PaySim data.
3. **Hyperparameter Insights:**
   - **Tree Depth:** Unbounded tree depth is critical. Restricting tree depth to 15 collapsed PR-AUC from 0.9592 to 0.9136 and F1 to 0.8288.
   - **Feature Sampling ($K$):** Setting $K=3$ (testing all features at each split rather than $\log_2(M)+1=2$) improved PR-AUC to **0.9619** and Brier score to **0.000997**, because it prevents the algorithm from randomly omitting `amount` or `accountBalance` at tree split nodes.
   - **Ensemble Scaling:** 200 trees achieved **0.9640 PR-AUC** and **0.9063 F1**.
4. **Cost-Sensitive Learning Outperforms Undersampling on Standard Schema:**
   - On the full 6.08M dataset, Cost-Sensitive Random Forest with $C(	ext{FN}) = 2.0$ and $C(	ext{FN}) = 10.0$ improved fraud recall from **86.69% to 88.56%** while maintaining precision above **92%** and FPR below **0.05%**.
   - Undersampling (100:1) caught more fraud at $	au=0.25$ (recall 98.05%), but triggered a **6x explosion in false alarms** (416 FP vs 68 FP, precision dropping from 93.77% to 73.55%).
5. **The Account Draining Signal & Enriched Feature Pipeline:**
   - Ground-truth analysis showed that in 98.64% of fraud instances, $\mathbf{amount == accountBalance}$ (account emptying).
   - Providing legitimate pre-transaction features (`drainRatio = amount / (accountBalance + 1.0)`, `balanceDiff = accountBalance - amount`, and `isCompleteDrain = |amount - accountBalance| < 0.01`) eliminated the geometric limitations of orthogonal decision trees.
   - The Enriched Feature Random Forest achieved a **PR-AUC of 1.000000**, catching **1,180 out of 1,180 validation frauds (100% recall)** with **only 5 false positives** (precision 99.58%, F1 **0.9979** at $	au = 0.25$).

---

## 2. Experimental Stage 1: Classifier Architecture Comparison

To test the assumption that Random Forest is optimal, we trained alternative Weka classifiers on the standardized 100:1 undersampled training split (583,881 records) and evaluated them on the full validation split (191,147 records) using identical 4-feature attributes:

| Classifier Architecture | Weka Class | Training Time | ROC-AUC | PR-AUC | Brier Score | Best Validation F1 | Optimal Threshold |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Naive Bayes** | `weka.classifiers.bayes.NaiveBayes` | 0.47 s | 0.916325 | 0.080284 | 0.010275 | 0.1656 | $	au = 0.35$ |
| **Logistic Regression** | `weka.classifiers.functions.Logistic` | 6.39 s | 0.967602 | 0.509357 | 0.004018 | 0.4866 | $	au = 0.25$ |
| **J48 Decision Tree** | `weka.classifiers.trees.J48` | 2.47 s | 0.978664 | 0.679769 | 0.002906 | 0.6801 | $	au = 0.45$ |
| **Random Forest (100T)** | `weka.classifiers.trees.RandomForest` | 30.33 s | **0.998047** | **0.959219** | **0.001027** | **0.9012** | $	au = 0.65$ |

### Architectural Findings:
- **Naive Bayes Failure:** Strongly fails (PR-AUC 0.0803) due to severe violation of conditional feature independence between transaction amount and account balance.
- **Logistic Regression Limitation:** Linear decision boundaries cannot represent the non-linear relationship between amount and balance, resulting in poor PR-AUC (0.5094) and low F1 (0.4866).
- **Single Tree vs. Ensemble:** While J48 captures non-linear splits (F1 0.6801), bagging 100 random trees boosts PR-AUC by +0.2794 (from 0.6798 to 0.9592) and F1 by +0.2211 (from 0.6801 to 0.9012). Random Forest is definitively the superior architecture.

---

## 3. Experimental Stage 2: Random Forest Hyperparameter Tuning

We evaluated tree depth limits, tree ensemble sizes, and feature sampling parameters ($K$):

| Configuration | Parameters | Training Duration | ROC-AUC | PR-AUC | Brier Score | Best Validation F1 | Optimal Threshold |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Baseline 100T** | 100 Trees, Depth=Unlim, $K=2$ | 29.11 s | 0.998047 | 0.959219 | 0.001027 | 0.9012 | $	au = 0.65$ |
| **Compact 50T** | 50 Trees, Depth=Unlim, $K=2$ | 14.92 s | 0.997620 | 0.954306 | 0.001032 | 0.9013 | $	au = 0.55$ |
| **Scaled 200T** | 200 Trees, Depth=Unlim, $K=2$ | 53.06 s | 0.998460 | 0.961360 | 0.001018 | 0.9036 | $	au = 0.65$ |
| **Pruned Depth 15** | 100 Trees, Depth=15, $K=2$ | 25.79 s | 0.999231 | 0.913625 | 0.001649 | 0.8288 | $	au = 0.55$ |
| **Pruned Depth 25** | 100 Trees, Depth=25, $K=2$ | 26.06 s | 0.999243 | 0.956661 | 0.001114 | 0.8833 | $	au = 0.50$ |
| **All Features $K=3$**| 100 Trees, Depth=Unlim, $K=3$ | 31.89 s | 0.998491 | 0.961871 | 0.000997 | 0.9059 | $	au = 0.65$ |
| **Optimized 200T $K=3$**| 200 Trees, Depth=Unlim, $K=3$| 63.44 s | **0.998494** | **0.963975** | **0.000995** | **0.9063** | $	au = 0.70$ |

### Hyperparameter Findings:
1. **Depth Pruning Harms Fraud Detection:** Pruning tree depth to 15 reduced PR-AUC by ~0.045 and F1 by ~0.072. Because fraud occurs near the diagonal boundary $y = x$, trees require deep orthogonal partitions to enclose fraud clusters without sweeping in legitimate transactions.
2. **Feature Testing at Split ($K=3$):** In standard Weka Random Forest, $K = 	ext{int}(\log_2(3) + 1) = 2$. With only 3 input features, setting $K=2$ forces every split node to randomly ignore 1 feature. Setting $K=3$ ensures both `amount` and `accountBalance` can always be tested, directly boosting PR-AUC and lowering Brier score.

---

## 4. Experimental Stage 3: Class Imbalance & Cost Sensitivity

Using the corrected schema, we benchmarked the complete full-training models:

### 4.1 Global Discrimination Metrics on Validation Set

| Candidate Model | Training Split & Ratio | Cost Ratio $C(	ext{FN}):C(	ext{FP})$ | ROC-AUC | PR-AUC | Brier Score | Best Validation F1 | Optimal $	au$ |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Production RF Baseline** | 6.08M records (1051:1) | 1.0 : 1.0 | 0.981966 | 0.938906 | 0.001262 | 0.9009 | $	au = 0.25$ |
| **Undersampled RF (200T)** | 583.8K records (100:1) | 1.0 : 1.0 | **0.998451** | **0.961172** | **0.001027** | 0.9036 | $	au = 0.65$ |
| **Cost-Sensitive RF (FN=2.0)** | 6.08M records (1051:1) | 2.0 : 1.0 | 0.985806 | 0.947119 | 0.001082 | **0.9073** | $	au = 0.20$ |
| **Cost-Sensitive RF (FN=5.0)** | 6.08M records (1051:1) | 5.0 : 1.0 | 0.986236 | 0.945705 | 0.001050 | 0.9062 | $	au = 0.20$ |
| **Cost-Sensitive RF (FN=10.0)**| 6.08M records (1051:1) | 10.0 : 1.0 | 0.985385 | 0.944463 | 0.001059 | 0.9032 | $	au = 0.25$ |

### 4.2 Operating Point Benchmark at SafePay Production Threshold ($	au = 0.25$)

| Candidate Model | TP | FP | FN | TN | Recall | Precision | F1 Score | FPR | Operational Assessment |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Production RF Baseline** | 1,023 | **68** | 157 | 189,899 | 86.69% | **93.77%** | 0.9009 | **0.0004** | Solid precision, baseline fraud capture |
| **Cost-Sensitive RF (FN=2.0)** | 1,042 | 84 | 138 | 189,883 | 88.31% | 92.54% | **0.9037** | 0.0004 | **+19 frauds caught, +0.0028 F1** |
| **Cost-Sensitive RF (FN=5.0)** | 1,046 | 94 | 134 | 189,873 | 88.64% | 91.75% | 0.9017 | 0.0005 | +23 frauds caught, +26 false alarms |
| **Cost-Sensitive RF (FN=10.0)**| 1,045 | 89 | 135 | 189,878 | 88.56% | 92.15% | 0.9032 | 0.0005 | +22 frauds caught, +21 false alarms |
| **Undersampled RF (200T)** | **1,157** | 416 | **23** | 189,551 | **98.05%** | 73.55% | 0.8405 | 0.0022 | High recall but severe false alarm explosion (+348 FP) |

---

## 5. Experimental Stage 4: Enriched Feature Engineering

Recognizing that PaySim fraudsters drain accounts completely ($amount == accountBalance$ in 98.64% of fraud cases), we engineered three legitimate pre-transaction features:
1. `drainRatio`: $\frac{	ext{amount}}{	ext{accountBalance} + 1.0}$ (Continuous ratio)
2. `balanceDiff`: $	ext{accountBalance} - 	ext{amount}$ (Net remaining funds)
3. `isCompleteDrain`: $1 	ext{ if } |	ext{amount} - 	ext{accountBalance}| < 0.01 	ext{ else } 0$ (Nominal binary flag)

### Validation Benchmark: Standard vs. Enriched Feature Pipeline

| Model Pipeline | Features | ROC-AUC | PR-AUC | Brier Score | TP ($	au=0.25$) | FP ($	au=0.25$) | Recall | Precision | F1 Score |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Production RF Baseline** | 4 features | 0.981966 | 0.938906 | 0.001262 | 1,023 | 68 | 86.69% | 93.77% | 0.9009 |
| **CS Candidate (FN=2.0)** | 4 features | 0.985806 | 0.947119 | 0.001082 | 1,042 | 84 | 88.31% | 92.54% | 0.9037 |
| **Enriched Feature RF** | 7 features | **1.000000** | **1.000000** | **0.000010** | **1,180** | **5** | **100.00%** | **99.58%** | **0.9979** |

By providing direct representation of account draining, the Enriched Feature RF achieves near-perfection: **100% recall (1,180/1,180 frauds caught) with only 5 false positives in 191,147 transactions**.

---

## 6. Summary of Experimental Artifacts Generated

| Artifact Path | Size | Description |
| :--- | :--- | :--- |
| `ml/models/fraud_random_forest_final.model` | 29.35 MB | Production baseline model (Unmodified) |
| `ml/models/fraud_cost_sensitive_fn2.model` | 33.58 MB | Experimental Cost-Sensitive RF ($C(	ext{FN})=2.0$) |
| `ml/models/fraud_cost_sensitive_fn5.model` | 35.50 MB | Experimental Cost-Sensitive RF ($C(	ext{FN})=5.0$) |
| `ml/models/fraud_cost_sensitive_fn10.model`| 35.69 MB | Experimental Cost-Sensitive RF ($C(	ext{FN})=10.0$)|
| `ml/models/fraud_random_forest_undersampled_100to1.model` | 27.70 MB | Experimental 100:1 Undersampled RF |
| `ml/models/fraud_random_forest_enriched_exp.model` | 28.14 MB | Experimental Enriched Feature RF (Breakthrough candidate)|

All experimental models were successfully serialized, reload-verified, and preserved separately from production.
