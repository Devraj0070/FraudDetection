package com.frauddetection.frauddetection.ml.experiment;

import java.io.BufferedReader;
import java.io.File;
import java.io.FileInputStream;
import java.io.IOException;
import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;
import java.util.Objects;

import weka.core.Attribute;
import weka.core.DenseInstance;
import weka.core.Instances;

/**
 * High-performance, streaming dataset loader with guaranteed schema consistency.
 *
 * Eliminates Weka Filter memory duplication (which previously doubled memory for 6M rows)
 * and guarantees that the nominal class attribute `isFraud` always has value(0)="0" (Legitimate)
 * and value(1)="1" (Fraud), preventing latent class-inversion bugs during evaluation.
 */
public class ExperimentalDatasetLoader {

    public static final List<String> TRANSACTION_TYPES = List.of(
            "PAYMENT",
            "TRANSFER",
            "CASH_OUT",
            "DEBIT",
            "CASH_IN"
    );

    public static final List<String> FRAUD_CLASSES = List.of("0", "1");

    /**
     * Builds the canonical 4-feature production schema header.
     */
    public static Instances createStandardHeader(String datasetName, int capacity) {
        ArrayList<Attribute> attributes = new ArrayList<>(4);
        attributes.add(new Attribute("amount"));
        attributes.add(new Attribute("accountBalance"));
        attributes.add(new Attribute("transactionType", new ArrayList<>(TRANSACTION_TYPES)));
        attributes.add(new Attribute("isFraud", new ArrayList<>(FRAUD_CLASSES)));

        Instances header = new Instances(datasetName != null ? datasetName : "FraudDataset", attributes, capacity);
        header.setClassIndex(3);
        return header;
    }

    /**
     * Builds the enriched 6-feature experimental schema header.
     */
    public static Instances createEnrichedHeader(String datasetName, int capacity) {
        ArrayList<Attribute> attributes = new ArrayList<>(7);
        attributes.add(new Attribute("amount"));
        attributes.add(new Attribute("accountBalance"));
        attributes.add(new Attribute("transactionType", new ArrayList<>(TRANSACTION_TYPES)));
        attributes.add(new Attribute("drainRatio"));
        attributes.add(new Attribute("balanceDiff"));
        attributes.add(new Attribute("isCompleteDrain", new ArrayList<>(FRAUD_CLASSES)));
        attributes.add(new Attribute("isFraud", new ArrayList<>(FRAUD_CLASSES)));

        Instances header = new Instances(datasetName != null ? datasetName : "EnrichedFraudDataset", attributes, capacity);
        header.setClassIndex(6);
        return header;
    }

    /**
     * Loads the standard 4-feature dataset with zero duplicate memory allocation.
     *
     * @param filePath path to the CSV file
     * @return loaded Instances with canonical class index and nominal order
     * @throws IOException on I/O failure
     */
    public Instances loadStandardDataset(String filePath) throws IOException {
        Objects.requireNonNull(filePath, "File path cannot be null");
        File file = new File(filePath);
        if (!file.exists() || !file.isFile()) {
            throw new IllegalArgumentException("Dataset file does not exist: " + filePath);
        }

        // Estimate initial capacity from file size (approx 28 bytes/line)
        int estimatedCapacity = Math.max(1000, (int) Math.min(file.length() / 25, 7_000_000));
        Instances dataset = createStandardHeader(file.getName(), estimatedCapacity);

        Attribute typeAttr = dataset.attribute(2);
        Attribute classAttr = dataset.attribute(3);

        try (BufferedReader reader = new BufferedReader(
                new InputStreamReader(new FileInputStream(file), StandardCharsets.UTF_8), 65536)) {

            String headerLine = reader.readLine();
            if (headerLine == null) {
                throw new IOException("Dataset file is empty: " + filePath);
            }

            String line;
            while ((line = reader.readLine()) != null) {
                if (line.isEmpty()) continue;

                int c1 = line.indexOf(',');
                int c2 = line.indexOf(',', c1 + 1);
                int c3 = line.indexOf(',', c2 + 1);

                if (c1 < 0 || c2 < 0 || c3 < 0) continue;

                double amount = Double.parseDouble(line.substring(0, c1));
                double accountBalance = Double.parseDouble(line.substring(c1 + 1, c2));
                String typeStr = line.substring(c2 + 1, c3).trim();
                String fraudStr = line.substring(c3 + 1).trim();

                int typeIdx = typeAttr.indexOfValue(typeStr);
                if (typeIdx < 0) {
                    throw new IllegalArgumentException("Unsupported transaction type: " + typeStr);
                }

                int classIdx = classAttr.indexOfValue(fraudStr);
                if (classIdx < 0) {
                    throw new IllegalArgumentException("Unsupported class value: " + fraudStr);
                }

                DenseInstance inst = new DenseInstance(4);
                inst.setDataset(dataset);
                inst.setValue(0, amount);
                inst.setValue(1, accountBalance);
                inst.setValue(2, typeIdx);
                inst.setValue(3, classIdx);

                dataset.add(inst);
            }
        }

        dataset.compactify();
        return dataset;
    }

    /**
     * Loads the enriched dataset, computing non-leaking pre-transaction features:
     * - drainRatio: amount / (accountBalance + 1.0)
     * - balanceDiff: accountBalance - amount
     * - isCompleteDrain: 1 if |amount - accountBalance| < 0.01, 0 otherwise
     */
    public Instances loadEnrichedDataset(String filePath) throws IOException {
        Objects.requireNonNull(filePath, "File path cannot be null");
        File file = new File(filePath);
        if (!file.exists() || !file.isFile()) {
            throw new IllegalArgumentException("Dataset file does not exist: " + filePath);
        }

        int estimatedCapacity = Math.max(1000, (int) Math.min(file.length() / 25, 7_000_000));
        Instances dataset = createEnrichedHeader(file.getName(), estimatedCapacity);

        Attribute typeAttr = dataset.attribute(2);
        Attribute isCompleteDrainAttr = dataset.attribute(5);
        Attribute classAttr = dataset.attribute(6);

        try (BufferedReader reader = new BufferedReader(
                new InputStreamReader(new FileInputStream(file), StandardCharsets.UTF_8), 65536)) {

            String headerLine = reader.readLine();
            if (headerLine == null) {
                throw new IOException("Dataset file is empty: " + filePath);
            }

            String line;
            while ((line = reader.readLine()) != null) {
                if (line.isEmpty()) continue;

                int c1 = line.indexOf(',');
                int c2 = line.indexOf(',', c1 + 1);
                int c3 = line.indexOf(',', c2 + 1);

                if (c1 < 0 || c2 < 0 || c3 < 0) continue;

                double amount = Double.parseDouble(line.substring(0, c1));
                double accountBalance = Double.parseDouble(line.substring(c1 + 1, c2));
                String typeStr = line.substring(c2 + 1, c3).trim();
                String fraudStr = line.substring(c3 + 1).trim();

                int typeIdx = typeAttr.indexOfValue(typeStr);
                if (typeIdx < 0) continue;

                int classIdx = classAttr.indexOfValue(fraudStr);
                if (classIdx < 0) continue;

                // Feature Engineering (strictly pre-transaction, zero target leakage)
                double drainRatio = amount / (accountBalance + 1.0);
                double balanceDiff = accountBalance - amount;
                int completeDrainIdx = Math.abs(amount - accountBalance) < 0.01 ? 1 : 0;

                DenseInstance inst = new DenseInstance(7);
                inst.setDataset(dataset);
                inst.setValue(0, amount);
                inst.setValue(1, accountBalance);
                inst.setValue(2, typeIdx);
                inst.setValue(3, drainRatio);
                inst.setValue(4, balanceDiff);
                inst.setValue(5, completeDrainIdx);
                inst.setValue(6, classIdx);

                dataset.add(inst);
            }
        }

        dataset.compactify();
        return dataset;
    }
}
