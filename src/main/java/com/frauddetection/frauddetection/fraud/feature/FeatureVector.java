package com.frauddetection.frauddetection.fraud.feature;

public class FeatureVector {

    private double amount;
    private double accountBalance;
    private String transactionType;
    private int transactionHour;
    private int transactionDayOfWeek;
    private int recentTransactionCount;
    private double averageTransactionAmount;
    private double amountDifferenceFromAverage;

    // Pre-transaction enriched features (zero target leakage)
    private double drainRatio;
    private double balanceDiff;
    private int isCompleteDrain;

    public FeatureVector() {
    }

    public double getAmount() {
        return amount;
    }

    public void setAmount(double amount) {
        this.amount = amount;
    }

    public double getAccountBalance() {
        return accountBalance;
    }

    public void setAccountBalance(double accountBalance) {
        this.accountBalance = accountBalance;
    }

    public String getTransactionType() {
        return transactionType;
    }

    public void setTransactionType(String transactionType) {
        this.transactionType = transactionType;
    }

    public int getTransactionHour() {
        return transactionHour;
    }

    public void setTransactionHour(int transactionHour) {
        this.transactionHour = transactionHour;
    }

    public int getTransactionDayOfWeek() {
        return transactionDayOfWeek;
    }

    public void setTransactionDayOfWeek(int transactionDayOfWeek) {
        this.transactionDayOfWeek = transactionDayOfWeek;
    }

    public int getRecentTransactionCount() {
        return recentTransactionCount;
    }

    public void setRecentTransactionCount(int recentTransactionCount) {
        this.recentTransactionCount = recentTransactionCount;
    }

    public double getAverageTransactionAmount() {
        return averageTransactionAmount;
    }

    public void setAverageTransactionAmount(double averageTransactionAmount) {
        this.averageTransactionAmount = averageTransactionAmount;
    }

    public double getAmountDifferenceFromAverage() {
        return amountDifferenceFromAverage;
    }

    public void setAmountDifferenceFromAverage(double amountDifferenceFromAverage) {
        this.amountDifferenceFromAverage = amountDifferenceFromAverage;
    }

    public double getDrainRatio() {
        return drainRatio;
    }

    public void setDrainRatio(double drainRatio) {
        this.drainRatio = drainRatio;
    }

    public double getBalanceDiff() {
        return balanceDiff;
    }

    public void setBalanceDiff(double balanceDiff) {
        this.balanceDiff = balanceDiff;
    }

    public int getIsCompleteDrain() {
        return isCompleteDrain;
    }

    public void setIsCompleteDrain(int isCompleteDrain) {
        this.isCompleteDrain = isCompleteDrain;
    }
}
