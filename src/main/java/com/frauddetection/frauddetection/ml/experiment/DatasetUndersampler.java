package com.frauddetection.frauddetection.ml.experiment;

import java.io.BufferedReader;
import java.io.BufferedWriter;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStreamReader;
import java.io.OutputStreamWriter;
import java.nio.charset.StandardCharsets;
import java.util.BitSet;
import java.util.Objects;
import java.util.Random;

/**
 * Memory-conscious, reproducible random undersampler for imbalanced transaction datasets.
 *
 * Employs a two-pass streaming architecture:
 * Pass 1: Streams the dataset to validate headers/records and count class frequencies.
 * Floyd's random sampling algorithm selects exactly k distinct legitimate indices with seed 42
 * into a compact BitSet (consuming < 1 MB of RAM for >6M records).
 * Pass 2: Streams the dataset, writing all fraud records and only the randomly sampled
 * legitimate records, preserving natural chronological sequence.
 */
public class DatasetUndersampler {

    public static final String DEFAULT_INPUT_PATH = "ml/dataset/fraud_train.csv";
    public static final String DEFAULT_OUTPUT_PATH = "ml/dataset/fraud_train_undersampled_100to1.csv";
    public static final long DEFAULT_SEED = 42L;
    public static final int DEFAULT_RATIO = 100; // 100 legitimate transactions per 1 fraudulent transaction
    public static final int EXPECTED_COLUMNS = 4;
    public static final String EXPECTED_HEADER = "amount,accountBalance,transactionType,isFraud";

    public record UndersampleResult(
            String inputPath,
            String outputPath,
            long seed,
            int targetRatio,
            long totalInputRecords,
            long totalFraudRecords,
            long totalLegitRecords,
            long sampledLegitRecords,
            long totalSampledRecords,
            double actualRatio
    ) {}

    /**
     * Executes undersampling with default configuration:
     * - Input: ml/dataset/fraud_train.csv
     * - Output: ml/dataset/fraud_train_undersampled_100to1.csv
     * - Seed: 42
     * - Ratio: 100:1 (up to 578,100 legitimate for 5,781 fraudulent)
     */
    public UndersampleResult undersample() throws IOException {
        return undersample(DEFAULT_INPUT_PATH, DEFAULT_OUTPUT_PATH, DEFAULT_RATIO, DEFAULT_SEED);
    }

    /**
     * Executes undersampling with custom configuration.
     *
     * @param inputPath path to the source CSV
     * @param outputPath path to the target undersampled CSV
     * @param ratio legitimate-to-fraud target ratio (e.g. 100 for 100:1)
     * @param seed random seed for deterministic sampling
     * @return summary statistics of the sampling process
     * @throws IOException on I/O failure or corrupted data
     */
    public UndersampleResult undersample(
            String inputPath,
            String outputPath,
            int ratio,
            long seed) throws IOException {

        Objects.requireNonNull(inputPath, "Input path must not be null");
        Objects.requireNonNull(outputPath, "Output path must not be null");

        File inputFile = new File(inputPath);
        if (!inputFile.exists() || !inputFile.isFile()) {
            throw new IllegalArgumentException("Input dataset file does not exist: " + inputPath);
        }
        if (ratio <= 0) {
            throw new IllegalArgumentException("Undersampling ratio must be greater than 0: " + ratio);
        }

        // ====================================================================
        // PASS 1: Stream validation and class counting
        // ====================================================================
        long totalRecords = 0;
        long totalFraud = 0;
        long totalLegit = 0;

        try (BufferedReader reader = new BufferedReader(
                new InputStreamReader(new FileInputStream(inputFile), StandardCharsets.UTF_8), 65536)) {

            String headerLine = reader.readLine();
            if (headerLine == null) {
                throw new IOException("Input CSV file is empty: " + inputPath);
            }
            headerLine = stripBom(headerLine).trim();
            if (!EXPECTED_HEADER.equalsIgnoreCase(headerLine)) {
                throw new IllegalArgumentException("Invalid CSV header. Expected: '" + EXPECTED_HEADER + "', but found: '" + headerLine + "'");
            }

            String line;
            long lineNum = 1;
            while ((line = reader.readLine()) != null) {
                lineNum++;
                line = line.trim();
                if (line.isEmpty()) {
                    continue;
                }

                String[] parts = line.split(",", -1);
                if (parts.length != EXPECTED_COLUMNS) {
                    throw new IllegalStateException("Malformed CSV row at line " + lineNum + ": expected "
                            + EXPECTED_COLUMNS + " columns, found " + parts.length);
                }

                validateRecordFields(parts, lineNum);

                String label = parts[3].trim();
                if ("1".equals(label)) {
                    totalFraud++;
                } else if ("0".equals(label)) {
                    totalLegit++;
                } else {
                    throw new IllegalStateException("Unknown class label '" + label + "' at line " + lineNum + "; expected '0' or '1'");
                }
                totalRecords++;
            }
        }

        if (totalFraud == 0) {
            throw new IllegalStateException("No fraudulent records found in dataset: " + inputPath);
        }
        if (totalLegit == 0) {
            throw new IllegalStateException("No legitimate records found in dataset: " + inputPath);
        }

        long targetLegit = Math.min(totalLegit, (long) totalFraud * ratio);
        if (targetLegit > Integer.MAX_VALUE || totalLegit > Integer.MAX_VALUE) {
            throw new IllegalStateException("Dataset record count exceeds maximum supported BitSet index capacity");
        }

        // ====================================================================
        // Floyd's Algorithm for exact uniform random subset selection
        // Memory footprint: BitSet of 6M bits is ~742 KB!
        // ====================================================================
        Random rng = new Random(seed);
        BitSet selectedIndices = new BitSet((int) totalLegit);
        int n = (int) totalLegit;
        int k = (int) targetLegit;

        for (int i = n - k; i < n; i++) {
            int r = rng.nextInt(i + 1);
            if (!selectedIndices.get(r)) {
                selectedIndices.set(r);
            } else {
                selectedIndices.set(i);
            }
        }

        if (selectedIndices.cardinality() != k) {
            throw new IllegalStateException("Floyd sampling cardinality error: expected " + k + " indices, got " + selectedIndices.cardinality());
        }

        // ====================================================================
        // PASS 2: Stream filtered records to output file
        // ====================================================================
        File outputFile = new File(outputPath);
        if (outputFile.getParentFile() != null) {
            outputFile.getParentFile().mkdirs();
        }

        long writtenFraud = 0;
        long writtenLegit = 0;

        try (BufferedReader reader = new BufferedReader(
                new InputStreamReader(new FileInputStream(inputFile), StandardCharsets.UTF_8), 65536);
             BufferedWriter writer = new BufferedWriter(
                new OutputStreamWriter(new FileOutputStream(outputFile), StandardCharsets.UTF_8), 65536)) {

            String headerLine = reader.readLine();
            headerLine = stripBom(headerLine).trim();
            writer.write(headerLine);
            writer.newLine();

            String line;
            int currentLegitIndex = 0;
            while ((line = reader.readLine()) != null) {
                line = line.trim();
                if (line.isEmpty()) {
                    continue;
                }

                String[] parts = line.split(",", -1);
                String label = parts[3].trim();

                if ("1".equals(label)) {
                    // Always retain all fraudulent instances
                    writer.write(line);
                    writer.newLine();
                    writtenFraud++;
                } else {
                    // Check if legitimate instance index was selected
                    if (selectedIndices.get(currentLegitIndex)) {
                        writer.write(line);
                        writer.newLine();
                        writtenLegit++;
                    }
                    currentLegitIndex++;
                }
            }
            writer.flush();
        }

        if (writtenFraud != totalFraud) {
            throw new IllegalStateException("Written fraud count mismatch: expected " + totalFraud + ", wrote " + writtenFraud);
        }
        if (writtenLegit != targetLegit) {
            throw new IllegalStateException("Written legitimate count mismatch: expected " + targetLegit + ", wrote " + writtenLegit);
        }

        double actualRatio = (double) writtenLegit / (double) writtenFraud;

        return new UndersampleResult(
                inputPath,
                outputPath,
                seed,
                ratio,
                totalRecords,
                totalFraud,
                totalLegit,
                writtenLegit,
                writtenFraud + writtenLegit,
                actualRatio
        );
    }

    private void validateRecordFields(String[] parts, long lineNum) {
        try {
            double amount = Double.parseDouble(parts[0].trim());
            if (!Double.isFinite(amount) || amount < 0) {
                throw new IllegalStateException("Invalid amount value at line " + lineNum + ": " + parts[0]);
            }
        } catch (NumberFormatException e) {
            throw new IllegalStateException("Non-numeric amount at line " + lineNum + ": " + parts[0], e);
        }

        try {
            double balance = Double.parseDouble(parts[1].trim());
            if (!Double.isFinite(balance) || balance < 0) {
                throw new IllegalStateException("Invalid accountBalance value at line " + lineNum + ": " + parts[1]);
            }
        } catch (NumberFormatException e) {
            throw new IllegalStateException("Non-numeric accountBalance at line " + lineNum + ": " + parts[1], e);
        }

        String type = parts[2].trim();
        if (type.isEmpty()) {
            throw new IllegalStateException("Empty transactionType at line " + lineNum);
        }
    }

    private String stripBom(String s) {
        if (s != null && s.startsWith("\uFEFF")) {
            return s.substring(1);
        }
        return s;
    }
}
