package com.frauddetection.frauddetection.ml.training;

import java.io.File;

import com.frauddetection.frauddetection.ml.experiment.ExperimentalDatasetLoader;

import weka.core.Instances;
import weka.core.converters.CSVLoader;
import weka.filters.Filter;
import weka.filters.unsupervised.attribute.NumericToNominal;

public class DatasetLoader {

    private final ExperimentalDatasetLoader experimentalDatasetLoader = new ExperimentalDatasetLoader();

    public Instances loadDataset(String filePath) throws Exception {
        File file = new File(filePath);
        if (!file.exists()) {
            throw new IllegalArgumentException("Dataset file does not exist: " + filePath);
        }

        // Canonical streaming loader for 4-column PaySim partitions ensuring zero memory cloning and fixed nominal order
        if (filePath.contains("fraud_train") || filePath.contains("fraud_validation") || filePath.contains("fraud_test")) {
            return experimentalDatasetLoader.loadStandardDataset(filePath);
        }

        CSVLoader loader = new CSVLoader();
        loader.setSource(file);
        Instances dataset = loader.getDataSet();
        dataset.setClassIndex(dataset.numAttributes() - 1);

        if (dataset.classAttribute().isNumeric()) {
            NumericToNominal filter = new NumericToNominal();
            filter.setAttributeIndices(Integer.toString(dataset.classIndex() + 1));
            filter.setInputFormat(dataset);
            dataset = Filter.useFilter(dataset, filter);
            dataset.setClassIndex(dataset.numAttributes() - 1);
        }

        return dataset;
    }

    public Instances loadEnrichedDataset(String filePath) throws Exception {
        return experimentalDatasetLoader.loadEnrichedDataset(filePath);
    }
}
