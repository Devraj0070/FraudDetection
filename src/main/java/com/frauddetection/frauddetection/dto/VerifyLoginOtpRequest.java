package com.frauddetection.frauddetection.dto;

/**
 * Request to verify login OTP.
 */
public record VerifyLoginOtpRequest(
    String username,
    String otp
) {
}
