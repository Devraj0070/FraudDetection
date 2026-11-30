# SafePay Complete Machine Learning System Audit

**Audit Date:** November 27, 2026  
**Auditor:** Antigravity Autonomous Coding Agent  
**Scope:** Complete Machine Learning subsystem of SafePay, including datasets, preprocessing, training pipelines, inference pipelines, evaluation logic, and Weka configuration.

---

## 1. Inventory of Available Datasets

| Dataset Path | File Size | Total Rows | Legitimate | Fraud | Fraud % | Imbalance Ratio | Schema / Columns |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `ml/dataset/fraud_train.csv` | 162.51 MB | 6,082,007 | 6,076,226 | 5,781 | 0.0951% | 1,051.07 : 1 | `amount,accountBalance,transactionType,isFraud` |
| `ml/dataset/fraud_validation.csv` | 5.11 MB | 191,147 | 189,967 | 1,180 | 0.6173% | 160.99 : 1 | `amount,accountBalance,transactionType,isFraud` |
| `ml/dataset/fraud_test.csv` | 2.41 MB | 89,466 | 88,214 | 1,252 | 1.3994% | 70.46 : 1 | `amount,accountBalance,transactionType,isFraud` |
| `ml/dataset/fraud_train_undersampled_100to1.csv` | 16.21 MB | 583,881 | 578,100 | 5,781 | 0.9901% | 100.00 : 1 | `amount,accountBalance,transactionType,isFraud` |
| `ml/dataset/fraud_transactions.csv` | 32.49 KB | 1,000 | 651 | 349 | 34.9000% | 1.87 : 1 | `amount,transactionHour,transactionDayOfWeek,recentTransactionCount,averageTransactionAmount,amountDifferenceFromAverage,fraud` |
| `ml/dataset/fraud_transactions_generated.csv` | 64.49 KB | 2,000 | 1,615 | 385 | 19.2500% | 4.19 : 1 | `amount,transactionHour,transactionDayOfWeek,recentTransactionCount,averageTransactionAmount,amountDifferenceFromAverage,fraud` |

---

## 2. Investigation of Raw PaySim Dataset & Discarded Features

### 2.1 Raw Dataset Availability
- The preprocessing script `ml/preprocessing/create_fraud_dataset_splits.py` references `ml/dataset/paysim.csv`.
- **Finding:** `paysim.csv` is **NOT present on disk**. The raw 6.3M-row PaySim CSV was deleted or excluded from the repository.
- Only the preprocessed partition files (`fraud_train.csv`, `fraud_validation.csv`, `fraud_test.csv`) remain.

### 2.2 Chronological Split Verification
- `create_fraud_dataset_splits.py` performed a chronological step-based partition using the original `step` column:
  - Training: First 70% of chronological steps
  - Validation: Next 15% of chronological steps
  - Testing: Final 15% of chronological steps
- This split structure properly avoids future-data leakage into the past.

### 2.3 Discarded Raw Features & Missing Information
In the original PaySim publication (Lopez-Rojas et al.), each record contained 11 attributes:
1. `step`: Unit of time (1 step = 1 hour, simulation covers 30 days / 744 steps). **DISCARDED**.
2. `type`: Transaction type (`PAYMENT`, `TRANSFER`, `CASH_OUT`, `DEBIT`, `CASH_IN`). **RETAINED** as `transactionType`.
3. `amount`: Transaction amount. **RETAINED** as `amount`.
4. `nameOrig`: Customer ID initiating the transaction. **DISCARDED**.
5. `oldbalanceOrg`: Initial sender balance before transaction. **RETAINED** as `accountBalance`.
6. `newbalanceOrig`: Sender balance after transaction. **DISCARDED** (Correctly discarded to prevent target leakage, as $	ext{newbalanceOrig} = 0$ directly signals account draining).
7. `nameDest`: Recipient account ID (starts with 'M' for merchant, 'C' for customer). **DISCARDED**.
8. `oldbalanceDest`: Initial recipient balance before transaction. **DISCARDED**.
9. `newbalanceDest`: Recipient balance after transaction. **DISCARDED**.
10. `isFraud`: Ground truth fraud label (1 = fraud, 0 = legit). **RETAINED** as `isFraud`.
11. `isFlaggedFraud`: Simple business rule flag (transfer > 200,000). **DISCARDED**.

**Impact of Discarded Raw Data:**
Because `paysim.csv` is not present, features dependent on historical customer profiles, transaction velocity, hourly periodicity, and recipient balance states **cannot be reconstructed from raw data**. Any feature enhancement must be derived mathematically and legitimately from the existing schema at authorization time.

---

## 3. Feature Distribution & Fraud Characterization

An empirical audit of the 6,082,007 training records and 191,147 validation records revealed crucial structural insights:

### 3.1 Transaction Type Confinement
- **100% of all fraudulent transactions** in both training (5,781) and validation (1,180) are strictly confined to two transaction types:
  - `TRANSFER` (2,881 train / 590 val)
  - `CASH_OUT` (2,900 train / 590 val)
- `PAYMENT` (2.05M train / 67.7K val), `CASH_IN` (1.33M train / 43.1K val), and `DEBIT` (39.1K train / 1.58K val) exhibit **0.00% fraud**.

### 3.2 The Account Draining Signal
- In `fraud_train.csv`: **5,660 out of 5,781 (97.91%)** fraud transactions have $\mathbf{amount == accountBalance}$ ($\pm 0.01$).
- In `fraud_validation.csv`: **1,164 out of 1,180 (98.64%)** fraud transactions have $\mathbf{amount == accountBalance}$ ($\pm 0.01$).
- In legitimate transactions:
  - Only **1 out of 6,076,226 (0.000016%)** legitimate training transactions has $amount == accountBalance$.
  - **0 out of 189,967 (0.000000%)** legitimate validation transactions has $amount == accountBalance$.
  - In 61.56% of legitimate validation transactions, $amount > accountBalance$ (due to merchants, cash-ins, or overdrafts), while in fraud $amount \le accountBalance$ always.

### 3.3 Why Standard Tree Classifiers Struggle
Decision trees in standard Random Forest (`weka.classifiers.trees.RandomTree`) make **axis-aligned orthogonal splits** ($x_j \le 	au$). 
An axis-aligned tree cannot natively represent the diagonal equality $amount = accountBalance$ without hundreds of stair-step rectangular cuts along $y = x$. Because Random Forest samples a random subset of features at each node ($K < M$), many tree nodes never test both features simultaneously, severely limiting recall (only 43.9%–48.1%) despite the signal being near-deterministic.

---

## 4. Code Quality & Architecture Audit

A systematic review of all Java source code and tests in the ML subsystem identified the following issues:

### 4.1 Severe Memory Inefficiency in `DatasetLoader.java`
- `DatasetLoader` loads the CSV into an `Instances` object where all columns default to numeric, then executes:
  ```java
  NumericToNominal filter = new NumericToNominal();
  filter.setInputFormat(dataset);
  dataset = Filter.useFilter(dataset, filter);
  ```
- **Flaw:** `Filter.useFilter` creates an in-memory clone of all 6.08 million records, doubling memory footprint from ~750 MB to >1.5 GB. On heap-constrained systems, this triggers GC thrashing or `OutOfMemoryError`.
- **Fix:** Use streaming nominal parsing directly in `CSVLoader.setNominalAttributes("last")` with pre-configured nominal headers, eliminating the duplicate dataset copy entirely.

### 4.2 Latent Nominal Class Index Inversion Bug
- In Weka's `CSVLoader`, when `setNominalAttributes` is used without an explicit header template, nominal values are indexed **in order of first appearance** in the CSV file:
  - In `fraud_train.csv`, Row 1 is `isFraud=0`, so Index 0 is `"0"` (Legit) and Index 1 is `"1"` (Fraud).
  - In `fraud_validation.csv`, Row 1 is `isFraud=1`, so Index 0 is `"1"` (Fraud) and Index 1 is `"0"` (Legit).
- If validation data were loaded directly with `CSVLoader.setNominalAttributes("last")`, class indices would be **inverted**.
- Any code extracting `distribution[1]` would silently read the *legitimate* probability instead of the *fraud* probability.
- **Fix:** Explicitly define the nominal header schema (`{"0", "1"}`) programmatically or enforce `indexOfValue("1")` throughout all evaluation logic.

### 4.3 Brittle Hardcoded Probability Extraction
- Multiple experimental and test classes (`ModelEvaluationTest`, `CostSensitiveExperimentTest`) extracted probabilities via:
  ```java
  double fraudProb = distribution[1];
  ```
- While the production predictor `RandomForestPredictor.java` correctly used `inputHeader.classAttribute().indexOfValue("1")`, experimental classes hardcoded `[1]`.
- **Fix:** Replace all hardcoded array indices with `classAttribute().indexOfValue("1")`.

### 4.4 Test Split Isolation Violation in `DatasetAnalysisTest.java`
- `DatasetAnalysisTest.java` executes `datasetLoader.loadDataset("ml/dataset/fraud_test.csv")` during regular build and test runs.
- **Flaw:** Test sets must remain completely isolated from standard builds to guarantee zero risk of test data leakage during development.
- **Fix:** Isolate test set evaluation exclusively to the final verification phase.

### 4.5 Heavy Boxed Allocations in AUC Calculations
- `CostSensitiveExperimentTest` allocated `new Integer[total]` (191,147 boxed `Integer` references) and performed `Arrays.sort` with lambda comparisons for ROC-AUC and PR-AUC.
- **Flaw:** Allocating 191,147 objects creates needless heap pressure and GC churn.
- **Fix:** Use primitive array indexing or leverage Weka's built-in `weka.classifiers.Evaluation.areaUnderROC` and `areaUnderPRC`.

### 4.6 Rigid Classifier Polymorphism in `ModelManager.java`
- `ModelManager.java` contains:
  ```java
  if (!(deserialized instanceof RandomForest)) {
      throw new IllegalStateException("Loaded model object is not a weka.classifiers.trees.RandomForest instance.");
  }
  ```
- **Finding:** The production runtime is strictly coupled to `weka.classifiers.trees.RandomForest`. A meta-classifier such as `CostSensitiveClassifier` cannot be loaded by `ModelManager` without modifying production code.
- Because safety rules strictly forbid altering production inference code, any experimental model intended for future production integration must either:
  1. Train directly as a native `RandomForest` (via hyperparameter tuning / sample weighting), or
  2. Await an explicit approval to upgrade `ModelManager` to accept `weka.classifiers.Classifier`.

---

## 5. Audit Summary & Action Items

| ID | Component | Issue Identified | Risk Severity | Planned Resolution |
| :--- | :--- | :--- | :--- | :--- |
| AUD-1 | `DatasetLoader` | `Filter.useFilter` duplicates 6M rows in memory | High | Implement streaming `ExperimentalDatasetLoader` with zero duplicate allocations |
| AUD-2 | CSV Loading | Potential nominal class index inversion (`{"0","1"}` vs `{"1","0"}`) | Critical | Programmatically bind class attribute order to `{"0", "1"}` |
| AUD-3 | Evaluation | Hardcoded `distribution[1]` probability reads | High | Use defensive `indexOfValue("1")` throughout experimental evaluator |
| AUD-4 | Raw Data | Missing `paysim.csv`; historical/time features uncomputable | Info | Document missing raw features; engineer legitimate pre-transaction features |
| AUD-5 | Evaluation | Boxed `Integer[]` sorting for ROC/PR AUC | Medium | Implement zero-allocation / primitive ranking evaluator |
| AUD-6 | Tests | `DatasetAnalysisTest` touches `fraud_test.csv` in regular build | High | Isolate `fraud_test.csv` strictly to Step 10 final frozen evaluation |
| AUD-7 | Production | `ModelManager` strictly typed to `RandomForest` | Info | Maintain strict isolation; evaluate native RF and meta-classifier paths |

This audit confirms that the machine learning subsystem has solid foundations but required engineering hardening for memory safety, class indexing, and evaluation correctness.
