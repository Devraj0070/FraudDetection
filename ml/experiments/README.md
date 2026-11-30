# SafePay Machine Learning Documentation & Experiments

This directory contains the audit documents, experiment logs, evaluation reports, and reproducibility guidelines for the SafePay fraud detection machine learning subsystem.

---

## Directory Contents

- `COMPLETE_ML_AUDIT.md`: Complete audit of all datasets, models, code quality, memory performance, class index alignment, and feature availability.
- `ML_OPTIMIZATION_REPORT.md`: Comprehensive optimization report covering alternative classifiers (Naive Bayes, Logistic, J48, Random Forest), hyperparameter tuning, class imbalance handling, and cost-sensitive configurations.
- `COST_SENSITIVE_EXPERIMENT_REPORT.md`: Experiment 2 detailed cost-sensitive benchmark report.
- `ENRICHED_MODEL_VERIFICATION_REPORT.md`: Independent verification, non-drain robustness analysis, and error forensics on the enriched model.
- `FINAL_MODEL_REPORT.md`: Final model selection, test evaluation on `fraud_test.csv` (89,466 records), probability calibration, and deployment recommendations.
- `README.md`: This file.

---

## Model Artifacts (`ml/models/`)

- `fraud_random_forest_final.model`: **Active production model** (100 trees, 7 features including account draining signals, 637.82 KB).
- `rollback/fraud_random_forest_final_v1_legacy.model`: **Preserved rollback baseline model** (100 trees, 4 features, 29.35 MB).
- `fraud_cost_sensitive_fn2.model`: Benchmark Cost-Sensitive RF ($C(	ext{FN})=2.0$, 100 trees, 4 features).
- `fraud_random_forest_undersampled_100to1.model`: Benchmark Undersampled RF (200 trees, 100:1 ratio, 4 features).

---

## How to Reproduce and Verify

All experiments are implemented natively in Java and Weka 3.8.6 using the Maven Wrapper (`mvnw.cmd`).

### 1. Run Final Production Integration Test
Trains, evaluates, and verifies the final enriched production model and rollback preservation:
```powershell
.\mvnw.cmd test -Dtest=FinalProductionModelIntegrationTest
```

### 2. Run Pipeline Component Verification
Validates streaming dataset loading, schema determinism, and zero-allocation metric calculations:
```powershell
.\mvnw.cmd test -Dtest=ExperimentalPipelineComponentTest
```

### 3. Run Cost-Sensitive Benchmark Test
Evaluates cost-sensitive candidate and baseline against validation data:
```powershell
.\mvnw.cmd test -Dtest=CostSensitiveExperimentTest
```

### 4. Run Production Predictor & Feature Extractor Tests
Verifies that production model loading, feature vector transformation, and inference pipeline operate seamlessly:
```powershell
.\mvnw.cmd test -Dtest=ModelManagerTest,RandomForestPredictorTest,TransactionFeatureExtractorTest
```

### 5. Run Full Project Test Suite
Executes all unit, integration, and security tests across SafePay:
```powershell
.\mvnw.cmd test
```