package com.frauddetection.frauddetection.dto;

/**
 * Response for OTP operations.
 * Never includes OTP values in responses.
 */
public record OtpResponse(
    boolean success,
    String message,
    long secondsUntilResendAllowed
) {
}
