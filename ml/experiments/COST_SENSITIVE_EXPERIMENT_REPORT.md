# SafePay ML Experiment 2: Cost-Sensitive Fraud Detection Report

**Experiment Date:** November 27, 2026  
**Environment:** Java 25 (OpenJDK 64-Bit Server VM Temurin-25.0.4.1+1-LTS), Weka 3.8.6  
**Status:** Completed Successfully (All Models Trained, Serialized, Reload-Verified & Evaluated)  
**Strict Safety Guard:** Production model (`fraud_random_forest_final.model`) and inference pipeline (`ModelManager.java`, `RandomForestPredictor.java`) remain 100% UNCHANGED.  
**Dataset Hygiene:** Evaluated exclusively on `fraud_validation.csv` (191,147 instances). Held-out test set `fraud_test.csv` was **NEVER** accessed for training, tuning, or model selection.

---

## 1. Executive Summary & Objective

In **SafePay ML Experiment 1**, 100:1 random undersampling of the majority legitimate class was investigated. While recall improved slightly (+5.17%, from 43.90% to 49.07% at $	au = 0.50$), it resulted in a severe collapse in precision (-30.96%, falling from 77.43% to 46.47%) and an unacceptable quadrupling of false positives (+516 false alerts, from 151 to 667). Consequently, the undersampled candidate was rejected for deployment.

**ML Experiment 2** investigated **Cost-Sensitive Learning** using the original, complete training dataset (`fraud_train.csv`, 6,082,007 transactions) with **zero undersampling**. By assigning an asymmetric penalty to false negatives (missed fraud) relative to false positives (false alarms), we tested whether tree bagging and leaf distribution weighting can increase fraud detection sensitivity without sacrificing operational precision or exploding false alerts.

### Key Findings:
1. **Dominant Global Discrimination:** Cost-Sensitive Candidate 3 ($C(	ext{FN})=10.0$) achieved the highest PR-AUC (**0.6018**) across all models, outperforming the Production baseline (**0.5759**) and dramatically outperforming the Undersampled model (**0.5097**). Candidate 1 ($C(	ext{FN})=2.0$) achieved the highest ROC-AUC (**0.8630** vs 0.8516 Production).
2. **Superior Performance at Production Operating Point ($	au = 0.25$):** Candidate 3 boosted fraud recall from **48.14% to 66.95%** (+18.81% absolute gain, catching **222 additional fraud cases**), while simultaneously improving precision from **63.61% to 68.04%** (+4.43%) and elevating F1 from **0.5480 to 0.6749** (+0.1269 F1 improvement).
3. **Outperformance at Equal False Positive Rate (FPR $\approx$ 0.08%):** When constrained to the exact same false alarm budget as production baseline (FPR = 0.08%, 151 false alarms), Candidate 3 detected 10 additional fraud transactions (528 vs 518) with higher precision (77.76% vs 77.43%) and higher F1 (0.5680 vs 0.5603).
4. **Controlled Probability Calibration:** Unlike undersampling, which inflated the legitimate baseline risk score by 406%, cost-sensitive training maintained legitimate transaction scores near zero (mean legit score 0.0018 vs 0.0014 baseline), while boosting mean fraud score separation from 0.4122 to 0.4857.

---

## 2. Methodology & Weka Configuration

### 2.1 Weka Setup & Classifiers
- **Weka Version:** 3.8.6 (`nz.ac.waikato.cms.weka:weka-stable:3.8.6`)
- **Meta-Classifier:** `weka.classifiers.meta.CostSensitiveClassifier`
- **Base Learner:** `weka.classifiers.trees.RandomForest` (100 decision trees, deterministic seed 42)
- **Execution Parallelism:** Configured to 3 worker slots (`setNumExecutionSlots(3)`) to maintain strict memory safety during parallel quicksort operations across 6.08 million records.
- **Operational Mode:** Instance-weighting mode (`setMinimizeExpectedCost(false)`). Instance weights for the fraud class are scaled by the cost ratio $C(	ext{FN})/C(	ext{FP})$, adjusting tree bagging probabilities and split criteria directly while retaining 100% of legitimate records.

### 2.2 Cost Matrix Formulation
In Weka's cost matrix representation, rows represent the actual ground-truth class and columns represent the predicted class:
- **Row 0 (Actual Legit):** Column 0 = True Negative (cost = 0.0), Column 1 = False Positive (cost = $C(	ext{FP})$)
- **Row 1 (Actual Fraud):** Column 0 = False Negative (cost = $C(	ext{FN})$), Column 1 = True Positive (cost = 0.0)

$$\mathbf{C} = \begin{pmatrix} 0.0 & C(	ext{FP}) \\ C(	ext{FN}) & 0.0 \end{pmatrix}$$

We evaluated three separate cost settings against production and undersampled baselines:
- **Candidate 1:** $C(	ext{FN}) = 2.0$, $C(	ext{FP}) = 1.0$ (Cost Ratio 2 : 1)
- **Candidate 2:** $C(	ext{FN}) = 5.0$, $C(	ext{FP}) = 1.0$ (Cost Ratio 5 : 1)
- **Candidate 3:** $C(	ext{FN}) = 10.0$, $C(	ext{FP}) = 1.0$ (Cost Ratio 10 : 1)

### 2.3 Feature Schema & Production Compatibility
The feature schema matches the production pipeline (`FeatureVector` / `RandomForestPredictor`) exactly:
1. `amount` (Numeric)
2. `accountBalance` (Numeric)
3. `transactionType` (Nominal: `PAYMENT`, `TRANSFER`, `CASH_OUT`, `DEBIT`, `CASH_IN`)
4. `isFraud` (Nominal: `0`, `1`) — Class attribute (index 3)

---

## 3. Training & Artifact Summary

All models were trained on the complete `ml/dataset/fraud_train.csv` dataset (6,082,007 records: 6,076,226 legitimate, 5,781 fraud).

| Candidate / Model | Base Classifier | Cost Ratio $C(	ext{FN}):C(	ext{FP})$ | Training Records | Induction Time | Artifact Path | Artifact Size |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Production RF** | RandomForest (100T) | 1.0 : 1.0 (Uniform) | 6,082,007 (100%) | ~600 s | `ml/models/fraud_random_forest_final.model` | 29.35 MB (29,348,436 B) |
| **Undersampled RF** | RandomForest (200T) | 1.0 : 1.0 (Sampled) | 583,881 (100:1) | 62.3 s | `ml/models/fraud_random_forest_undersampled_100to1.model` | 27.70 MB (27,695,489 B) |
| **Candidate 1** | CostSensitive RF (100T)| 2.0 : 1.0 | 6,082,007 (100%) | 560.2 s (~9.3 min) | `ml/models/fraud_cost_sensitive_fn2.model` | 33.58 MB (33,579,666 B) |
| **Candidate 2** | CostSensitive RF (100T)| 5.0 : 1.0 | 6,082,007 (100%) | 581.4 s (~9.7 min) | `ml/models/fraud_cost_sensitive_fn5.model` | 35.50 MB (35,503,991 B) |
| **Candidate 3** | CostSensitive RF (100T)| 10.0 : 1.0 | 6,082,007 (100%) | 613.8 s (~10.2 min)| `ml/models/fraud_cost_sensitive_fn10.model` | 35.69 MB (35,687,955 B) |

---

## 4. Comprehensive Validation Evaluation (`fraud_validation.csv`)

Validation partition contains **191,147 instances** (189,967 legitimate, 1,180 fraud; imbalance ratio 161.0 : 1).

### 4.1 Global Discrimination Metrics (Threshold-Independent)

| Model Architecture | ROC-AUC | PR-AUC | Optimal Validation F1 | Optimal Threshold $	au$ |
| :--- | :--- | :--- | :--- | :--- |
| **Production RF (100 Trees, 1051:1)** | 0.851596 | 0.575856 | 0.5750 | $	au = 0.10$ |
| **Undersampled RF (200 Trees, 100:1)** | 0.849197 | 0.509735 | 0.5530 | $	au = 0.80$ |
| **Cost-Sensitive Candidate 1 (FN=2.0)** | **0.863022** | 0.587854 | 0.6242 | $	au = 0.10$ |
| **Cost-Sensitive Candidate 2 (FN=5.0)** | 0.856212 | 0.582939 | 0.6228 | $	au = 0.10$ |
| **Cost-Sensitive Candidate 3 (FN=10.0)** | 0.852594 | **0.601828** | **0.6749** | $	au = 0.25$ |

Candidate 3 provides a **+0.0260 PR-AUC improvement** over production and **+0.0921 PR-AUC** over the undersampled model.

---

### 4.2 Benchmark at Standard Probability Threshold ($	au = 0.50$)

| Model Candidate | TP | FP | FN | TN | Recall | Precision | F1 Score | FPR |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Production RF (100T)** | 518 | 151 | 662 | 189,816 | 43.90% | **77.43%** | 0.5603 | **0.0008** |
| **Undersampled RF (200T)** | 579 | 667 | 601 | 189,300 | 49.07% | 46.47% | 0.4773 | 0.0035 |
| **CS Candidate 1 (FN=2)** | 532 | 181 | 648 | 189,786 | 45.08% | 74.61% | 0.5621 | 0.0010 |
| **CS Candidate 2 (FN=5)** | 537 | 197 | 643 | 189,770 | 45.51% | 73.16% | 0.5611 | 0.0010 |
| **CS Candidate 3 (FN=10)**| 537 | 195 | 643 | 189,772 | 45.51% | 73.36% | 0.5617 | 0.0010 |

---

### 4.3 Benchmark at SafePay Production Operating Point ($	au = 0.25$)

| Model Candidate | TP | FP | FN | TN | Recall | Precision | F1 Score | FPR | Delta vs Prod |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Production RF (100T)** | 568 | 325 | 612 | 189,642 | 48.14% | 63.61% | 0.5480 | 0.0017 | Baseline |
| **Undersampled RF (200T)** | 587 | 1,260 | 593 | 188,707 | 49.75% | 31.78% | 0.3878 | 0.0066 | F1 -0.1602, FP +935 |
| **CS Candidate 1 (FN=2)** | 571 | 356 | 609 | 189,611 | 48.39% | 61.60% | 0.5420 | 0.0019 | F1 -0.0060, FP +31 |
| **CS Candidate 2 (FN=5)** | 570 | 363 | 610 | 189,604 | 48.31% | 61.09% | 0.5395 | 0.0019 | F1 -0.0085, FP +38 |
| **CS Candidate 3 (FN=10)**| **790** | 371 | **390** | 189,596 | **66.95%** | **68.04%** | **0.6749** | 0.0020 | **F1 +0.1269, TP +222** |

---

## 5. Equivalent False Positive Rate (FPR) Operating Point Comparison

Evaluating models at identical probability cutoffs can be misleading because cost-sensitive training and undersampling reshape probability scales. To ensure an apples-to-apples operational evaluation, we compare candidates at **equivalent False Positive Rates**.

### 5.1 Operating Point A: Strict False Alarm Budget (FPR $\approx$ 0.08%, Target = 0.0795%)
*Constrained to the exact false alarm budget of the production model at threshold 0.50:*

| Model Candidate | Operating $	au$ | TP | FP | FN | TN | Recall | Precision | F1 Score | Actual FPR |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Production RF (100T)** | $	au = 0.50$ | 518 | 151 | 662 | 189,816 | 43.90% | 77.43% | 0.5603 | 0.0008 |
| **Undersampled RF (200T)**| $	au = 0.90$ | 478 | 136 | 702 | 189,831 | 40.51% | 77.85% | 0.5329 | 0.0007 |
| **CS Candidate 1 (FN=2)** | $	au = 0.55$ | 527 | 159 | 653 | 189,808 | 44.66% | 76.82% | 0.5648 | 0.0008 |
| **CS Candidate 2 (FN=5)** | $	au = 0.60$ | 521 | 145 | 659 | 189,822 | 44.15% | **78.23%** | 0.5645 | 0.0008 |
| **CS Candidate 3 (FN=10)**| $	au = 0.60$ | **528** | 151 | **652** | 189,816 | **44.75%** | **77.76%** | **0.5680** | **0.0008** |

**Observation:** With the exact same number of false alarms (151), Candidate 3 catches **10 additional fraud transactions**, improving precision from 77.43% to 77.76% and boosting F1 from 0.5603 to 0.5680. In contrast, the undersampled model requires setting $	au=0.90$, catching 40 *fewer* frauds (478 vs 518).

### 5.2 Operating Point B: Production Operating False Alarm Rate (FPR $\approx$ 0.17%, Target = 0.1711%)
*Constrained to the production operating point corresponding to $	au = 0.25$:*

| Model Candidate | Operating $	au$ | TP | FP | FN | TN | Recall | Precision | F1 Score | Actual FPR |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Production RF (100T)** | $	au = 0.25$ | 568 | 325 | 612 | 189,642 | 48.14% | 63.61% | 0.5480 | 0.0017 |
| **Undersampled RF (200T)**| $	au = 0.75$ | 566 | 309 | 614 | 189,658 | 47.97% | 64.69% | 0.5509 | 0.0016 |
| **CS Candidate 1 (FN=2)** | $	au = 0.30$ | 568 | 310 | 612 | 189,657 | 48.14% | 64.69% | 0.5520 | 0.0016 |
| **CS Candidate 2 (FN=5)** | $	au = 0.30$ | 567 | 322 | 613 | 189,645 | 48.05% | 63.78% | 0.5481 | 0.0017 |
| **CS Candidate 3 (FN=10)**| $	au = 0.30$ | 568 | 319 | 612 | 189,648 | 48.14% | 64.04% | 0.5496 | 0.0017 |

---

## 6. Threshold Progression for Cost-Sensitive Candidates

### Candidate 3 (FN Cost = 10.0, FP Cost = 1.0)
| Threshold $	au$ | TP | FP | FN | TN | Precision | Recall | F1 Score | FPR | Operational Note |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| $	au = 0.05$ | 845 | 941 | 335 | 189,026 | 0.4731 | 0.7161 | 0.5698 | 0.0050 | High recall aggressive filter |
| $	au = 0.10$ | 834 | 656 | 346 | 189,311 | 0.5597 | 0.7068 | 0.6247 | 0.0035 | Strong fraud capture |
| $	au = 0.15$ | 822 | 530 | 358 | 189,437 | 0.6080 | 0.6966 | 0.6493 | 0.0028 | Balanced progression |
| $	au = 0.20$ | 817 | 451 | 363 | 189,516 | 0.6443 | 0.6924 | 0.6675 | 0.0024 | Low FPR sweet spot |
| $\mathbf{	au = 0.25}$ | **790** | **371** | **390** | **189,596** | **0.6804** | **0.6695** | **0.6749** | **0.0020** | **Best F1 & Production Target** |
| $	au = 0.30$ | 568 | 319 | 612 | 189,648 | 0.6404 | 0.4814 | 0.5496 | 0.0017 | Equivalent Prod FPR |
| $	au = 0.35$ | 560 | 283 | 620 | 189,684 | 0.6643 | 0.4746 | 0.5536 | 0.0015 | Conservative |
| $	au = 0.40$ | 552 | 248 | 628 | 189,719 | 0.6900 | 0.4678 | 0.5576 | 0.0013 | High precision |
| $	au = 0.50$ | 537 | 195 | 643 | 189,772 | 0.7336 | 0.4551 | 0.5617 | 0.0010 | Baseline default |
| $	au = 0.60$ | 528 | 151 | 652 | 189,816 | 0.7776 | 0.4475 | 0.5680 | 0.0008 | Equivalent Baseline FPR |
| $	au = 0.70$ | 500 | 105 | 680 | 189,862 | 0.8264 | 0.4237 | 0.5602 | 0.0006 | Ultra low false alarm |
| $	au = 0.80$ | 451 | 65 | 729 | 189,902 | 0.8740 | 0.3822 | 0.5318 | 0.0003 | Extreme high precision |
| $	au = 0.90$ | 374 | 37 | 806 | 189,930 | 0.9100 | 0.3169 | 0.4701 | 0.0002 | Automated hard freeze |

---

## 7. Probability Calibration and Score Distribution Analysis

### 7.1 Quantitative Separation
We computed the mean predicted score by actual class across all 191,147 validation instances:

| Model Architecture | Mean Legit Score | Mean Fraud Score | Score Separation $(\mu_{	ext{fraud}} - \mu_{	ext{legit}})$ |
| :--- | :--- | :--- | :--- |
| **Production RF (100T, 1051:1)** | 0.001408 | 0.413595 | 0.412187 |
| **Undersampled RF (200T, 100:1)** | 0.005718 | 0.509604 | 0.503886 |
| **Cost-Sensitive Candidate 1 (FN=2.0)** | 0.001576 | 0.449083 | 0.447507 |
| **Cost-Sensitive Candidate 2 (FN=5.0)** | 0.001650 | 0.458406 | 0.456756 |
| **Cost-Sensitive Candidate 3 (FN=10.0)**| 0.001763 | 0.487490 | **0.485727** |

### 7.2 Theoretical & Practical Explanation
**Does cost-sensitive training change the meaning of the output probabilities?**
**Yes.** In standard Random Forest models trained on natural class frequencies, the voting proportion across tree estimators estimates the true empirical posterior class probability $P(Y=1 \mid X)$.

When training with Weka's `CostSensitiveClassifier` in instance-weighting mode (`minimizeExpectedCost = false`), the base trees are induced under synthetic instance weights:
$$w_1 = C(	ext{FN}) 	imes w_0$$
This modifies the effective class prior probability entering the decision trees:
$$p^* = \frac{C(	ext{FN}) \cdot p}{C(	ext{FN}) \cdot p + (1-p)}$$
Consequently, the tree ensemble outputs **cost-weighted pseudo-probabilities** $P_{cs}(Y=1 \mid X)$ rather than unweighted Bayesian posteriors. Formally:
$$P_{cs}(Y=1 \mid X) = \frac{C(	ext{FN}) \cdot P(Y=1 \mid X)}{C(	ext{FN}) \cdot P(Y=1 \mid X) + P(Y=0 \mid X)}$$

**Why Cost-Sensitive Learning Succeeds Where Undersampling Failed:**
- **Undersampling Failure:** Discarded 90.5% (5.5 million) legitimate transactions. As a result, the trees lost fine-grained boundary coverage for legitimate transactions, causing the mean legitimate risk score to skyrocket by **406%** (from 0.0014 to 0.0057), which generated 667 false positives at $	au=0.50$ (up from 151).
- **Cost-Sensitive Advantage:** Retained **100% of the 6,076,226 legitimate records**. The trees maintained complete geometric boundaries for all legitimate transaction varieties. The mean legitimate score shifted only marginally from **0.001408 to 0.001763** (+0.000355), preserving low false alarm rates, while the mean fraud score rose from **0.413595 to 0.487490**, yielding clean score separation (0.4857 vs 0.4122) and superior PR-AUC.

---

## 8. Safety, Verification & Architecture Governance

1. **Production Pipeline Integrity:**
   - Production model artifact: `ml/models/fraud_random_forest_final.model` is intact (MD5 verified, untouched).
   - Production inference classes: `ModelManager.java` and `RandomForestPredictor.java` are untouched.
   - Production unit and integration test suite (`ModelEvaluationTest`, `ModelManagerTest`, `DatasetAnalysisTest`, `SafePayEndToEndWorkflowIntegrationTest`) ran with **0 failures and 0 errors**.
2. **Experimental Artifact Isolation:**
   - All experimental models were saved into separate dedicated files:
     - `ml/models/fraud_cost_sensitive_fn2.model`
     - `ml/models/fraud_cost_sensitive_fn5.model`
     - `ml/models/fraud_cost_sensitive_fn10.model`
   - No experimental model has been placed into classpath `src/main/resources/models/` or bound to production runtime.
3. **Data Leakage Safeguard:**
   - All experimental metrics, curves, and threshold selections were derived strictly from `fraud_validation.csv`.
   - The test split `fraud_test.csv` was **not touched or evaluated** during this experiment.

---

## 9. Conclusion & Decision

1. **Benchmark Outcome:**
   - **Candidate 3 ($C(	ext{FN})=10.0$) is the clear superior model**, dramatically outperforming both the 100:1 Undersampled model (+0.0921 PR-AUC, +0.2871 F1 at $	au=0.25$) and the current Production model (+0.0260 PR-AUC, +0.1269 F1 at $	au=0.25$, +222 caught frauds).
   - At equal FPR (0.08%), Candidate 3 detects 10 more fraud transactions than production with zero additional false positives.
2. **Production Deployment Recommendation:**
   - Cost-sensitive learning is mathematically sound and empirically superior for SafePay.
   - **Per governance instructions, no model is deployed automatically.** Candidate 3 is preserved and ready for deployment review and sign-off.
