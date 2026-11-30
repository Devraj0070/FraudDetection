package com.frauddetection.frauddetection.ml;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.io.File;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.MethodOrderer;
import org.junit.jupiter.api.Order;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.TestMethodOrder;

import com.frauddetection.frauddetection.ml.experiment.DatasetUndersampler;
import com.frauddetection.frauddetection.ml.experiment.ExperimentalModelTrainer;
import com.frauddetection.frauddetection.ml.training.DatasetLoader;

import weka.classifiers.trees.RandomForest;
import weka.core.Instance;
import weka.core.Instances;
import weka.core.SerializationHelper;

@TestMethodOrder(MethodOrderer.OrderAnnotation.class)
public class UndersampledModelExperimentTest {

    private static final String INPUT_TRAIN_DATASET = DatasetUndersampler.DEFAULT_INPUT_PATH;
    private static final String OUTPUT_SAMPLED_DATASET = DatasetUndersampler.DEFAULT_OUTPUT_PATH;
    private static final String OUTPUT_MODEL_PATH = ExperimentalModelTrainer.DEFAULT_OUTPUT_MODEL;
    private static final String VALIDATION_DATASET = "ml/dataset/fraud_validation.csv";
    private static final String PRODUCTION_MODEL_PATH = "ml/models/rollback/fraud_random_forest_final_v1_legacy.model";

    @Test
    @Order(1)
    @DisplayName("Step 1: Execute memory-conscious 100:1 random undersampling with seed 42")
    void shouldExecuteUndersamplingCorrectly() throws Exception {
        File inputFile = new File(INPUT_TRAIN_DATASET);
        assertTrue(inputFile.exists(), "Source training dataset must exist: " + INPUT_TRAIN_DATASET);

        DatasetUndersampler undersampler = new DatasetUndersampler();
        DatasetUndersampler.UndersampleResult result = undersampler.undersample();

        System.out.println("=========================================================================================");
        System.out.println("UNDERSAMPLING EXECUTION SUMMARY");
        System.out.println("=========================================================================================");
        System.out.println("Source Dataset       : " + result.inputPath());
        System.out.println("Output Dataset       : " + result.outputPath());
        System.out.println("Random Seed          : " + result.seed());
        System.out.println("Target Ratio         : " + result.targetRatio() + " : 1");
        System.out.println("Total Input Records  : " + result.totalInputRecords());
        System.out.println("Fraud Records        : " + result.totalFraudRecords() + " (all 100% retained)");
        System.out.println("Legit Records Total  : " + result.totalLegitRecords());
        System.out.println("Legit Records Sampled: " + result.sampledLegitRecords() + " (undersampled)");
        System.out.println("Total Sampled Dataset: " + result.totalSampledRecords());
        System.out.printf("Actual Sampled Ratio : %.2f : 1%n", result.actualRatio());
        System.out.println("=========================================================================================");

        assertEquals(5781, result.totalFraudRecords(), "All 5,781 fraudulent training records must be retained");
        assertEquals(578100, result.sampledLegitRecords(), "Target legitimate count must be exactly 578,100 (100 * 5,781)");
        assertEquals(583881, result.totalSampledRecords(), "Total records must be 583,881");
        assertEquals(100.0, result.actualRatio(), 0.001, "Actual ratio must be 100.0 : 1");

        File outputFile = new File(OUTPUT_SAMPLED_DATASET);
        assertTrue(outputFile.exists() && outputFile.length() > 0, "Sampled dataset file must exist and be non-empty");
    }

    @Test
    @Order(2)
    @DisplayName("Step 2: Train 200-tree experimental Random Forest on undersampled dataset")
    void shouldTrainAndPersistExperimentalModel() throws Exception {
        File sampledFile = new File(OUTPUT_SAMPLED_DATASET);
        assertTrue(sampledFile.exists(), "Sampled dataset must exist before training: " + OUTPUT_SAMPLED_DATASET);

        ExperimentalModelTrainer trainer = new ExperimentalModelTrainer();
        RandomForest trainedModel = trainer.trainAndSaveExperimentalModel(OUTPUT_SAMPLED_DATASET, OUTPUT_MODEL_PATH);

        assertNotNull(trainedModel, "Trained model must not be null");
        assertEquals(200, trainedModel.getNumIterations(), "Model must contain exactly 200 decision trees");

        File modelFile = new File(OUTPUT_MODEL_PATH);
        assertTrue(modelFile.exists() && modelFile.length() > 0, "Model file must exist and be non-empty");
    }

    @Test
    @Order(3)
    @DisplayName("Step 3: Evaluate experimental model strictly on validation dataset across thresholds")
    void shouldEvaluateExperimentalModelOnValidationDataset() throws Exception {
        File modelFile = new File(OUTPUT_MODEL_PATH);
        assertTrue(modelFile.exists(), "Experimental model must exist: " + OUTPUT_MODEL_PATH);

        File valFile = new File(VALIDATION_DATASET);
        assertTrue(valFile.exists(), "Validation dataset must exist: " + VALIDATION_DATASET);

        // Load experimental model
        RandomForest experimentalModel = (RandomForest) SerializationHelper.read(OUTPUT_MODEL_PATH);
        assertEquals(200, experimentalModel.getNumIterations());

        // Load production baseline model for side-by-side validation comparison
        RandomForest productionModel = (RandomForest) SerializationHelper.read(PRODUCTION_MODEL_PATH);

        DatasetLoader datasetLoader = new DatasetLoader();
        Instances validationDataset = datasetLoader.loadDataset(VALIDATION_DATASET);

        int totalInstances = validationDataset.numInstances();
        assertEquals(191147, totalInstances, "Validation dataset instance count mismatch");

        double[] expProbabilities = new double[totalInstances];
        double[] prodProbabilities = new double[totalInstances];
        int[] labels = new int[totalInstances];

        System.out.println("Scoring " + totalInstances + " validation instances with experimental and baseline models...");
        for (int i = 0; i < totalInstances; i++) {
            Instance inst = validationDataset.instance(i);
            labels[i] = (int) inst.classValue();
            expProbabilities[i] = experimentalModel.distributionForInstance(inst)[1];
            prodProbabilities[i] = productionModel.distributionForInstance(inst)[1];
        }

        System.out.println();
        System.out.println("=========================================================================================");
        System.out.println("EXPERIMENTAL UNDERSAMPLED MODEL (200 Trees, 100:1 Ratio)");
        System.out.println("EVALUATION ON VALIDATION DATASET (" + VALIDATION_DATASET + ")");
        System.out.println("=========================================================================================");
        System.out.printf("%-10s %-8s %-8s %-8s %-8s %-10s %-10s %-10s %-10s %-10s %-10s%n",
                "Threshold", "TP", "FP", "FN", "TN", "Accuracy", "Precision", "Recall", "F1", "FPR", "FNR");
        System.out.println("-----------------------------------------------------------------------------------------");

        double[] thresholds = {0.10, 0.15, 0.20, 0.25, 0.30, 0.35, 0.40, 0.45, 0.50};
        double bestExpF1 = -1.0;
        double bestExpThreshold = 0.50;

        for (double tau : thresholds) {
            int tp = 0, fp = 0, fn = 0, tn = 0;
            for (int i = 0; i < totalInstances; i++) {
                boolean predictedFraud = expProbabilities[i] >= tau;
                boolean actualFraud = labels[i] == 1;

                if (predictedFraud && actualFraud) tp++;
                else if (predictedFraud && !actualFraud) fp++;
                else if (!predictedFraud && actualFraud) fn++;
                else tn++;
            }

            double accuracy = (double) (tp + tn) / totalInstances;
            double precision = (tp + fp) > 0 ? (double) tp / (tp + fp) : 0.0;
            double recall = (tp + fn) > 0 ? (double) tp / (tp + fn) : 0.0;
            double f1 = (precision + recall) > 0 ? 2 * (precision * recall) / (precision + recall) : 0.0;
            double fpr = (fp + tn) > 0 ? (double) fp / (fp + tn) : 0.0;
            double fnr = (fn + tp) > 0 ? (double) fn / (fn + tp) : 0.0;

            if (f1 > bestExpF1) {
                bestExpF1 = f1;
                bestExpThreshold = tau;
            }

            System.out.printf("tau = %4.2f  %-8d %-8d %-8d %-8d %-10.4f %-10.4f %-10.4f %-10.4f %-10.4f %-10.4f%n",
                    tau, tp, fp, fn, tn, accuracy, precision, recall, f1, fpr, fnr);
        }

        System.out.println("-----------------------------------------------------------------------------------------");
        System.out.printf("Experimental Model Optimal F1 Threshold: tau = %.2f (F1 = %.4f)%n", bestExpThreshold, bestExpF1);
        System.out.println("=========================================================================================");
        System.out.println();

        // Print Side-by-Side Comparison at Standard Thresholds (0.50 baseline, 0.25 production, and optimal F1)
        printComparison(expProbabilities, prodProbabilities, labels, totalInstances, 0.50, "Standard Baseline (tau = 0.50)");
        printComparison(expProbabilities, prodProbabilities, labels, totalInstances, 0.25, "Production Operating Point (tau = 0.25)");
        printComparison(expProbabilities, prodProbabilities, labels, totalInstances, bestExpThreshold, "Optimal F1 Operating Point (tau = " + String.format("%.2f", bestExpThreshold) + ")");
    }

    private void printComparison(double[] expProbs, double[] prodProbs, int[] labels, int total, double tau, String title) {
        int expTp = 0, expFp = 0, expFn = 0, expTn = 0;
        int prodTp = 0, prodFp = 0, prodFn = 0, prodTn = 0;

        for (int i = 0; i < total; i++) {
            boolean actualFraud = labels[i] == 1;

            boolean expFraud = expProbs[i] >= tau;
            if (expFraud && actualFraud) expTp++;
            else if (expFraud && !actualFraud) expFp++;
            else if (!expFraud && actualFraud) expFn++;
            else expTn++;

            boolean prodFraud = prodProbs[i] >= tau;
            if (prodFraud && actualFraud) prodTp++;
            else if (prodFraud && !actualFraud) prodFp++;
            else if (!prodFraud && actualFraud) prodFn++;
            else prodTn++;
        }

        double expPrec = (expTp + expFp) > 0 ? (double) expTp / (expTp + expFp) : 0.0;
        double expRec = (expTp + expFn) > 0 ? (double) expTp / (expTp + expFn) : 0.0;
        double expF1 = (expPrec + expRec) > 0 ? 2 * (expPrec * expRec) / (expPrec + expRec) : 0.0;
        double expFpr = (expFp + expTn) > 0 ? (double) expFp / (expFp + expTn) : 0.0;

        double prodPrec = (prodTp + prodFp) > 0 ? (double) prodTp / (prodTp + prodFp) : 0.0;
        double prodRec = (prodTp + prodFn) > 0 ? (double) prodTp / (prodTp + prodFn) : 0.0;
        double prodF1 = (prodPrec + prodRec) > 0 ? 2 * (prodPrec * prodRec) / (prodPrec + prodRec) : 0.0;
        double prodFpr = (prodFp + prodTn) > 0 ? (double) prodFp / (prodFp + prodTn) : 0.0;

        System.out.println("=========================================================================================");
        System.out.println("COMPARISON AT " + title.toUpperCase());
        System.out.println("=========================================================================================");
        System.out.printf("%-20s | %-32s | %-32s%n", "Metric", "Production Model (1051:1, 100 Trees)", "Experimental Model (100:1, 200 Trees)");
        System.out.println("---------------------+----------------------------------+----------------------------------");
        System.out.printf("%-20s | TP=%-5d FP=%-5d               | TP=%-5d FP=%-5d%n", "Confusion Matrix", prodTp, prodFp, expTp, expFp);
        System.out.printf("%-20s | FN=%-5d TN=%-5d               | FN=%-5d TN=%-5d%n", "", prodFn, prodTn, expFn, expTn);
        System.out.printf("%-20s | %-10.4f (%.2f%%)               | %-10.4f (%.2f%%) [Delta: %+6.2f%%]%n", "Recall", prodRec, prodRec * 100, expRec, expRec * 100, (expRec - prodRec) * 100);
        System.out.printf("%-20s | %-10.4f (%.2f%%)               | %-10.4f (%.2f%%) [Delta: %+6.2f%%]%n", "Precision", prodPrec, prodPrec * 100, expPrec, expPrec * 100, (expPrec - prodPrec) * 100);
        System.out.printf("%-20s | %-10.4f                       | %-10.4f        [Delta: %+6.4f]%n", "F1 Score", prodF1, expF1, expF1 - prodF1);
        System.out.printf("%-20s | %-10.4f (%.4f%%)             | %-10.4f (%.4f%%) [Delta: %+6.4f%%]%n", "FPR", prodFpr, prodFpr * 100, expFpr, expFpr * 100, (expFpr - prodFpr) * 100);
        System.out.println("=========================================================================================");
        System.out.println();
    }
}
