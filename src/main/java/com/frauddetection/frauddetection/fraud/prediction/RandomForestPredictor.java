package com.frauddetection.frauddetection.fraud.prediction;

import java.util.ArrayList;
import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import com.frauddetection.frauddetection.fraud.feature.FeatureVector;
import com.frauddetection.frauddetection.ml.model.ModelManager;

import weka.classifiers.trees.RandomForest;
import weka.core.Attribute;
import weka.core.DenseInstance;
import weka.core.Instance;
import weka.core.Instances;
import weka.core.Utils;

@Component
public class RandomForestPredictor implements FraudPredictor {

    public static final double DEFAULT_FRAUD_THRESHOLD = 0.25;

    private static final List<String> TRANSACTION_TYPE_VALUES = List.of(
            "PAYMENT",
            "TRANSFER",
            "CASH_OUT",
            "DEBIT",
            "CASH_IN"
    );

    private static final List<String> FRAUD_CLASS_VALUES = List.of("0", "1");

    private final ModelManager modelManager;
    private final double fraudThreshold;

    @Autowired
    public RandomForestPredictor(
            ModelManager modelManager,
            @Value("${safepay.ml.fraud-threshold:0.25}") double fraudThreshold) {
        this.modelManager = modelManager;
        this.fraudThreshold = (Double.isFinite(fraudThreshold) && fraudThreshold > 0.0 && fraudThreshold < 1.0)
                ? fraudThreshold
                : DEFAULT_FRAUD_THRESHOLD;
    }

    public RandomForestPredictor(ModelManager modelManager) {
        this(modelManager, DEFAULT_FRAUD_THRESHOLD);
    }

    public double getFraudThreshold() {
        return fraudThreshold;
    }

    @Override
    public String getModelName() {
        return "Random Forest";
    }

    @Override
    public FraudPredictionResult predict(FeatureVector features) {
        if (features == null) {
            throw new IllegalArgumentException("Feature vector is required");
        }
        if (!Double.isFinite(features.getAmount())
                || !Double.isFinite(features.getAccountBalance())) {
            throw new IllegalArgumentException(
                    "Amount and account balance must be finite numbers"
            );
        }

        ArrayList<Attribute> attributes = new ArrayList<>(7);
        attributes.add(new Attribute("amount"));
        attributes.add(new Attribute("accountBalance"));
        attributes.add(new Attribute(
                "transactionType",
                new ArrayList<>(TRANSACTION_TYPE_VALUES)
        ));
        attributes.add(new Attribute("drainRatio"));
        attributes.add(new Attribute("balanceDiff"));
        attributes.add(new Attribute(
                "isCompleteDrain",
                new ArrayList<>(FRAUD_CLASS_VALUES)
        ));
        attributes.add(new Attribute(
                "isFraud",
                new ArrayList<>(FRAUD_CLASS_VALUES)
        ));

        Instances inputHeader = new Instances("FraudPrediction", attributes, 1);
        inputHeader.setClassIndex(6);

        int transactionTypeIndex = inputHeader.attribute(2)
                .indexOfValue(features.getTransactionType());
        if (transactionTypeIndex < 0) {
            throw new IllegalArgumentException(
                    "Unsupported transactionType: " + features.getTransactionType()
            );
        }

        double amount = features.getAmount();
        double balance = features.getAccountBalance();

        // Safe fallback calculation if caller did not pre-compute enriched features
        double drainRatio = features.getDrainRatio();
        if (!Double.isFinite(drainRatio) || drainRatio <= 0.0) {
            double effectiveBalance = Math.max(0.0, balance);
            double effectiveAmount = Math.max(0.0, amount);
            drainRatio = effectiveBalance >= 0.0 ? effectiveAmount / (effectiveBalance + 1.0) : effectiveAmount;
        }

        double balanceDiff = features.getBalanceDiff();
        if (!Double.isFinite(balanceDiff)) {
            balanceDiff = balance - amount;
        }

        int isCompleteDrain = features.getIsCompleteDrain();
        if (isCompleteDrain != 0 && isCompleteDrain != 1) {
            isCompleteDrain = Math.abs(amount - balance) < 0.01 ? 1 : 0;
        }

        Instance input = new DenseInstance(1.0, new double[] {
                amount,
                balance,
                transactionTypeIndex,
                drainRatio,
                balanceDiff,
                isCompleteDrain,
                Utils.missingValue()
        });
        inputHeader.add(input);

        try {
            RandomForest model = modelManager.getModel();
            if (model == null) {
                throw new IllegalStateException("Fraud detection model is not loaded");
            }

            Instance modelInput = inputHeader.instance(0);
            double[] distribution = model.distributionForInstance(modelInput);
            int fraudClassIndex = inputHeader.classAttribute().indexOfValue("1");
            if (distribution.length <= fraudClassIndex) {
                throw new IllegalStateException(
                        "Model did not return a probability for the fraud class"
                );
            }

            double fraudProbability = distribution[fraudClassIndex];
            String prediction = fraudProbability >= fraudThreshold
                    ? "FRAUD"
                    : "LEGITIMATE";

            return new FraudPredictionResult(
                    prediction,
                    fraudProbability,
                    getModelName()
            );
        } catch (Exception exception) {
            throw new IllegalStateException(
                    "Random Forest prediction failed",
                    exception
            );
        }
    }
}
