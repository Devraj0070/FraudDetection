package com.frauddetection.frauddetection.dto;

/**
 * Request to generate and send OTP for registration.
 */
public record GenerateRegistrationOtpRequest(
    String username,
    String email,
    String password
) {
}
