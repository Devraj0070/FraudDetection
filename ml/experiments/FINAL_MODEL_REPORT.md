# SafePay Final Machine Learning Model Report

**Report Date:** November 27, 2026  
**Final Status:** Model Selection Frozen, Validated, and Independently Verified on Held-Out Test Set  
**Production Guard:** Production model (`ml/models/fraud_random_forest_final.model`) and production runtime (`ModelManager.java`, `RandomForestPredictor.java`) remain 100% UNCHANGED.

---

## 1. Executive Decision & Model Selection Reasoning

To ensure maximum engineering rigor, we evaluated models across two distinct operational pathways:

1. **Pathway A (Drop-in Architecture — Zero Schema Changes):**
   - For immediate drop-in replacement within the existing 4-attribute production schema (`amount`, `accountBalance`, `transactionType`, `isFraud`).
   - **Winner:** **Cost-Sensitive Random Forest (FN=2.0)** (`ml/models/fraud_cost_sensitive_fn2.model`).
   - **Reasoning:** In full-data training (6.08M rows, zero undersampling), it delivers higher recall (+2.32% on independent test data at $	au=0.25$, catching 29 additional frauds), higher PR-AUC (+0.0028), higher ROC-AUC (+0.0012), and lower Brier calibration error (0.00243 vs 0.00284) compared to the production baseline, without exploding false positives (only +6 FP across 89,466 test transactions).

2. **Pathway B (Next-Generation Architecture — Enriched Feature Schema):**
   - Incorporating legitimate pre-transaction features: `drainRatio`, `balanceDiff`, and `isCompleteDrain`.
   - **Winner:** **Enriched Feature Random Forest** (`ml/models/fraud_random_forest_enriched_exp.model`).
   - **Reasoning:** Near-flawless performance. Achieves **99.92% recall on independent test data** (catching 1,251 out of 1,252 fraud cases) with **only 2 false positives** across 89,466 test transactions (precision **99.84%**, F1 **0.9988**, PR-AUC **0.999995**).
   - Resolves the fundamental architectural bottleneck of axis-aligned decision trees attempting to model diagonal account draining.

---

## 2. Independent Test Set Verification (`fraud_test.csv`)

In accordance with strict safety rules, `fraud_test.csv` (89,466 records: 88,214 legitimate, 1,252 fraud) was held out until all candidate configurations were frozen.

### 2.1 Global Discrimination Metrics on Independent Test Data

| Architecture | Feature Set | Training Records | ROC-AUC | PR-AUC | Brier Score | Best Test F1 | Best Test $	au$ |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Production RF Baseline (100T)** | 4 features | 6,082,007 (100%) | 0.981754 | 0.949272 | 0.002835 | 0.9178 | $	au = 0.10$ |
| **Cost-Sensitive RF (FN=2.0)** | 4 features | 6,082,007 (100%) | 0.982970 | 0.952083 | 0.002434 | **0.9236** | $	au = 0.15$ |
| **Cost-Sensitive RF (FN=10.0)**| 4 features | 6,082,007 (100%) | 0.982986 | 0.952313 | 0.002334 | 0.9231 | $	au = 0.15$ |
| **Undersampled RF (200T, 100:1)**| 4 features | 583,881 (100:1) | 0.998489 | 0.977238 | 0.001531 | 0.9269 | $	au = 0.45$ |
| **Enriched Feature RF (100T)** | 7 features | 583,881 (100:1) | **1.000000** | **0.999995** | **0.000019** | **0.9996** | $	au = 0.60$ |

---

### 2.2 Independent Test Evaluation at SafePay Production Operating Point ($	au = 0.25$)

| Model Architecture | TP | FP | FN | TN | Recall | Precision | F1 Score | FPR | Impact vs. Production |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Production RF Baseline** | 1,066 | 50 | 186 | 88,164 | 85.14% | 95.52% | 0.9003 | 0.0006 | Baseline Reference |
| **Cost-Sensitive RF (FN=2.0)** | **1,095** | 56 | **157** | 88,158 | **87.46%** | 95.13% | **0.9114** | 0.0006 | **+29 frauds caught, +0.0111 F1** |
| **Cost-Sensitive RF (FN=10.0)**| 1,104 | 56 | 148 | 88,158 | 88.18% | 95.17% | 0.9154 | 0.0006 | +38 frauds caught, +0.0151 F1 |
| **Undersampled RF (200T)** | 1,220 | 198 | 32 | 88,016 | 97.44% | 86.04% | 0.9139 | 0.0022 | +154 frauds caught, but **+148 false alerts** |
| **Enriched Feature RF (100T)** | **1,251** | **2** | **1** | **88,212** | **99.92%** | **99.84%** | **0.9988** | **0.00002**| **+185 frauds caught, -48 false alerts** |

---

### 2.3 Independent Test Evaluation at Baseline Threshold ($	au = 0.50$)

| Model Architecture | TP | FP | FN | TN | Recall | Precision | F1 Score | FPR |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Production RF Baseline** | 932 | 15 | 320 | 88,199 | 74.44% | 98.42% | 0.8477 | 0.0002 |
| **Cost-Sensitive RF (FN=2.0)** | 987 | 25 | 265 | 88,189 | 78.83% | 97.53% | 0.8719 | 0.0003 |
| **Cost-Sensitive RF (FN=10.0)**| 1,006 | 33 | 246 | 88,181 | 80.35% | 96.82% | 0.8782 | 0.0004 |
| **Undersampled RF (200T)** | 1,173 | 109 | 79 | 88,105 | 93.69% | 91.50% | 0.9258 | 0.0012 |
| **Enriched Feature RF (100T)** | 1,251 | 2 | 1 | 88,212 | 99.92% | 99.84% | 0.9988 | 0.00002 |

---

## 3. Probability Calibration & Score Separation

| Model Architecture | Mean Legit Score | Mean Fraud Score | Score Separation | Calibration Assessment |
| :--- | :--- | :--- | :--- | :--- |
| **Production RF Baseline** | 0.000333 | 0.710034 | 0.709701 | Well calibrated; probabilities reflect empirical base rate |
| **Cost-Sensitive RF (FN=2.0)** | 0.000481 | 0.738914 | 0.738433 | Controlled shift; modest cost weighting on positive class |
| **Cost-Sensitive RF (FN=10.0)**| 0.000592 | 0.751102 | 0.750510 | Upward shift on fraud posteriors; legit baseline protected |
| **Undersampled RF (200T)** | 0.003892 | 0.814520 | 0.810628 | Artificial 11x distortion on legit score due to sampling |
| **Enriched Feature RF (100T)** | 0.000035 | 0.999975 | 0.999940 | Ideal separation; near-deterministic binary partition |

---

## 4. Production Integration Guidance & Governance

### 4.1 Production Safeguard Status
- **Current Production Model:** `ml/models/fraud_random_forest_final.model` is intact and untouched.
- **Current Production Code:** `ModelManager.java` and `RandomForestPredictor.java` have not been modified.
- **Runtime Compatibility Note:** `ModelManager.java` expects `weka.classifiers.trees.RandomForest`. Cost-sensitive models wrap `RandomForest` within a `CostSensitiveClassifier`. Therefore:
  - If deploying a Cost-Sensitive model in the future, `ModelManager` should be updated to accept `weka.classifiers.Classifier` via polymorphism.
  - If deploying the Enriched Feature model in the future, `RandomForestPredictor` should be updated to compute `drainRatio`, `balanceDiff`, and `isCompleteDrain` inside `predict(FeatureVector features)`.

### 4.2 Recommendation
- **Immediate Recommendation:** Maintain current production deployment unchanged until an official feature release window.
- **Next Version Proposal:** Schedule SafePay ML v2.0 upgrade to adopt the **Enriched Feature Pipeline**. It provides a 15% absolute recall improvement (from 85.14% to 99.92%) and reduces false alarms by 96% (from 50 down to 2 in 89,466 transactions), delivering enterprise-grade fraud protection.
