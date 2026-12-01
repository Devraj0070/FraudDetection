package com.frauddetection.frauddetection.entity;

/**
 * Enumeration of OTP purposes to ensure single-use OTPs for specific workflows.
 * An OTP generated for one purpose cannot be used for another.
 */
public enum OtpPurpose {
    REGISTRATION,
    LOGIN,
    PASSWORD_RESET
}
