package com.frauddetection.frauddetection.dto;

/**
 * Request to verify password reset OTP and set new password.
 */
public record VerifyPasswordResetOtpRequest(
    String email,
    String otp,
    String newPassword
) {
}
