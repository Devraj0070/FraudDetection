package com.frauddetection.frauddetection.dto;

/**
 * Request to verify OTP during registration.
 */
public record VerifyRegistrationOtpRequest(
    String username,
    String email,
    String password,
    String otp
) {
}
