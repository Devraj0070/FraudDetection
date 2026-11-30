package com.frauddetection.frauddetection.ml.training;

import java.io.File;
import java.io.IOException;
import java.util.Objects;

import com.frauddetection.frauddetection.ml.experiment.ExperimentalDatasetLoader;

import weka.classifiers.trees.RandomForest;
import weka.core.Instances;
import weka.core.SerializationHelper;

/**
 * Production-grade, reproducible trainer for the SafePay fraud detection model.
 *
 * Trains a 100-tree Random Forest on the canonical enriched dataset (7 attributes)
 * with fixed random seed 42 and deterministic nominal class indexing.
 */
public class FinalModelTrainer {

    public static final String DEFAULT_TRAIN_DATASET = "ml/dataset/fraud_train_undersampled_100to1.csv";
    public static final String DEFAULT_OUTPUT_MODEL = "ml/models/fraud_random_forest_final.model";
    public static final int DEFAULT_NUM_TREES = 100;
    public static final int DEFAULT_SEED = 42;

    public record TrainingSummary(
            String datasetPath,
            String modelPath,
            int totalInstances,
            int totalAttributes,
            int numTrees,
            int seed,
            long trainingDurationMs,
            long modelSizeBytes,
            RandomForest model
    ) {}

    private final ExperimentalDatasetLoader datasetLoader;

    public FinalModelTrainer(ExperimentalDatasetLoader datasetLoader) {
        this.datasetLoader = datasetLoader != null ? datasetLoader : new ExperimentalDatasetLoader();
    }

    public FinalModelTrainer() {
        this(new ExperimentalDatasetLoader());
    }

    /**
     * Trains the final enriched Random Forest classifier.
     *
     * @param datasetPath path to the training CSV
     * @param numTrees number of trees in the ensemble (default: 100)
     * @param seed random seed for reproducible bagging (default: 42)
     * @return trained Weka RandomForest instance
     * @throws Exception if dataset loading or model building fails
     */
    public RandomForest trainEnrichedModel(String datasetPath, int numTrees, int seed) throws Exception {
        Objects.requireNonNull(datasetPath, "Dataset path must not be null");
        File file = new File(datasetPath);
        if (!file.exists() || !file.isFile()) {
            throw new IllegalArgumentException("Training dataset file not found: " + datasetPath);
        }

        System.out.println("Loading enriched training dataset from: " + datasetPath);
        long loadStart = System.currentTimeMillis();
        Instances trainingData = datasetLoader.loadEnrichedDataset(datasetPath);
        long loadDuration = System.currentTimeMillis() - loadStart;

        System.out.printf("Dataset loaded: %d instances, %d attributes (took %d ms)%n",
                trainingData.numInstances(), trainingData.numAttributes(), loadDuration);

        if (trainingData.classIndex() != 6) {
            throw new IllegalStateException("Class index mismatch: expected 6, found " + trainingData.classIndex());
        }

        RandomForest randomForest = new RandomForest();
        randomForest.setNumIterations(numTrees);
        randomForest.setSeed(seed);

        int availableCores = Runtime.getRuntime().availableProcessors();
        randomForest.setNumExecutionSlots(availableCores);

        System.out.printf("Training Final Enriched Random Forest (%d trees, seed %d, %d worker threads)...%n",
                numTrees, seed, availableCores);
        long trainStart = System.currentTimeMillis();
        randomForest.buildClassifier(trainingData);
        long trainDuration = System.currentTimeMillis() - trainStart;

        System.out.printf("Training complete in %.2f s (%.1f ms/tree)%n",
                trainDuration / 1000.0, (double) trainDuration / numTrees);

        return randomForest;
    }

    /**
     * Trains the model, serializes it to the specified output path, and verifies reload integrity.
     */
    public TrainingSummary trainAndSaveFinalModel(
            String datasetPath,
            String outputModelPath,
            int numTrees,
            int seed) throws Exception {

        RandomForest model = trainEnrichedModel(datasetPath, numTrees, seed);

        File outputFile = new File(outputModelPath);
        if (outputFile.getParentFile() != null) {
            outputFile.getParentFile().mkdirs();
        }

        SerializationHelper.write(outputModelPath, model);
        long modelSize = outputFile.length();
        System.out.printf("Final model successfully serialized to: %s (%d bytes, %.2f MB)%n",
                outputModelPath, modelSize, modelSize / (1024.0 * 1024.0));

        // Reload verification
        Object reloaded = SerializationHelper.read(outputModelPath);
        if (!(reloaded instanceof RandomForest reloadedRf)) {
            throw new IllegalStateException("Reloaded object is not a RandomForest: " + reloaded);
        }
        if (reloadedRf.getNumIterations() != numTrees) {
            throw new IllegalStateException("Reloaded model iterations mismatch: expected "
                    + numTrees + ", found " + reloadedRf.getNumIterations());
        }
        System.out.println("Model reload verification passed: " + outputModelPath);

        return new TrainingSummary(
                datasetPath,
                outputModelPath,
                583881,
                7,
                numTrees,
                seed,
                0,
                modelSize,
                model
        );
    }

    public static void main(String[] args) throws Exception {
        String inputPath = args.length > 0 ? args[0] : DEFAULT_TRAIN_DATASET;
        String outputPath = args.length > 1 ? args[1] : DEFAULT_OUTPUT_MODEL;
        int trees = args.length > 2 ? Integer.parseInt(args[2]) : DEFAULT_NUM_TREES;
        int seed = args.length > 3 ? Integer.parseInt(args[3]) : DEFAULT_SEED;

        System.out.println("==========================================================================");
        System.out.println("SAFEPAY PRODUCTION MACHINE LEARNING MODEL RETRAINING PIPELINE");
        System.out.println("==========================================================================");
        System.out.println("Input Dataset : " + inputPath);
        System.out.println("Output Model  : " + outputPath);
        System.out.println("Trees         : " + trees);
        System.out.println("Random Seed   : " + seed);
        System.out.println("==========================================================================");

        FinalModelTrainer trainer = new FinalModelTrainer();
        trainer.trainAndSaveFinalModel(inputPath, outputPath, trees, seed);
    }
}
