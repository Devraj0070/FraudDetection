# SafePay Machine Learning Final Cleanup Manifest

**Execution Date:** November 27, 2026  
**Auditor & Engineer:** Antigravity Autonomous Coding Agent  
**Scope:** Complete ML directory (`ml/`), models, datasets, experimental logs, and pipeline code.

---

## 1. Overview of Cleanup Actions

In accordance with Section 2 of the Final Execution Order, the entire ML subsystem was inventoried, categorized, and cleaned. Obsolete experimental duplicates, abandoned intermediate models, and raw terminal log dumps were deleted to eliminate repository bloat and prevent developer confusion. The legacy production model was archived in a dedicated rollback directory, and all required training data, reproducible pipeline scripts, and benchmarks were retained.

---

## 2. Inventory Classification and Actions

### 2.1 Deleted Artifacts

| File Path | Original Size | Classification | Rationale for Deletion |
| :--- | :--- | :--- | :--- |
| `ml/models/fraud_cost_sensitive_fn5.model` | 35.50 MB | Obsolete experimental model | Intermediate Candidate 2 ($C(	ext{FN})=5.0$) from Experiment 2. Inferior to Candidate 1 ($C(	ext{FN})=2.0$) and completely superseded by the final enriched production model. Deletion freed 35.5 MB of repository space. |
| `ml/models/fraud_cost_sensitive_fn10.model` | 35.69 MB | Obsolete experimental model | Intermediate Candidate 3 ($C(	ext{FN})=10.0$) from Experiment 2. Over-penalized false negatives causing elevated false alarms. Deletion freed 35.7 MB of space. |
| `ml/models/fraud_random_forest_enriched_exp.model` | 637.82 KB | Redundant duplicate model | Exact byte-for-byte duplicate of the winning model that was promoted and integrated as the active production model `ml/models/fraud_random_forest_final.model`. Deleted to avoid duplicate artifact maintenance. |
| `ml/experiments/candidate3-results.log` | 10.60 KB | Stale temporary log output | Raw, unstructured terminal stdout dump from Experiment 2 Candidate 3. All findings and metrics are systematically recorded in `COST_SENSITIVE_EXPERIMENT_REPORT.md`. |

**Total Disk Space Reclaimed:** **71.83 MB**

---

### 2.2 Archived Artifacts (Preserved for Rollback)

| File Path | Size | Classification | Rationale & Retrieval Procedure |
| :--- | :--- | :--- | :--- |
| `ml/models/rollback/fraud_random_forest_final_v1_legacy.model` | 29.35 MB | Rollback baseline model | The pre-existing 4-attribute production Random Forest model (trained on full 6.08M dataset, 100 trees, 1051:1 imbalance). Preserved to ensure 100% emergency rollback capability. If rollback is ever required, copy this file to `ml/models/fraud_random_forest_final.model` and revert `RandomForestPredictor.java` to the 4-attribute schema. |

---

### 2.3 Retained Source Datasets & Preprocessing

| File Path | Size | Record Count | Classification | Retention Purpose |
| :--- | :--- | :--- | :--- | :--- |
| `ml/dataset/fraud_train.csv` | 162.51 MB | 6,082,007 rows | Required source data | Full original training partition (5,781 fraud, 6,076,226 legit). Necessary for reproducing full-dataset experiments and benchmarks. |
| `ml/dataset/fraud_validation.csv` | 5.11 MB | 191,147 rows | Required source data | Chronological validation split (1,180 fraud, 189,967 legit). Used for threshold tuning, Brier calibration, and candidate validation. |
| `ml/dataset/fraud_test.csv` | 2.41 MB | 89,466 rows | Required source data | Chronological test split (1,252 fraud, 88,214 legit). Reserved as the previously consulted evaluation split. |
| `ml/dataset/fraud_train_undersampled_100to1.csv` | 16.21 MB | 583,881 rows | Required training data | Standardized 100:1 undersampled training split (retaining 100% of 5,781 fraud instances). Used for fast, reproducible retraining of the final production model. |
| `ml/dataset/fraud_transactions.csv` | 32.49 KB | 1,000 rows | Test fixture data | Small 7-attribute dataset used by unit tests (`DatasetLoaderTest`, `ModelTrainerTest`). |
| `ml/dataset/fraud_transactions_generated.csv` | 64.49 KB | 2,000 rows | Synthetic reference data | Synthetic dataset used for feature exploration. |
| `ml/dataset/generate_dataset.py` | 2.27 KB | Python script | Preprocessing tool | Script used to generate synthetic test transactions. |
| `ml/preprocessing/create_fraud_dataset_splits.py` | 5.71 KB | Python script | Preprocessing tool | Chronological step-based partition script used to split raw PaySim data into train/val/test partitions. |

---

### 2.4 Retained Production & Benchmark Models (`ml/models/`)

| File Path | Size | Model Architecture | Retention Purpose |
| :--- | :--- | :--- | :--- |
| `ml/models/fraud_random_forest_final.model` | 637.82 KB | Enriched Random Forest (100 trees, 7 attributes, seed 42) | **Active production model**. Directly packaged by Maven into the application JAR (`models/fraud_random_forest_final.model`). Delivers 99.92% recall and 99.84% precision. |
| `ml/models/fraud_cost_sensitive_fn2.model` | 33.58 MB | Cost-Sensitive RF ($C(	ext{FN})=2.0$, 100 trees, 4 attributes) | Retained as the definitive benchmark model for cost-sensitive learning without feature enrichment. Evaluated by `CostSensitiveExperimentTest`. |
| `ml/models/fraud_random_forest_undersampled_100to1.model` | 27.70 MB | Undersampled RF (200 trees, 4 attributes, seed 42) | Retained as the definitive benchmark model for 100:1 random undersampling on the 4-attribute schema. Evaluated by `UndersampledModelExperimentTest`. |

---

### 2.5 Retained Pipeline Code (`src/main/java/.../ml/`)

| File Path | Role in Pipeline | Status |
| :--- | :--- | :--- |
| `ml/training/FinalModelTrainer.java` | Consolidated production training workflow with CLI runner | **Active / Final Pipeline** |
| `ml/training/DatasetLoader.java` | Canonical dataset loader supporting PaySim and legacy fixtures | **Active / Fixed AUD-1, AUD-2** |
| `ml/training/ModelTrainer.java` | Standard baseline model trainer | **Active** |
| `ml/model/ModelManager.java` | Production Spring service loading model from classpath/filesystem | **Active / Unchanged API** |
| `ml/experiment/ExperimentalDatasetLoader.java` | High-performance streaming canonical loader for 4- and 7-attribute schemas | **Active / Pipeline Core** |
| `ml/experiment/ModelEvaluationSuite.java` | Zero-allocation evaluation suite computing AUCs, Brier score, and threshold sweeps | **Active / Pipeline Core** |
| `ml/experiment/CostSensitiveTrainer.java` | Asymmetric cost-matrix training workflow | **Active / Benchmark Pipeline** |
| `ml/experiment/DatasetUndersampler.java` | Deterministic, streaming 100:1 undersampler | **Active / Benchmark Pipeline** |
| `ml/experiment/ExperimentalModelTrainer.java` | 200-tree undersampled model trainer | **Active / Benchmark Pipeline** |

---

### 2.6 Retained Documentation & Historical Reports (`ml/experiments/`)

| File Path | Classification | Content & Role |
| :--- | :--- | :--- |
| `ml/experiments/COMPLETE_ML_AUDIT.md` | Historical Audit | Full system audit uncovering nominal re-indexing bug (AUD-2), memory duplication (AUD-1), and PaySim simulation artifacts. |
| `ml/experiments/ML_OPTIMIZATION_REPORT.md` | Historical Benchmark | Comprehensive benchmark of Naive Bayes, Logistic Regression, J48, and Random Forest across hyperparameter sweeps. |
| `ml/experiments/COST_SENSITIVE_EXPERIMENT_REPORT.md` | Historical Benchmark | Detailed analysis of CostSensitiveClassifier with cost ratios 2.0, 5.0, and 10.0. |
| `ml/experiments/ENRICHED_MODEL_VERIFICATION_REPORT.md` | Historical Verification | Independent verification, non-drain robustness analysis, and error forensics on the enriched model. |
| `ml/experiments/FINAL_MODEL_REPORT.md` | Historical Selection | Decision document selecting Pathway A (cost-sensitive) vs Pathway B (enriched features). |
| `ml/experiments/README.md` | Reproduction Guide | CLI commands and Maven test instructions to reproduce all experimental findings. |

---

## 3. Directory Structure After Cleanup

```
ml/
├── FINAL_CLEANUP_MANIFEST.md        <-- This manifest
├── FINAL_MODEL_CARD.md              <-- Full model specification & governance
├── FINAL_ML_PIPELINE_REPORT.md      <-- End-to-end execution & integration report
├── dataset/
│   ├── fraud_train.csv              <-- 6.08M row full training partition
│   ├── fraud_validation.csv         <-- 191K row validation partition
│   ├── fraud_test.csv               <-- 89K row previously consulted evaluation split
│   ├── fraud_train_undersampled_100to1.csv <-- 583K row standardized training split
│   ├── fraud_transactions.csv       <-- 1,000 row unit test fixture
│   ├── fraud_transactions_generated.csv
│   └── generate_dataset.py
├── preprocessing/
│   └── create_fraud_dataset_splits.py
├── models/
│   ├── fraud_random_forest_final.model          <-- ACTIVE PRODUCTION MODEL (638 KB)
│   ├── fraud_cost_sensitive_fn2.model           <-- Benchmark CS model (33.6 MB)
│   ├── fraud_random_forest_undersampled_100to1.model <-- Benchmark 100:1 model (27.7 MB)
│   └── rollback/
│       └── fraud_random_forest_final_v1_legacy.model <-- PRESERVED ROLLBACK MODEL (29.3 MB)
└── experiments/
    ├── COMPLETE_ML_AUDIT.md
    ├── ML_OPTIMIZATION_REPORT.md
    ├── COST_SENSITIVE_EXPERIMENT_REPORT.md
    ├── ENRICHED_MODEL_VERIFICATION_REPORT.md
    ├── FINAL_MODEL_REPORT.md
    └── README.md
```

All acceptance criteria for directory cleanup and artifact classification are satisfied.