package com.frauddetection.frauddetection.ml.experiment;

import java.io.File;
import java.io.IOException;
import java.util.Objects;

import weka.classifiers.CostMatrix;
import weka.classifiers.meta.CostSensitiveClassifier;
import weka.classifiers.trees.RandomForest;
import weka.core.Instances;
import weka.core.SerializationHelper;
import weka.core.converters.CSVLoader;

/**
 * Separate experimental training workflow for cost-sensitive Random Forest classifiers.
 *
 * Implements cost-sensitive learning on the complete, original training dataset
 * (ml/dataset/fraud_train.csv) without undersampling. Configures Weka's CostMatrix
 * to penalize false negatives (missing fraud) relative to false positives, adjusting
 * instance weights during bootstrap bagging and tree induction.
 */
public class CostSensitiveTrainer {

    public static final String DEFAULT_TRAIN_DATASET = "ml/dataset/fraud_train.csv";
    public static final int DEFAULT_NUM_TREES = 100;
    public static final int DEFAULT_SEED = 42;

    public record TrainingResult(
            String modelPath,
            double costFN,
            double costFP,
            int numTrees,
            int seed,
            long trainingDurationMs,
            long modelSizeBytes,
            CostSensitiveClassifier classifier
    ) {}

    /**
     * Loads the complete training dataset directly with nominal class handling,
     * avoiding intermediate memory duplication.
     *
     * @param datasetPath path to fraud_train.csv
     * @return loaded Instances object with classIndex set to isFraud
     * @throws IOException on file I/O failure
     */
    public Instances loadFullTrainingDataset(String datasetPath) throws IOException {
        Objects.requireNonNull(datasetPath, "Dataset path must not be null");
        File file = new File(datasetPath);
        if (!file.exists() || !file.isFile()) {
            throw new IllegalArgumentException("Dataset file does not exist: " + datasetPath);
        }

        CSVLoader loader = new CSVLoader();
        loader.setSource(file);
        // Force the class attribute (last column, isFraud) to be parsed directly as nominal
        loader.setNominalAttributes("last");
        Instances data = loader.getDataSet();
        data.setClassIndex(data.numAttributes() - 1);
        return data;
    }

    /**
     * Creates a standard binary CostMatrix for fraud detection:
     * C(TN) = 0.0, C(FP) = costFP (default 1.0)
     * C(FN) = costFN (e.g. 2.0, 5.0, 10.0), C(TP) = 0.0
     *
     * In Weka CostMatrix format:
     * Row 0 = Actual Class 0 (Legitimate), Column 1 = Predicted Class 1 (Fraud) -> False Positive
     * Row 1 = Actual Class 1 (Fraud), Column 0 = Predicted Class 0 (Legitimate) -> False Negative
     */
    public CostMatrix createCostMatrix(double costFN, double costFP) {
        CostMatrix matrix = new CostMatrix(2);
        matrix.setCell(0, 0, 0.0);
        matrix.setCell(0, 1, costFP);
        matrix.setCell(1, 0, costFN);
        matrix.setCell(1, 1, 0.0);
        return matrix;
    }

    /**
     * Trains a cost-sensitive Random Forest model on the provided dataset.
     *
     * @param trainingData instances of full training data
     * @param costFN cost assigned to false negatives
     * @param costFP cost assigned to false positives
     * @param numTrees number of trees in base Random Forest
     * @param seed random seed for tree bagging and cost assignment
     * @param modelPath destination path for model serialization
     * @return TrainingResult with performance and artifact metadata
     * @throws Exception on training or serialization failure
     */
    public TrainingResult trainCostSensitiveModel(
            Instances trainingData,
            double costFN,
            double costFP,
            int numTrees,
            int seed,
            String modelPath) throws Exception {

        Objects.requireNonNull(trainingData, "Training data must not be null");
        Objects.requireNonNull(modelPath, "Model path must not be null");

        // Base Random Forest learner matching production architecture
        RandomForest baseRf = new RandomForest();
        baseRf.setNumIterations(numTrees);
        baseRf.setSeed(seed);
        // Bound parallel slots to 3 to ensure memory safety on 6M records
        int availableSlots = Math.min(3, Runtime.getRuntime().availableProcessors());
        baseRf.setNumExecutionSlots(availableSlots);

        // Construct CostSensitiveClassifier in instance-weighting mode (minimizeExpectedCost = false)
        CostSensitiveClassifier costClassifier = new CostSensitiveClassifier();
        costClassifier.setClassifier(baseRf);
        costClassifier.setCostMatrix(createCostMatrix(costFN, costFP));
        costClassifier.setMinimizeExpectedCost(false);
        costClassifier.setSeed(seed);

        System.out.printf("Training CostSensitiveClassifier (FN Cost = %.1f, FP Cost = %.1f, %d trees, seed %d, %d slots)...%n",
                costFN, costFP, numTrees, seed, availableSlots);
        long startTime = System.currentTimeMillis();

        // Pass trainingData directly; CostSensitiveClassifier creates internal weighted instance copy
        costClassifier.buildClassifier(trainingData);

        long durationMs = System.currentTimeMillis() - startTime;
        System.out.printf("Cost-sensitive model training complete in %.2f s (%.1f ms/tree)%n",
                durationMs / 1000.0, (double) durationMs / numTrees);

        // Serialize model
        File modelFile = new File(modelPath);
        if (modelFile.getParentFile() != null) {
            modelFile.getParentFile().mkdirs();
        }
        SerializationHelper.write(modelPath, costClassifier);
        long modelSize = modelFile.length();
        System.out.printf("Model saved to: %s (%d bytes, %.2f MB)%n",
                modelPath, modelSize, modelSize / (1024.0 * 1024.0));

        // Reload verification
        Object reloaded = SerializationHelper.read(modelPath);
        if (!(reloaded instanceof CostSensitiveClassifier)) {
            throw new IllegalStateException("Reloaded model is not a CostSensitiveClassifier: " + reloaded);
        }
        System.out.println("Model reload verification passed: " + modelPath);

        return new TrainingResult(
                modelPath,
                costFN,
                costFP,
                numTrees,
                seed,
                durationMs,
                modelSize,
                costClassifier
        );
    }
}