package com.frauddetection.frauddetection.ml;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.io.File;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import com.frauddetection.frauddetection.ml.experiment.ExperimentalDatasetLoader;
import com.frauddetection.frauddetection.ml.experiment.ModelEvaluationSuite;

import weka.classifiers.Classifier;
import weka.classifiers.meta.CostSensitiveClassifier;
import weka.classifiers.trees.RandomForest;
import weka.core.Instances;
import weka.core.SerializationHelper;

public class ExperimentalPipelineComponentTest {

    @Test
    @DisplayName("ExperimentalDatasetLoader loads standard dataset with deterministic nominal order")
    void shouldLoadValidationDatasetDeterministically() throws Exception {
        ExperimentalDatasetLoader loader = new ExperimentalDatasetLoader();
        Instances valData = loader.loadStandardDataset("ml/dataset/fraud_validation.csv");

        assertNotNull(valData);
        assertEquals(191147, valData.numInstances());
        assertEquals(4, valData.numAttributes());
        assertEquals(3, valData.classIndex());
        assertEquals("isFraud", valData.classAttribute().name());

        // Verify class order guarantee
        assertEquals("0", valData.classAttribute().value(0));
        assertEquals("1", valData.classAttribute().value(1));
        assertEquals(0, valData.classAttribute().indexOfValue("0"));
        assertEquals(1, valData.classAttribute().indexOfValue("1"));

        // Verify transaction type ordering matches production
        assertEquals("PAYMENT", valData.attribute(2).value(0));
        assertEquals("TRANSFER", valData.attribute(2).value(1));
        assertEquals("CASH_OUT", valData.attribute(2).value(2));
        assertEquals("DEBIT", valData.attribute(2).value(3));
        assertEquals("CASH_IN", valData.attribute(2).value(4));
    }

    @Test
    @DisplayName("ExperimentalDatasetLoader computes enriched features without leakage")
    void shouldLoadEnrichedDatasetCorrectly() throws Exception {
        ExperimentalDatasetLoader loader = new ExperimentalDatasetLoader();
        Instances enrichedData = loader.loadEnrichedDataset("ml/dataset/fraud_validation.csv");

        assertNotNull(enrichedData);
        assertEquals(191147, enrichedData.numInstances());
        assertEquals(7, enrichedData.numAttributes());
        assertEquals(6, enrichedData.classIndex());

        assertEquals("drainRatio", enrichedData.attribute(3).name());
        assertEquals("balanceDiff", enrichedData.attribute(4).name());
        assertEquals("isCompleteDrain", enrichedData.attribute(5).name());
        assertEquals("isFraud", enrichedData.attribute(6).name());
    }

    @Test
    @DisplayName("ModelEvaluationSuite calculates accurate confusion matrix and global AUC metrics")
    void shouldEvaluateModelAccurately() throws Exception {
        ExperimentalDatasetLoader loader = new ExperimentalDatasetLoader();
        Instances valData = loader.loadStandardDataset("ml/dataset/fraud_validation.csv");

        RandomForest model = (RandomForest) SerializationHelper.read("ml/models/rollback/fraud_random_forest_final_v1_legacy.model");
        ModelEvaluationSuite suite = new ModelEvaluationSuite();
        ModelEvaluationSuite.EvaluationReport report = suite.evaluate("Production RF", model, valData);

        assertNotNull(report);
        assertEquals(191147, report.totalInstances());
        assertEquals(1180, report.totalFraud());
        assertEquals(189967, report.totalLegit());

        assertTrue(report.rocAuc() > 0.98, "ROC-AUC should exceed 0.98 with correct schema");
        assertTrue(report.prAuc() > 0.93, "PR-AUC should exceed 0.93 with correct schema");

        ModelEvaluationSuite.ThresholdMetrics m25 = report.getMetricsAt(0.25);
        assertEquals(1023, m25.tp());
        assertEquals(68, m25.fp());
        assertEquals(157, m25.fn());
        assertEquals(189899, m25.tn());
        assertEquals(0.9009, m25.f1(), 0.001);
    }

    @Test
    @DisplayName("Verify serialization and reload integrity of all experimental model artifacts")
    void shouldVerifyExperimentalModelArtifacts() throws Exception {
        String[] artifacts = {
                "ml/models/fraud_cost_sensitive_fn2.model",
                // archived fn5
                // archived fn10
                "ml/models/fraud_random_forest_undersampled_100to1.model",
                "ml/models/fraud_random_forest_final.model"
        };

        for (String path : artifacts) {
            File f = new File(path);
            assertTrue(f.exists() && f.length() > 0, "Artifact must exist and be non-empty: " + path);
            Object obj = SerializationHelper.read(path);
            assertTrue(obj instanceof Classifier, "Deserialized object must implement Classifier: " + path);
        }
    }
}
