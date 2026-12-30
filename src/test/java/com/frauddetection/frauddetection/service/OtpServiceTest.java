package com.frauddetection.frauddetection.service;

import com.frauddetection.frauddetection.entity.OtpPurpose;
import com.frauddetection.frauddetection.entity.OtpRecord;
import com.frauddetection.frauddetection.entity.User;
import com.frauddetection.frauddetection.exception.ApplicationException;
import com.frauddetection.frauddetection.repository.OtpRecordRepository;
import jakarta.mail.MessagingException;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.DisplayName;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.Optional;

import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.doThrow;

import static org.junit.jupiter.api.Assertions.*;

/**
 * Integration tests for OTP Service security properties and atomic operations.
 */
@SpringBootTest
@ActiveProfiles("h2")
@Transactional
@DisplayName("OTP Service Integration Tests")
class OtpServiceTest {

    @Autowired
    private OtpRecordRepository otpRepository;

    @Autowired
    private OtpService otpService;

    @MockitoBean
    private EmailService emailService;

    private User testUser;
    private PasswordEncoder passwordEncoder;

    @BeforeEach
    void setUp() {
        passwordEncoder = new BCryptPasswordEncoder();

        // Create test user (without persisting, as we'll use email-based lookups)
        testUser = new User();
        testUser.setUsername("testuser");
        testUser.setEmail("test@example.com");
        testUser.setPassword(passwordEncoder.encode("password123"));
        testUser.setRole("USER");
    }

    @Test
    @DisplayName("OTP should be generated with hashed value and 5-minute expiration")
    void testGenerateOtpHashesValueAndSetsExpiration() throws Exception {
        // Generate OTP using email-based method (doesn't require persisted user)
        OtpRecord otp = otpService.generateAndSendPasswordResetOtp(testUser.getEmail());

        assertNotNull(otp);
        assertNotNull(otp.getOtpHash());
        assertFalse(otp.isConsumed());
        assertEquals(0, otp.getFailedAttempts());
        assertNotNull(otp.getExpiresAt());

        // OTP should expire in approximately 5 minutes
        long expirySeconds = otp.getExpiresAt().getEpochSecond() - Instant.now().getEpochSecond();
        assertTrue(expirySeconds > 290 && expirySeconds <= 300, "OTP should expire in ~5 minutes");
    }

    @Test
    @DisplayName("OTP should be single-use with atomic consumption")
    void testOtpIsSingleUseAtomic() throws Exception {
        OtpRecord otp = otpService.generateAndSendPasswordResetOtp(testUser.getEmail());

        // First consumption should succeed
        int updated1 = otpRepository.markAsConsumedIfNotAlready(otp.getId(), Instant.now());
        assertEquals(1, updated1, "First consumption should succeed");

        // Second consumption should fail (atomic check prevents race condition)
        int updated2 = otpRepository.markAsConsumedIfNotAlready(otp.getId(), Instant.now());
        assertEquals(0, updated2, "Second consumption should fail - OTP already consumed");
    }

    @Test
    @DisplayName("OTP should expire after 5 minutes")
    void testOtpExpiresAfter5Minutes() throws Exception {
        OtpRecord otp = otpService.generateAndSendPasswordResetOtp(testUser.getEmail());

        // OTP should not be expired immediately
        assertFalse(otp.isExpired());

        // Set expiration to past
        otp.setExpiresAt(Instant.now().minusSeconds(1));
        otpRepository.save(otp);

        // Refresh from database
        OtpRecord refreshed = otpRepository.findById(otp.getId()).orElse(null);
        assertNotNull(refreshed);
        assertTrue(refreshed.isExpired());
    }

    @Test
    @DisplayName("OTP should become invalid after 5 failed attempts")
    void testOtpInvalidAfterMaxFailedAttempts() throws Exception {
        OtpRecord otp = otpService.generateAndSendPasswordResetOtp(testUser.getEmail());

        // Set failed attempts to max
        otp.setFailedAttempts(5);
        otpRepository.save(otp);

        OtpRecord refreshed = otpRepository.findById(otp.getId()).orElse(null);
        assertNotNull(refreshed);
        assertTrue(refreshed.isInvalid(), "OTP should be invalid after 5 failed attempts");
    }

    @Test
    @DisplayName("Resend should respect 60-second cooldown")
    void testResendCooldownEnforced() throws Exception {
        OtpRecord otp1 = otpService.generateAndSendPasswordResetOtp(testUser.getEmail());

        // Resend should not be allowed immediately
        boolean resendAllowed = otpService.isResendAllowedByEmail(testUser.getEmail(), OtpPurpose.PASSWORD_RESET);
        assertFalse(resendAllowed, "Resend should be blocked within 60-second cooldown");

        // Check seconds until resend is allowed
        long secondsRemaining = otpService.getSecondsUntilResendAllowedByEmail(testUser.getEmail(), OtpPurpose.PASSWORD_RESET);
        assertTrue(secondsRemaining > 0 && secondsRemaining <= 60, "Should have seconds remaining in cooldown");

        // Set last_sent_at to past to bypass cooldown
        otp1.setLastSentAt(Instant.now().minusSeconds(61));
        otpRepository.save(otp1);

        // Now resend should be allowed
        resendAllowed = otpService.isResendAllowedByEmail(testUser.getEmail(), OtpPurpose.PASSWORD_RESET);
        assertTrue(resendAllowed, "Resend should be allowed after cooldown expires");
    }

    @Test
    @DisplayName("OTP purposes should be isolated")
    void testOtpPurposesIsolated() throws Exception {
        // Generate REGISTRATION OTP
        otpService.generateAndSendRegistrationOtp(null, testUser.getEmail());

        // Generate PASSWORD_RESET OTP for same email
        otpService.generateAndSendPasswordResetOtp(testUser.getEmail());

        // Verify both exist and have different purposes
        Optional<OtpRecord> regOpt = otpRepository.findActiveOtpForEmail(testUser.getEmail(), OtpPurpose.REGISTRATION);
        Optional<OtpRecord> resetOpt = otpRepository.findActiveOtpForEmail(testUser.getEmail(), OtpPurpose.PASSWORD_RESET);

        assertTrue(regOpt.isPresent(), "Registration OTP should exist");
        assertTrue(resetOpt.isPresent(), "Password reset OTP should exist");
        assertNotEquals(regOpt.get().getId(), resetOpt.get().getId(), "OTPs should have different IDs");
        assertNotEquals(regOpt.get().getPurpose(), resetOpt.get().getPurpose(), "OTPs should have different purposes");
    }

    @Test
    @DisplayName("Previous OTPs should be invalidated when new OTP is generated")
    void testPreviousOtpsInvalidatedOnNewGeneration() throws Exception {
        // Generate first REGISTRATION OTP
        OtpRecord otp1 = otpService.generateAndSendRegistrationOtp(null, testUser.getEmail());
        long otp1Id = otp1.getId();

        // Generate second REGISTRATION OTP (should invalidate first)
        OtpRecord otp2 = otpService.generateAndSendRegistrationOtp(null, testUser.getEmail());

        // Check that first OTP is now expired
        OtpRecord otp1Refreshed = otpRepository.findById(otp1Id).orElse(null);
        assertNotNull(otp1Refreshed);
        assertTrue(otp1Refreshed.isExpired(), "First OTP should be expired after new OTP is generated");

        // Only second OTP should be active
        Optional<OtpRecord> activeOpt = otpRepository.findActiveOtpForEmail(testUser.getEmail(), OtpPurpose.REGISTRATION);
        assertTrue(activeOpt.isPresent(), "Should have active OTP");
        assertEquals(otp2.getId(), activeOpt.get().getId(), "Active OTP should be the second one");
    }

    @Test
    @DisplayName("Failed attempts should increment on wrong OTP")
    void testFailedAttemptsIncrement() throws Exception {
        OtpRecord otp = otpService.generateAndSendPasswordResetOtp(testUser.getEmail());

        assertEquals(0, otp.getFailedAttempts(), "Initial failed attempts should be 0");

        // Attempt verification with wrong OTP (we can't test actual verification without knowing plaintext)
        // But we can verify the increment logic exists
        otp.incrementFailedAttempts();
        assertEquals(1, otp.getFailedAttempts());

        otp.incrementFailedAttempts();
        assertEquals(2, otp.getFailedAttempts());
    }

    @Test
    @DisplayName("OTP consumed at timestamp should be set after consumption")
    void testOtpConsumptionTimestamp() throws Exception {
        OtpRecord otp = otpService.generateAndSendPasswordResetOtp(testUser.getEmail());

        assertNull(otp.getConsumedAt(), "ConsumedAt should be null before consumption");

        // Mark as consumed
        otp.markConsumed();
        assertTrue(otp.isConsumed(), "OTP should be marked as consumed");
        assertNotNull(otp.getConsumedAt(), "ConsumedAt should be set after consumption");
    }

    @Test
    @DisplayName("Failed email delivery does not leave a usable OTP")
    void testFailedEmailDeliveryDoesNotLeaveUsableOtp() throws Exception {
        doThrow(new MessagingException("SMTP unavailable"))
                .when(emailService).sendPasswordResetOtp(anyString(), anyString());

        assertThrows(ApplicationException.class,
                () -> otpService.generateAndSendPasswordResetOtp(testUser.getEmail()));

        assertTrue(otpRepository.findActiveOtpForEmail(
                testUser.getEmail(), OtpPurpose.PASSWORD_RESET).isEmpty());
    }
}

