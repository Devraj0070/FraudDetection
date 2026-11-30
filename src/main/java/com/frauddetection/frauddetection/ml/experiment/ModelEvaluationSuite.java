package com.frauddetection.frauddetection.ml.experiment;

import java.util.ArrayList;
import java.util.List;
import java.util.Objects;

import weka.classifiers.Classifier;
import weka.core.Instance;
import weka.core.Instances;
import weka.core.Utils;

/**
 * Standardized, allocation-efficient evaluation suite for fraud detection models.
 *
 * Implements:
 * - Robust confusion matrix and threshold metrics (Accuracy, Precision, Recall, F1, FPR, FNR)
 * - Exact ROC-AUC via Wilcoxon-Mann-Whitney U-statistic (O(N log N) stack-safe sort via weka.core.Utils.sort)
 * - Exact PR-AUC via step-wise trapezoidal interpolation
 * - Brier score calibration metric
 * - Equivalent FPR operating point lookup
 * - Score separation and probability distribution analysis
 */
public class ModelEvaluationSuite {

    public static final double[] DEFAULT_THRESHOLDS = {
            0.05, 0.10, 0.15, 0.20, 0.25, 0.30, 0.35, 0.40, 0.45, 0.50,
            0.55, 0.60, 0.65, 0.70, 0.75, 0.80, 0.85, 0.90
    };

    public record ThresholdMetrics(
            double threshold,
            int tp,
            int fp,
            int fn,
            int tn,
            double accuracy,
            double precision,
            double recall,
            double f1,
            double fpr,
            double fnr
    ) {}

    public record EvaluationReport(
            String modelName,
            int totalInstances,
            int totalFraud,
            int totalLegit,
            double rocAuc,
            double prAuc,
            double brierScore,
            double meanLegitScore,
            double meanFraudScore,
            double scoreSeparation,
            double bestF1,
            double bestThreshold,
            List<ThresholdMetrics> thresholdMetricsList,
            double[] probabilities,
            int[] labels
    ) {
        public ThresholdMetrics getMetricsAt(double tau) {
            for (ThresholdMetrics m : thresholdMetricsList) {
                if (Math.abs(m.threshold() - tau) < 0.001) {
                    return m;
                }
            }
            return thresholdMetricsList.get(0);
        }

        public ThresholdMetrics getClosestFprMetrics(double targetFpr) {
            ThresholdMetrics closest = thresholdMetricsList.get(0);
            double minDiff = Math.abs(closest.fpr() - targetFpr);
            for (ThresholdMetrics m : thresholdMetricsList) {
                double diff = Math.abs(m.fpr() - targetFpr);
                if (diff < minDiff) {
                    minDiff = diff;
                    closest = m;
                }
            }
            return closest;
        }
    }

    /**
     * Evaluates a classifier on a given dataset across all thresholds and global metrics.
     */
    public EvaluationReport evaluate(String modelName, Classifier classifier, Instances dataset) throws Exception {
        Objects.requireNonNull(modelName, "Model name cannot be null");
        Objects.requireNonNull(classifier, "Classifier cannot be null");
        Objects.requireNonNull(dataset, "Dataset cannot be null");

        int total = dataset.numInstances();
        int fraudClassIndex = dataset.classAttribute().indexOfValue("1");
        if (fraudClassIndex < 0) {
            throw new IllegalArgumentException("Dataset class attribute has no '1' (fraud) nominal value");
        }

        double[] probabilities = new double[total];
        int[] labels = new int[total];

        int totalFraud = 0;
        int totalLegit = 0;
        double fraudScoreSum = 0.0;
        double legitScoreSum = 0.0;
        double squaredErrorSum = 0.0;

        for (int i = 0; i < total; i++) {
            Instance inst = dataset.instance(i);
            int actualClass = (int) inst.classValue();
            boolean isFraud = actualClass == fraudClassIndex;

            labels[i] = isFraud ? 1 : 0;
            if (isFraud) {
                totalFraud++;
            } else {
                totalLegit++;
            }

            double[] dist = classifier.distributionForInstance(inst);
            double probFraud = (dist.length > fraudClassIndex) ? dist[fraudClassIndex] : 0.0;
            probabilities[i] = probFraud;

            if (isFraud) {
                fraudScoreSum += probFraud;
            } else {
                legitScoreSum += probFraud;
            }

            double diff = probFraud - (isFraud ? 1.0 : 0.0);
            squaredErrorSum += (diff * diff);
        }

        double meanLegitScore = totalLegit > 0 ? legitScoreSum / totalLegit : 0.0;
        double meanFraudScore = totalFraud > 0 ? fraudScoreSum / totalFraud : 0.0;
        double scoreSeparation = meanFraudScore - meanLegitScore;
        double brierScore = total > 0 ? squaredErrorSum / total : 0.0;

        double rocAuc = calculateRocAuc(probabilities, labels, total, totalFraud, totalLegit);
        double prAuc = calculatePrAuc(probabilities, labels, total, totalFraud);

        List<ThresholdMetrics> metricsList = new ArrayList<>(DEFAULT_THRESHOLDS.length);
        double bestF1 = -1.0;
        double bestTau = 0.50;

        for (double tau : DEFAULT_THRESHOLDS) {
            int tp = 0;
            int fp = 0;
            int fn = 0;
            int tn = 0;

            for (int i = 0; i < total; i++) {
                boolean pred = probabilities[i] >= tau;
                boolean actual = labels[i] == 1;

                if (pred && actual) tp++;
                else if (pred && !actual) fp++;
                else if (!pred && actual) fn++;
                else tn++;
            }

            double accuracy = (double) (tp + tn) / total;
            double precision = (tp + fp) > 0 ? (double) tp / (tp + fp) : 0.0;
            double recall = (tp + fn) > 0 ? (double) tp / (tp + fn) : 0.0;
            double f1 = (precision + recall) > 0 ? 2 * (precision * recall) / (precision + recall) : 0.0;
            double fpr = (fp + tn) > 0 ? (double) fp / (fp + tn) : 0.0;
            double fnr = (fn + tp) > 0 ? (double) fn / (fn + tp) : 0.0;

            if (f1 > bestF1) {
                bestF1 = f1;
                bestTau = tau;
            }

            metricsList.add(new ThresholdMetrics(
                    tau, tp, fp, fn, tn, accuracy, precision, recall, f1, fpr, fnr
            ));
        }

        return new EvaluationReport(
                modelName,
                total,
                totalFraud,
                totalLegit,
                rocAuc,
                prAuc,
                brierScore,
                meanLegitScore,
                meanFraudScore,
                scoreSeparation,
                bestF1,
                bestTau,
                metricsList,
                probabilities,
                labels
        );
    }

    private double calculateRocAuc(double[] probs, int[] labels, int total, int totalPos, int totalNeg) {
        if (totalPos == 0 || totalNeg == 0) return 0.5;

        // weka.core.Utils.sort returns ascending sorted indices in O(N log N) without recursion stack overflow
        int[] idx = Utils.sort(probs);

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

    private double calculatePrAuc(double[] probs, int[] labels, int total, int totalPos) {
        if (totalPos == 0) return 0.0;

        // Ascending sorted indices from Weka
        int[] ascIdx = Utils.sort(probs);

        // Reverse to descending order
        int[] idx = new int[total];
        for (int i = 0; i < total; i++) {
            idx[i] = ascIdx[total - 1 - i];
        }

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
}
