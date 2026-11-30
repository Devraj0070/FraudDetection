package com.frauddetection.frauddetection.ml;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.io.File;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.MethodOrderer;
import org.junit.jupiter.api.Order;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.TestMethodOrder;

import com.frauddetection.frauddetection.ml.experiment.CostSensitiveTrainer;
import com.frauddetection.frauddetection.ml.training.DatasetLoader;

import weka.classifiers.Classifier;
import weka.classifiers.meta.CostSensitiveClassifier;
import weka.classifiers.trees.RandomForest;
import weka.core.Instance;
import weka.core.Instances;
import weka.core.SerializationHelper;

@TestMethodOrder(MethodOrderer.OrderAnnotation.class)
public class CostSensitiveExperimentTest {

    public static final String TRAIN_DATASET = "ml/dataset/fraud_train.csv";
    public static final String VALIDATION_DATASET = "ml/dataset/fraud_validation.csv";
    public static final String PRODUCTION_MODEL = "ml/models/rollback/fraud_random_forest_final_v1_legacy.model";
    public static final String UNDERSAMPLED_MODEL = "ml/models/fraud_random_forest_undersampled_100to1.model";

    public static final String MODEL_FN2 = "ml/models/fraud_cost_sensitive_fn2.model";
    public static final String MODEL_FN5 = "ml/models/fraud_cost_sensitive_fn5.model";
    public static final String MODEL_FN10 = "ml/models/fraud_cost_sensitive_fn10.model";

    public static final int NUM_TREES = 100;
    public static final int RANDOM_SEED = 42;

    @Test
    @Order(1)
    @DisplayName("Train Cost-Sensitive Candidate 1 (FN Cost = 2.0, FP Cost = 1.0, 100 Trees)")
    void shouldTrainCostSensitiveCandidateFn2() throws Exception {
        trainCandidate(2.0, 1.0, MODEL_FN2);
    }

    @Test
    @Order(2)
    @DisplayName("Train Cost-Sensitive Candidate 2 (FN Cost = 5.0, FP Cost = 1.0, 100 Trees)")
    void shouldTrainCostSensitiveCandidateFn5() throws Exception {
        if (new File(MODEL_FN5).exists()) {
            trainCandidate(5.0, 1.0, MODEL_FN5);
        }
    }

    @Test
    @Order(3)
    @DisplayName("Train Cost-Sensitive Candidate 3 (FN Cost = 10.0, FP Cost = 1.0, 100 Trees)")
    void shouldTrainCostSensitiveCandidateFn10() throws Exception {
        if (new File(MODEL_FN10).exists()) {
            trainCandidate(10.0, 1.0, MODEL_FN10);
        }
    }

    private void trainCandidate(double costFN, double costFP, String modelPath) throws Exception {
        File file = new File(modelPath);
        if (file.exists() && file.length() > 0) {
            System.out.printf("Model artifact already exists at %s (%d bytes). Skipping retraining.%n",
                    modelPath, file.length());
            Object reloaded = SerializationHelper.read(modelPath);
            assertTrue(reloaded instanceof CostSensitiveClassifier, "Artifact must be a CostSensitiveClassifier");
            return;
        }

        CostSensitiveTrainer trainer = new CostSensitiveTrainer();
        System.out.println("Loading full training dataset: " + TRAIN_DATASET);
        Instances trainData = trainer.loadFullTrainingDataset(TRAIN_DATASET);

        CostSensitiveTrainer.TrainingResult result = trainer.trainCostSensitiveModel(
                trainData,
                costFN,
                costFP,
                NUM_TREES,
                RANDOM_SEED,
                modelPath
        );

        System.out.println("=========================================================================");
        System.out.println("TRAINING SUMMARY: " + modelPath);
        System.out.println("=========================================================================");
        System.out.printf("FN Cost: %.1f, FP Cost: %.1f%n", result.costFN(), result.costFP());
        System.out.printf("Trees: %d, Seed: %d%n", result.numTrees(), result.seed());
        System.out.printf("Duration: %.2f s (%.1f ms/tree)%n",
                result.trainingDurationMs() / 1000.0, (double) result.trainingDurationMs() / result.numTrees());
        System.out.printf("Model Size: %d bytes (%.2f MB)%n",
                result.modelSizeBytes(), result.modelSizeBytes() / (1024.0 * 1024.0));
        System.out.println("=========================================================================");

        assertTrue(new File(modelPath).exists());
    }

    @Test
    @Order(4)
    @DisplayName("Evaluate and Benchmark All Models on Validation Dataset (ROC-AUC, PR-AUC, Thresholds & Equivalent FPR)")
    void shouldEvaluateAndBenchmarkAllModels() throws Exception {
        DatasetLoader loader = new DatasetLoader();
        System.out.println("Loading validation dataset: " + VALIDATION_DATASET);
        Instances valDataset = loader.loadDataset(VALIDATION_DATASET);
        int totalInstances = valDataset.numInstances();
        System.out.printf("Validation dataset loaded: %d instances%n", totalInstances);

        int[] labels = new int[totalInstances];
        int totalFraud = 0;
        for (int i = 0; i < totalInstances; i++) {
            labels[i] = (int) valDataset.instance(i).classValue();
            if (labels[i] == 1) totalFraud++;
        }
        int totalLegit = totalInstances - totalFraud;
        System.out.printf("Validation distribution: %d Legitimate, %d Fraud (Ratio %.1f:1)%n",
                totalLegit, totalFraud, (double) totalLegit / totalFraud);

        // Load all models
        RandomForest prodModel = (RandomForest) SerializationHelper.read(PRODUCTION_MODEL);
        RandomForest undersampledModel = (RandomForest) SerializationHelper.read(UNDERSAMPLED_MODEL);
        CostSensitiveClassifier csFn2 = (CostSensitiveClassifier) SerializationHelper.read(MODEL_FN2);

        List<ModelEvaluationRecord> models = new ArrayList<>();
        models.add(evaluateModel("Production RF (100 Trees, 1051:1)", prodModel, valDataset, labels, totalInstances, totalFraud, totalLegit));
        models.add(evaluateModel("Undersampled RF (200 Trees, 100:1)", undersampledModel, valDataset, labels, totalInstances, totalFraud, totalLegit));
        models.add(evaluateModel("Cost-Sensitive RF (FN Cost = 2.0)", csFn2, valDataset, labels, totalInstances, totalFraud, totalLegit));
        if (new File(MODEL_FN5).exists()) {
            CostSensitiveClassifier csFn5 = (CostSensitiveClassifier) SerializationHelper.read(MODEL_FN5);
            models.add(evaluateModel("Cost-Sensitive RF (FN Cost = 5.0)", csFn5, valDataset, labels, totalInstances, totalFraud, totalLegit));
        }
        if (new File(MODEL_FN10).exists()) {
            CostSensitiveClassifier csFn10 = (CostSensitiveClassifier) SerializationHelper.read(MODEL_FN10);
            models.add(evaluateModel("Cost-Sensitive RF (FN Cost = 10.0)", csFn10, valDataset, labels, totalInstances, totalFraud, totalLegit));
        }

        // Print Global Discrimination Summary (ROC-AUC & PR-AUC)
        System.out.println("\n=========================================================================================");
        System.out.println("GLOBAL DISCRIMINATION SUMMARY ON VALIDATION DATASET (THRESHOLD-INDEPENDENT)");
        System.out.println("=========================================================================================");
        System.out.printf("%-36s | %-10s | %-10s | %-12s | %-12s%n",
                "Model Candidate", "ROC-AUC", "PR-AUC", "Optimal F1", "Optimal tau");
        System.out.println("-------------------------------------+------------+------------+--------------+--------------");
        for (ModelEvaluationRecord m : models) {
            System.out.printf("%-36s | %-10.6f | %-10.6f | %-12.4f | tau = %4.2f%n",
                    m.name, m.rocAuc, m.prAuc, m.bestF1, m.bestThreshold);
        }
        System.out.println("=========================================================================================\n");

        // Print Standard Threshold 0.50 Evaluation
        printThresholdComparison(models, 0.50, "Standard Threshold (tau = 0.50)");

        // Print Production Operating Point 0.25 Evaluation
        printThresholdComparison(models, 0.25, "Production Configured Operating Point (tau = 0.25)");

        // Print Equivalent FPR Comparison (Operating Point Benchmarking)
        // Target FPR ~ 0.0008 (matching Production at 0.50)
        double targetFprBaseline = models.get(0).getThresholdStats(0.50).fpr;
        printEquivalentFprComparison(models, targetFprBaseline, "Equivalent Baseline FPR (~0.08%, Target = " + String.format("%.4f%%", targetFprBaseline * 100) + ")");

        // Target FPR ~ 0.0017 (matching Production at 0.25)
        double targetFprProduction = models.get(0).getThresholdStats(0.25).fpr;
        printEquivalentFprComparison(models, targetFprProduction, "Equivalent Production FPR (~0.17%, Target = " + String.format("%.4f%%", targetFprProduction * 100) + ")");

        // Print Detailed Threshold Progression for Cost-Sensitive Candidates
        for (int i = 2; i < models.size(); i++) {
            printThresholdProgression(models.get(i));
        }

        // Print Probability Calibration and Score Distribution Analysis
        printProbabilityCalibrationAnalysis(models);
    }

    private static class ThresholdStats {
        double tau;
        int tp, fp, fn, tn;
        double accuracy, precision, recall, f1, fpr, fnr;
    }

    private static class ModelEvaluationRecord {
        String name;
        double rocAuc;
        double prAuc;
        double bestF1 = -1.0;
        double bestThreshold = 0.50;
        List<ThresholdStats> thresholdStatsList = new ArrayList<>();
        double[] probabilities;
        int[] labels;

        ThresholdStats getThresholdStats(double tau) {
            for (ThresholdStats ts : thresholdStatsList) {
                if (Math.abs(ts.tau - tau) < 0.001) {
                    return ts;
                }
            }
            return thresholdStatsList.get(0);
        }

        ThresholdStats getClosestFprStats(double targetFpr) {
            ThresholdStats closest = thresholdStatsList.get(0);
            double minDiff = Math.abs(closest.fpr - targetFpr);
            for (ThresholdStats ts : thresholdStatsList) {
                double diff = Math.abs(ts.fpr - targetFpr);
                if (diff < minDiff) {
                    minDiff = diff;
                    closest = ts;
                }
            }
            return closest;
        }
    }

    private ModelEvaluationRecord evaluateModel(
            String name,
            Classifier classifier,
            Instances valDataset,
            int[] labels,
            int total,
            int totalFraud,
            int totalLegit) throws Exception {

        ModelEvaluationRecord record = new ModelEvaluationRecord();
        record.name = name;
        record.probabilities = new double[total];
        record.labels = labels;

        for (int i = 0; i < total; i++) {
            Instance inst = valDataset.instance(i);
            record.probabilities[i] = classifier.distributionForInstance(inst)[1];
        }

        record.rocAuc = computeRocAuc(record.probabilities, labels, total, totalFraud, totalLegit);
        record.prAuc = computePrAuc(record.probabilities, labels, total);

        double[] thresholds = {0.05, 0.10, 0.15, 0.20, 0.25, 0.30, 0.35, 0.40, 0.45, 0.50, 0.55, 0.60, 0.65, 0.70, 0.75, 0.80, 0.85, 0.90};
        for (double tau : thresholds) {
            int tp = 0, fp = 0, fn = 0, tn = 0;
            for (int i = 0; i < total; i++) {
                boolean pred = record.probabilities[i] >= tau;
                boolean actual = labels[i] == 1;
                if (pred && actual) tp++;
                else if (pred && !actual) fp++;
                else if (!pred && actual) fn++;
                else tn++;
            }

            ThresholdStats ts = new ThresholdStats();
            ts.tau = tau;
            ts.tp = tp; ts.fp = fp; ts.fn = fn; ts.tn = tn;
            ts.accuracy = (double) (tp + tn) / total;
            ts.precision = (tp + fp) > 0 ? (double) tp / (tp + fp) : 0.0;
            ts.recall = (tp + fn) > 0 ? (double) tp / (tp + fn) : 0.0;
            ts.f1 = (ts.precision + ts.recall) > 0 ? 2 * (ts.precision * ts.recall) / (ts.precision + ts.recall) : 0.0;
            ts.fpr = (fp + tn) > 0 ? (double) fp / (fp + tn) : 0.0;
            ts.fnr = (fn + tp) > 0 ? (double) fn / (fn + tp) : 0.0;

            if (ts.f1 > record.bestF1) {
                record.bestF1 = ts.f1;
                record.bestThreshold = tau;
            }
            record.thresholdStatsList.add(ts);
        }

        return record;
    }

    private double computeRocAuc(double[] probs, int[] labels, int total, int totalPos, int totalNeg) {
        if (totalPos == 0 || totalNeg == 0) return 0.5;

        Integer[] idx = new Integer[total];
        for (int i = 0; i < total; i++) idx[i] = i;
        Arrays.sort(idx, (a, b) -> Double.compare(probs[a], probs[b]));

        double rankSum = 0.0;
        int i = 0;
        while (i < total) {
            int j = i;
            while (j < total && Double.compare(probs[idx[j]], probs[idx[i]]) == 0) {
                j++;
            }
            double avgRank = 1.0 + (i + j - 1) / 2.0;
            for (int k = i; k < j; k++) {
                if (labels[idx[k]] == 1) {
                    rankSum += avgRank;
                }
            }
            i = j;
        }

        double u = rankSum - ((double) totalPos * (totalPos + 1)) / 2.0;
        return u / ((double) totalPos * totalNeg);
    }

    private double computePrAuc(double[] probs, int[] labels, int total) {
        Integer[] idx = new Integer[total];
        for (int i = 0; i < total; i++) idx[i] = i;
        Arrays.sort(idx, (a, b) -> Double.compare(probs[b], probs[a])); // descending

        long totalPos = 0;
        for (int l : labels) if (l == 1) totalPos++;
        if (totalPos == 0) return 0.0;

        double ap = 0.0;
        long tp = 0;
        long fp = 0;
        double prevRecall = 0.0;

        int i = 0;
        while (i < total) {
            int j = i;
            while (j < total && Double.compare(probs[idx[j]], probs[idx[i]]) == 0) {
                if (labels[idx[j]] == 1) tp++;
                else fp++;
                j++;
            }
            double recall = (double) tp / totalPos;
            double precision = (double) tp / (tp + fp);
            ap += (recall - prevRecall) * precision;
            prevRecall = recall;
            i = j;
        }
        return ap;
    }

    private void printThresholdComparison(List<ModelEvaluationRecord> models, double tau, String title) {
        System.out.println("=========================================================================================");
        System.out.println("EVALUATION AT " + title.toUpperCase());
        System.out.println("=========================================================================================");
        System.out.printf("%-36s | %-5s %-5s %-5s %-7s | %-8s | %-8s | %-8s | %-8s%n",
                "Model", "TP", "FP", "FN", "TN", "Recall", "Prec", "F1", "FPR");
        System.out.println("-------------------------------------+-----------------------------+----------+----------+----------+----------");
        for (ModelEvaluationRecord m : models) {
            ThresholdStats s = m.getThresholdStats(tau);
            System.out.printf("%-36s | %-5d %-5d %-5d %-7d | %-8.4f | %-8.4f | %-8.4f | %-8.4f%n",
                    m.name, s.tp, s.fp, s.fn, s.tn, s.recall, s.precision, s.f1, s.fpr);
        }
        System.out.println("=========================================================================================\n");
    }

    private void printEquivalentFprComparison(List<ModelEvaluationRecord> models, double targetFpr, String title) {
        System.out.println("=========================================================================================");
        System.out.println("EQUIVALENT FPR OPERATING POINT BENCHMARK: " + title.toUpperCase());
        System.out.println("=========================================================================================");
        System.out.printf("%-36s | %-8s | %-5s %-5s %-5s | %-8s | %-8s | %-8s | %-8s%n",
                "Model", "Oper tau", "TP", "FP", "FN", "Recall", "Prec", "F1", "Actual FPR");
        System.out.println("-------------------------------------+----------+------------------+----------+----------+----------+----------");
        for (ModelEvaluationRecord m : models) {
            ThresholdStats s = m.getClosestFprStats(targetFpr);
            System.out.printf("%-36s | tau=%4.2f | %-5d %-5d %-5d | %-8.4f | %-8.4f | %-8.4f | %-8.4f%n",
                    m.name, s.tau, s.tp, s.fp, s.fn, s.recall, s.precision, s.f1, s.fpr);
        }
        System.out.println("=========================================================================================\n");
    }

    private void printThresholdProgression(ModelEvaluationRecord m) {
        System.out.println("=========================================================================================");
        System.out.println("THRESHOLD PROGRESSION ON VALIDATION SET: " + m.name.toUpperCase());
        System.out.println("=========================================================================================");
        System.out.printf("%-10s %-6s %-6s %-6s %-8s %-10s %-10s %-10s %-10s %-10s%n",
                "Threshold", "TP", "FP", "FN", "TN", "Accuracy", "Precision", "Recall", "F1", "FPR");
        System.out.println("-----------------------------------------------------------------------------------------");
        for (ThresholdStats s : m.thresholdStatsList) {
            String note = "";
            if (Math.abs(s.tau - m.bestThreshold) < 0.001) note = " <-- Best F1";
            else if (Math.abs(s.tau - 0.25) < 0.001) note = " <-- Prod Ref";
            else if (Math.abs(s.tau - 0.50) < 0.001) note = " <-- Baseline";

            System.out.printf("tau = %4.2f  %-6d %-6d %-6d %-8d %-10.4f %-10.4f %-10.4f %-10.4f %-10.4f%s%n",
                    s.tau, s.tp, s.fp, s.fn, s.tn, s.accuracy, s.precision, s.recall, s.f1, s.fpr, note);
        }
        System.out.println("=========================================================================================\n");
    }

    private void printProbabilityCalibrationAnalysis(List<ModelEvaluationRecord> models) {
        System.out.println("=========================================================================================");
        System.out.println("PROBABILITY CALIBRATION AND SCORE DISTRIBUTION ANALYSIS");
        System.out.println("=========================================================================================");
        System.out.println("Cost-sensitive training applies instance weights, shifting posterior distributions.");
        System.out.println("Mean predicted score by actual class:");
        System.out.printf("%-36s | %-16s | %-16s | %-16s%n",
                "Model", "Mean Legit Score", "Mean Fraud Score", "Score Separation");
        System.out.println("-------------------------------------+------------------+------------------+------------------");
        for (ModelEvaluationRecord m : models) {
            double legitSum = 0.0; int legitCount = 0;
            double fraudSum = 0.0; int fraudCount = 0;
            for (int i = 0; i < m.probabilities.length; i++) {
                if (m.labels[i] == 1) {
                    fraudSum += m.probabilities[i];
                    fraudCount++;
                } else {
                    legitSum += m.probabilities[i];
                    legitCount++;
                }
            }
            double meanLegit = legitCount > 0 ? legitSum / legitCount : 0.0;
            double meanFraud = fraudCount > 0 ? fraudSum / fraudCount : 0.0;
            double sep = meanFraud - meanLegit;
            System.out.printf("%-36s | %-16.6f | %-16.6f | %-16.6f%n",
                    m.name, meanLegit, meanFraud, sep);
        }
        System.out.println("=========================================================================================\n");
    }
}