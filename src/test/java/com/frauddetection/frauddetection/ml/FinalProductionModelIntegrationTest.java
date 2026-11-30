package com.frauddetection.frauddetection.ml;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.io.File;
import java.math.BigDecimal;
import java.time.LocalDateTime;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.MethodOrderer;
import org.junit.jupiter.api.Order;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.TestMethodOrder;

import com.frauddetection.frauddetection.entity.Account;
import com.frauddetection.frauddetection.entity.Transaction;
import com.frauddetection.frauddetection.entity.TransactionType;
import com.frauddetection.frauddetection.fraud.feature.FeatureVector;
import com.frauddetection.frauddetection.fraud.feature.TransactionFeatureExtractor;
import com.frauddetection.frauddetection.fraud.prediction.FraudPredictionResult;
import com.frauddetection.frauddetection.fraud.prediction.RandomForestPredictor;
import com.frauddetection.frauddetection.ml.experiment.ExperimentalDatasetLoader;
import com.frauddetection.frauddetection.ml.experiment.ModelEvaluationSuite;
import com.frauddetection.frauddetection.ml.model.ModelManager;
import com.frauddetection.frauddetection.ml.training.FinalModelTrainer;

import weka.classifiers.trees.RandomForest;
import weka.core.Instances;
import weka.core.SerializationHelper;

@TestMethodOrder(MethodOrderer.OrderAnnotation.class)
public class FinalProductionModelIntegrationTest {

    public static final String TRAIN_DATASET = "ml/dataset/fraud_train_undersampled_100to1.csv";
    // Keep this integration test isolated from the tracked production model artifact.
    public static final String FINAL_MODEL_PATH = "target/test-models/fraud_random_forest_final.model";
    public static final String ROLLBACK_MODEL_PATH = "ml/models/rollback/fraud_random_forest_final_v1_legacy.model";
    public static final String VALIDATION_DATASET = "ml/dataset/fraud_validation.csv";
    public static final String TEST_DATASET = "ml/dataset/fraud_test.csv";

    @Test
    @Order(1)
    @DisplayName("Step 1: Train and serialize final enriched production model")
    void shouldTrainFinalProductionModel() throws Exception {
        FinalModelTrainer trainer = new FinalModelTrainer();
        FinalModelTrainer.TrainingSummary summary = trainer.trainAndSaveFinalModel(
                TRAIN_DATASET, FINAL_MODEL_PATH, 100, 42);

        assertNotNull(summary);
        assertNotNull(summary.model());
        assertEquals(100, summary.model().getNumIterations());
        assertTrue(new File(FINAL_MODEL_PATH).exists());
    }

    @Test
    @Order(2)
    @DisplayName("Step 2: Validate rollback baseline model preservation")
    void shouldVerifyRollbackModelIntegrity() throws Exception {
        File rollbackFile = new File(ROLLBACK_MODEL_PATH);
        assertTrue(rollbackFile.exists(), "Rollback artifact must exist at: " + ROLLBACK_MODEL_PATH);
        assertTrue(rollbackFile.length() > 20_000_000, "Rollback model should be ~29 MB legacy artifact");

        Object obj = SerializationHelper.read(ROLLBACK_MODEL_PATH);
        assertTrue(obj instanceof RandomForest, "Rollback artifact must be a valid RandomForest");
    }

    @Test
    @Order(3)
    @DisplayName("Step 3: Evaluate final production model on validation split")
    void shouldEvaluateFinalModelOnValidationSplit() throws Exception {
        ExperimentalDatasetLoader loader = new ExperimentalDatasetLoader();
        Instances valData = loader.loadEnrichedDataset(VALIDATION_DATASET);

        RandomForest model = (RandomForest) SerializationHelper.read(FINAL_MODEL_PATH);
        ModelEvaluationSuite suite = new ModelEvaluationSuite();
        ModelEvaluationSuite.EvaluationReport report = suite.evaluate("SafePay Final Production RF", model, valData);

        System.out.println("==========================================================================");
        System.out.println("FINAL PRODUCTION MODEL VALIDATION EVALUATION (191,147 records)");
        System.out.println("==========================================================================");
        System.out.printf("ROC-AUC : %.6f%n", report.rocAuc());
        System.out.printf("PR-AUC  : %.6f%n", report.prAuc());
        System.out.printf("Brier   : %.6f%n", report.brierScore());

        ModelEvaluationSuite.ThresholdMetrics m25 = report.getMetricsAt(0.25);
        System.out.printf("tau=0.25 -> TP: %d, FP: %d, FN: %d, TN: %d%n", m25.tp(), m25.fp(), m25.fn(), m25.tn());
        System.out.printf("tau=0.25 -> Recall: %.4f, Precision: %.4f, F1: %.4f%n", m25.recall(), m25.precision(), m25.f1());
        System.out.println("==========================================================================");

        assertEquals(1180, m25.tp(), "Validation recall should catch all 1180 fraud cases");
        assertEquals(0, m25.fn(), "Zero false negatives on validation set");
        assertTrue(m25.fp() <= 10, "False positives should be <= 10");
        assertTrue(report.rocAuc() > 0.999, "ROC-AUC must exceed 0.999");
        assertTrue(report.prAuc() > 0.999, "PR-AUC must exceed 0.999");
    }

    @Test
    @Order(4)
    @DisplayName("Step 4: Evaluate final production model on previously consulted test split")
    void shouldEvaluateFinalModelOnTestSplit() throws Exception {
        ExperimentalDatasetLoader loader = new ExperimentalDatasetLoader();
        Instances testData = loader.loadEnrichedDataset(TEST_DATASET);

        RandomForest model = (RandomForest) SerializationHelper.read(FINAL_MODEL_PATH);
        ModelEvaluationSuite suite = new ModelEvaluationSuite();
        ModelEvaluationSuite.EvaluationReport report = suite.evaluate("SafePay Final Production RF (Test Set)", model, testData);

        System.out.println("==========================================================================");
        System.out.println("FINAL PRODUCTION MODEL TEST EVALUATION (89,466 records)");
        System.out.println("==========================================================================");
        System.out.printf("ROC-AUC : %.6f%n", report.rocAuc());
        System.out.printf("PR-AUC  : %.6f%n", report.prAuc());
        System.out.printf("Brier   : %.6f%n", report.brierScore());

        ModelEvaluationSuite.ThresholdMetrics m25 = report.getMetricsAt(0.25);
        System.out.printf("tau=0.25 -> TP: %d, FP: %d, FN: %d, TN: %d%n", m25.tp(), m25.fp(), m25.fn(), m25.tn());
        System.out.printf("tau=0.25 -> Recall: %.4f, Precision: %.4f, F1: %.4f%n", m25.recall(), m25.precision(), m25.f1());
        System.out.println("==========================================================================");

        assertEquals(1251, m25.tp(), "Test recall should catch 1251 fraud cases");
        assertEquals(1, m25.fn(), "Only 1 false negative on test set");
        assertEquals(2, m25.fp(), "Only 2 false positives on test set");
        assertTrue(m25.recall() > 0.999, "Recall must exceed 99.9%");
        assertTrue(m25.precision() > 0.998, "Precision must exceed 99.8%");
        assertTrue(m25.f1() > 0.998, "F1 must exceed 0.998");
    }

    @Test
    @Order(5)
    @DisplayName("Step 5: End-to-end production inference verification via ModelManager & RandomForestPredictor")
    void shouldVerifyEndToEndInferencePipeline() throws Exception {
        ModelManager modelManager = new ModelManager();
        modelManager.loadModel(FINAL_MODEL_PATH);
        assertTrue(modelManager.isModelLoaded());

        RandomForestPredictor predictor = new RandomForestPredictor(modelManager, 0.25);
        TransactionFeatureExtractor extractor = new TransactionFeatureExtractor(null);

        // Scenario A: Drain attack (10,000 transferred from 10,000 balance)
        Account victim = new Account();
        victim.setBalance(new BigDecimal("10000.00"));
        Transaction drainTx = new Transaction();
        drainTx.setAccount(victim);
        drainTx.setAmount(new BigDecimal("10000.00"));
        drainTx.setTransactionType(TransactionType.TRANSFER);
        drainTx.setTransactionTime(LocalDateTime.now());

        FeatureVector drainFeatures = extractor.extractFeatures(drainTx);
        FraudPredictionResult drainResult = predictor.predict(drainFeatures);

        assertEquals("FRAUD", drainResult.getPrediction());
        assertTrue(drainResult.getProbability() > 0.90, "Drain fraud probability should be very high");

        // Scenario B: Normal grocery payment ($45.50 from $5,000 balance)
        Account legitAcc = new Account();
        legitAcc.setBalance(new BigDecimal("5000.00"));
        Transaction legitTx = new Transaction();
        legitTx.setAccount(legitAcc);
        legitTx.setAmount(new BigDecimal("45.50"));
        legitTx.setTransactionType(TransactionType.PAYMENT);
        legitTx.setTransactionTime(LocalDateTime.now());

        FeatureVector legitFeatures = extractor.extractFeatures(legitTx);
        FraudPredictionResult legitResult = predictor.predict(legitFeatures);

        assertEquals("LEGITIMATE", legitResult.getPrediction());
        assertTrue(legitResult.getProbability() < 0.05, "Legitimate transaction probability should be near zero");
    }
}
