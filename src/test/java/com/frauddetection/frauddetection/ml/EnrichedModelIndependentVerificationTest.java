package com.frauddetection.frauddetection.ml;

import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.io.BufferedReader;
import java.io.File;
import java.io.FileInputStream;
import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import com.frauddetection.frauddetection.ml.experiment.ExperimentalDatasetLoader;

import weka.classifiers.Classifier;
import weka.core.Attribute;
import weka.core.DenseInstance;
import weka.core.Instances;
import weka.core.SerializationHelper;
import weka.core.Utils;

public class EnrichedModelIndependentVerificationTest {

    public static final String MODEL_PATH = "ml/models/fraud_random_forest_final.model";
    public static final String TEST_DATASET = "ml/dataset/fraud_test.csv";

    @Test
    @DisplayName("Independent reproduction of Enriched Model evaluation on fraud_test.csv")
    void independentlyVerifyEnrichedModelOnTestSet() throws Exception {
        File modelFile = new File(MODEL_PATH);
        assertTrue(modelFile.exists(), "Model file must exist: " + MODEL_PATH);

        Classifier model = (Classifier) SerializationHelper.read(MODEL_PATH);
        assertNotNull(model, "Deserialized model must not be null");

        // Manually build test instances and compute features independently
        Instances testHeader = ExperimentalDatasetLoader.createEnrichedHeader("TestVerification", 90000);
        Attribute typeAttr = testHeader.attribute(2);
        Attribute isCompleteDrainAttr = testHeader.attribute(5);
        Attribute classAttr = testHeader.attribute(6);

        int fraudClassIndex = classAttr.indexOfValue("1");
        int legitClassIndex = classAttr.indexOfValue("0");

        int totalRecords = 0;
        int totalFraud = 0;
        int totalLegit = 0;

        int drainFraudTotal = 0;
        int nonDrainFraudTotal = 0;
        int drainLegitTotal = 0;
        int nonDrainLegitTotal = 0;

        List<Double> probs = new ArrayList<>(90000);
        List<Integer> labels = new ArrayList<>(90000);
        List<Boolean> isDrainList = new ArrayList<>(90000);
        List<String> rawLines = new ArrayList<>(90000);

        try (BufferedReader reader = new BufferedReader(
                new InputStreamReader(new FileInputStream(TEST_DATASET), StandardCharsets.UTF_8))) {

            String headerLine = reader.readLine();
            String line;
            while ((line = reader.readLine()) != null) {
                if (line.isEmpty()) continue;
                totalRecords++;

                String[] parts = line.split(",");
                double amount = Double.parseDouble(parts[0]);
                double balance = Double.parseDouble(parts[1]);
                String typeStr = parts[2].trim();
                int label = Integer.parseInt(parts[3].trim());

                boolean isDrain = Math.abs(amount - balance) < 0.01;
                isDrainList.add(isDrain);
                labels.add(label);
                rawLines.add(line);

                if (label == 1) {
                    totalFraud++;
                    if (isDrain) drainFraudTotal++; else nonDrainFraudTotal++;
                } else {
                    totalLegit++;
                    if (isDrain) drainLegitTotal++; else nonDrainLegitTotal++;
                }

                int typeIdx = typeAttr.indexOfValue(typeStr);
                double drainRatio = amount / (balance + 1.0);
                double balanceDiff = balance - amount;
                int completeDrainIdx = isDrain ? 1 : 0;

                DenseInstance inst = new DenseInstance(7);
                inst.setDataset(testHeader);
                inst.setValue(0, amount);
                inst.setValue(1, balance);
                inst.setValue(2, typeIdx);
                inst.setValue(3, drainRatio);
                inst.setValue(4, balanceDiff);
                inst.setValue(5, completeDrainIdx);
                inst.setValue(6, label);

                double[] dist = model.distributionForInstance(inst);
                double probFraud = dist[fraudClassIndex];
                probs.add(probFraud);
            }
        }

        System.out.println("==========================================================================");
        System.out.println("INDEPENDENT REPRODUCTION & ROBUSTNESS AUDIT: ENRICHED MODEL");
        System.out.println("Model Artifact : " + MODEL_PATH);
        System.out.println("Test Dataset   : " + TEST_DATASET);
        System.out.printf("Total Records  : %d (Fraud: %d, Legit: %d)%n", totalRecords, totalFraud, totalLegit);
        System.out.printf("Fraud Split    : %d Complete Drain (%.2f%%), %d Non-Drain (%.2f%%)%n",
                drainFraudTotal, (drainFraudTotal * 100.0 / totalFraud),
                nonDrainFraudTotal, (nonDrainFraudTotal * 100.0 / totalFraud));
        System.out.printf("Legit Split    : %d Complete Drain (%.2f%%), %d Non-Drain (%.2f%%)%n",
                drainLegitTotal, (drainLegitTotal * 100.0 / totalLegit),
                nonDrainLegitTotal, (nonDrainLegitTotal * 100.0 / totalLegit));
        System.out.println("==========================================================================");

        // Evaluate at production threshold tau = 0.25
        double tau = 0.25;
        int tp = 0, fp = 0, fn = 0, tn = 0;
        int drainTp = 0, drainFn = 0;
        int nonDrainTp = 0, nonDrainFn = 0;

        List<String> falsePositives = new ArrayList<>();
        List<String> falseNegatives = new ArrayList<>();

        for (int i = 0; i < totalRecords; i++) {
            double p = probs.get(i);
            int y = labels.get(i);
            boolean isDrain = isDrainList.get(i);
            boolean pred = p >= tau;

            if (pred && y == 1) {
                tp++;
                if (isDrain) drainTp++; else nonDrainTp++;
            } else if (pred && y == 0) {
                fp++;
                falsePositives.add("Line " + (i + 2) + ": " + rawLines.get(i) + " | score=" + p);
            } else if (!pred && y == 1) {
                fn++;
                if (isDrain) drainFn++; else nonDrainFn++;
                falseNegatives.add("Line " + (i + 2) + ": " + rawLines.get(i) + " | score=" + p + " | isDrain=" + isDrain);
            } else {
                tn++;
            }
        }

        double precision = (double) tp / (tp + fp);
        double recall = (double) tp / (tp + fn);
        double f1 = 2 * precision * recall / (precision + recall);
        double fpr = (double) fp / (fp + tn);

        System.out.printf("VERIFIED OVERALL METRICS AT tau = %.2f:%n", tau);
        System.out.printf("  TP: %d, FP: %d, FN: %d, TN: %d%n", tp, fp, fn, tn);
        System.out.printf("  Recall   : %.6f (%.4f%%)%n", recall, recall * 100);
        System.out.printf("  Precision: %.6f (%.4f%%)%n", precision, precision * 100);
        System.out.printf("  F1 Score : %.6f%n", f1);
        System.out.printf("  FPR      : %.6f (%.5f%%)%n", fpr, fpr * 100);

        System.out.println("\nSUB-COHORT RECALL DECOMPOSITION:");
        System.out.printf("  Complete-Drain Fraud Recall: %d / %d (%.2f%%)%n",
                drainTp, drainFraudTotal, (drainTp * 100.0 / drainFraudTotal));
        System.out.printf("  Non-Drain Fraud Recall     : %d / %d (%.2f%%)%n",
                nonDrainTp, nonDrainFraudTotal, (nonDrainTp * 100.0 / nonDrainFraudTotal));

        System.out.println("\nFALSE POSITIVES INSPECTION (Total " + falsePositives.size() + "):");
        for (String fpStr : falsePositives) {
            System.out.println("  " + fpStr);
        }

        System.out.println("\nFALSE NEGATIVES INSPECTION (Total " + falseNegatives.size() + "):");
        for (String fnStr : falseNegatives) {
            System.out.println("  " + fnStr);
        }

        // Calculate ROC-AUC & PR-AUC independently
        double[] pArr = new double[totalRecords];
        for (int i = 0; i < totalRecords; i++) pArr[i] = probs.get(i);
        int[] sortedIndices = Utils.sort(pArr);

        // ROC-AUC
        double rankSum = 0;
        int i = 0;
        while (i < totalRecords) {
            int j = i;
            while (j < totalRecords && Double.compare(pArr[sortedIndices[j]], pArr[sortedIndices[i]]) == 0) j++;
            double avgRank = 1.0 + (i + j - 1) / 2.0;
            for (int k = i; k < j; k++) {
                if (labels.get(sortedIndices[k]) == 1) rankSum += avgRank;
            }
            i = j;
        }
        double rocAuc = (rankSum - ((double) totalFraud * (totalFraud + 1)) / 2.0) / ((double) totalFraud * totalLegit);

        // PR-AUC
        int[] descIndices = new int[totalRecords];
        for (int k = 0; k < totalRecords; k++) descIndices[k] = sortedIndices[totalRecords - 1 - k];
        double prAuc = 0.0;
        long currTp = 0, currFp = 0;
        double prevR = 0.0;
        i = 0;
        while (i < totalRecords) {
            int j = i;
            while (j < totalRecords && Double.compare(pArr[descIndices[j]], pArr[descIndices[i]]) == 0) {
                if (labels.get(descIndices[j]) == 1) currTp++; else currFp++;
                j++;
            }
            double r = (double) currTp / totalFraud;
            double p = (double) currTp / (currTp + currFp);
            prAuc += (r - prevR) * p;
            prevR = r;
            i = j;
        }

        System.out.println("\nVERIFIED GLOBAL DISCRIMINATION METRICS:");
        System.out.printf("  ROC-AUC: %.6f%n", rocAuc);
        System.out.printf("  PR-AUC : %.6f%n", prAuc);
        System.out.println("==========================================================================");
    }
}
