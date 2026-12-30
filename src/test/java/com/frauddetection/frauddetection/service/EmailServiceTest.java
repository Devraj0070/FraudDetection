package com.frauddetection.frauddetection.service;

import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.util.Optional;

import org.junit.jupiter.api.Test;

import jakarta.mail.MessagingException;

class EmailServiceTest {

    @Test
    void missingSmtpConfigurationReturnsActionableDiagnostic() {
        EmailService emailService = new EmailService(
                Optional.empty(), "", "", "", "", "SafePay Secure Banking");

        MessagingException exception = assertThrows(
                MessagingException.class,
                () -> emailService.sendLoginOtp("person@example.com", "not-a-real-code"));

        assertTrue(exception.getMessage().contains("MAIL_HOST"));
        assertTrue(exception.getMessage().contains("MAIL_USERNAME"));
        assertTrue(exception.getMessage().contains("MAIL_PASSWORD"));
    }
}
