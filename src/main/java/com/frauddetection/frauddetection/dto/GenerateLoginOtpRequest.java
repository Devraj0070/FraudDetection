package com.frauddetection.frauddetection.dto;

/**
 * Request to generate and send login OTP.
 */
public record GenerateLoginOtpRequest(
    String username,
    String password
) {
}
