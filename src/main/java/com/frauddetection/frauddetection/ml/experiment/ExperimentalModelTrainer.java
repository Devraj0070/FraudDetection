package com.frauddetection.frauddetection.ml.experiment;

import java.io.File;
import java.io.InputStream;
import java.util.Objects;

import com.frauddetection.frauddetection.ml.training.DatasetLoader;

import weka.classifiers.trees.RandomForest;
import weka.core.Instances;
import weka.core.SerializationHelper;

/**
 * Separate experimental training workflow for undersampled Random Forest classifiers.
 *
 * Trains a 200-tree Random Forest on the undersampled training partition without modifying
 * or overwriting the 100-tree production model artifact.
 */
public class ExperimentalModelTrainer {

    public static final String DEFAULT_TRAIN_DATASET = "ml/dataset/fraud_train_undersampled_100to1.csv";
    public static final String DEFAULT_OUTPUT_MODEL = "ml/models/fraud_random_forest_undersampled_100to1.model";
    public static final int DEFAULT_NUM_TREES = 200;
    public static final int DEFAULT_SEED = 42;

    private final DatasetLoader datasetLoader;

    public ExperimentalModelTrainer(DatasetLoader datasetLoader) {
        this.datasetLoader = datasetLoader != null ? datasetLoader : new DatasetLoader();
    }

    public ExperimentalModelTrainer() {
        this(new DatasetLoader());
    }

    /**
     * Trains an experimental Random Forest on the specified dataset with 200 iterations and seed 42.
     *
     * @param datasetPath path to the undersampled CSV
     * @param numTrees number of decision trees (e.g. 200)
     * @param seed random seed for tree bagging
     * @return trained Weka RandomForest instance
     * @throws Exception if dataset loading or model training fails
     */
    public RandomForest trainExperimentalModel(String datasetPath, int numTrees, int seed) throws Exception {
        Objects.requireNonNull(datasetPath, "Dataset path must not be null");

        File file = new File(datasetPath);
        if (!file.exists() || !file.isFile()) {
            throw new IllegalArgumentException("Dataset file does not exist: " + datasetPath);
        }

        System.out.println("Loading undersampled training dataset from: " + datasetPath);
        long startTime = System.currentTimeMillis();
        Instances trainingData = datasetLoader.loadDataset(datasetPath);
        long loadTime = System.currentTimeMillis() - startTime;
        System.out.printf("Dataset loaded successfully: %d instances, %d attributes (took %d ms)%n",
                trainingData.numInstances(), trainingData.numAttributes(), loadTime);

        // Verify class attribute
        if (trainingData.classIndex() < 0) {
            throw new IllegalStateException("Class index is not set on training dataset");
        }
        if (trainingData.numClasses() != 2) {
            throw new IllegalStateException("Expected 2 nominal classes, but found: " + trainingData.numClasses());
        }

        RandomForest randomForest = new RandomForest();
        randomForest.setNumIterations(numTrees);
        randomForest.setSeed(seed);

        // Utilize available CPU hardware threads for parallel tree construction
        int availableCores = Runtime.getRuntime().availableProcessors();
        randomForest.setNumExecutionSlots(availableCores);

        System.out.printf("Building experimental Random Forest (%d trees, seed %d, %d worker threads)...%n",
                numTrees, seed, availableCores);
        long trainStart = System.currentTimeMillis();
        randomForest.buildClassifier(trainingData);
        long trainDuration = System.currentTimeMillis() - trainStart;
        System.out.printf("Random Forest training complete in %.2f seconds (%.1f ms/tree)%n",
                trainDuration / 1000.0, (double) trainDuration / numTrees);

        return randomForest;
    }

    /**
     * Trains and serializes the experimental model to the specified destination,
     * then validates by reloading the model.
     *
     * @param datasetPath source undersampled CSV
     * @param modelPath destination model path
     * @return trained and verified RandomForest
     * @throws Exception on training or serialization failure
     */
    public RandomForest trainAndSaveExperimentalModel(
            String datasetPath,
            String modelPath) throws Exception {

        RandomForest model = trainExperimentalModel(datasetPath, DEFAULT_NUM_TREES, DEFAULT_SEED);

        File modelFile = new File(modelPath);
        if (modelFile.getParentFile() != null) {
            modelFile.getParentFile().mkdirs();
        }

        SerializationHelper.write(modelPath, model);
        System.out.println("Experimental model successfully saved to: " + modelPath);

        // Verify reload integrity
        Object reloaded = SerializationHelper.read(modelPath);
        if (!(reloaded instanceof RandomForest reloadedRf)) {
            throw new IllegalStateException("Reloaded object is not a RandomForest: " + reloaded);
        }
        if (reloadedRf.getNumIterations() != DEFAULT_NUM_TREES) {
            throw new IllegalStateException("Reloaded model iterations mismatch: expected "
                    + DEFAULT_NUM_TREES + ", found " + reloadedRf.getNumIterations());
        }
        System.out.println("Experimental model reload verification passed: " + modelPath);

        return reloadedRf;
    }
}
