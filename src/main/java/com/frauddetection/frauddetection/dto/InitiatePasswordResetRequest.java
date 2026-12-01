package com.frauddetection.frauddetection.dto;

/**
 * Request to initiate password reset.
 */
public record InitiatePasswordResetRequest(
    String email
) {
}
