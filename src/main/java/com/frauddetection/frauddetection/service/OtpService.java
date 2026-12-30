package com.frauddetection.frauddetection.service;

import com.frauddetection.frauddetection.entity.OtpPurpose;
import com.frauddetection.frauddetection.entity.OtpRecord;
import com.frauddetection.frauddetection.entity.User;
import com.frauddetection.frauddetection.exception.ApplicationException;
import com.frauddetection.frauddetection.repository.OtpRecordRepository;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.security.SecureRandom;
import java.time.Instant;
import java.util.Optional;

/**
 * OTP Service for secure OTP generation, verification, and management.
 *
 * Security properties:
 * - Generates cryptographically secure 6-digit OTPs
 * - Stores only hashed OTPs (never plaintext)
 * - Enforces 5-minute expiration
 * - Limits 5 incorrect verification attempts
 * - Enforces 60-second resend cooldown
 * - Ensures single-use OTPs (atomic consumption)
 * - Separates OTPs by purpose (REGISTRATION, LOGIN, PASSWORD_RESET)
 * - Never exposes OTP values in logs or error responses
 * - Atomically validates and consumes OTPs to prevent race conditions
 */
@Service
public class OtpService {

    private static final Logger logger = LoggerFactory.getLogger(OtpService.class);

    private static final int OTP_EXPIRY_MINUTES = 5;
    private static final int RESEND_COOLDOWN_SECONDS = 60;

    private final OtpRecordRepository otpRepository;
    private final PasswordEncoder passwordEncoder;
    private final EmailService emailService;
    private final SecureRandom secureRandom;

    public OtpService(OtpRecordRepository otpRepository,
                     PasswordEncoder passwordEncoder,
                     EmailService emailService) {
        this.otpRepository = otpRepository;
        this.passwordEncoder = passwordEncoder;
        this.emailService = emailService;
        this.secureRandom = new SecureRandom();
    }

    /**
     * Generate and send OTP for user registration.
     * Invalidates any previous OTPs for this user+purpose.
     *
     * @param user User entity
     * @param email Email address to send OTP to
     * @return OTP record (OTP value not included)
     */
    @Transactional
    public OtpRecord generateAndSendRegistrationOtp(User user, String email) throws Exception {
        return generateAndSendOtp(user, email, OtpPurpose.REGISTRATION);
    }

    /**
     * Generate and send OTP for user login.
     * Invalidates any previous OTPs for this user+purpose.
     *
     * @param user User entity
     * @param email Email address to send OTP to
     * @return OTP record (OTP value not included)
     */
    @Transactional
    public OtpRecord generateAndSendLoginOtp(User user, String email) throws Exception {
        return generateAndSendOtp(user, email, OtpPurpose.LOGIN);
    }

    /**
     * Generate and send OTP for password reset.
     * Looks up user by email, then generates OTP.
     *
     * @param email Email address to send OTP to
     * @return OTP record (OTP value not included)
     */
    @Transactional
    public OtpRecord generateAndSendPasswordResetOtp(String email) throws Exception {
        return generateAndSendOtp(null, email, OtpPurpose.PASSWORD_RESET);
    }

    /**
     * Generate and send OTP for any purpose.
     * Core method handling secure generation and email delivery.
     *
     * - Generates cryptographically secure 6-digit OTP
     * - Hashes OTP using password encoder
     * - Invalidates previous OTPs
     * - Sends email with OTP display value
     * - Returns OTP record without exposing hash
     */
    @Transactional
    private OtpRecord generateAndSendOtp(User user, String email, OtpPurpose purpose) throws Exception {
        if (email == null || email.isBlank()) {
            throw new ApplicationException("Email address is required for OTP delivery.");
        }

        email = email.trim().toLowerCase();

        // Invalidate previous OTPs for this user/email+purpose combination
        // Set expiresAt to the past so they are immediately considered expired
        Instant expiredTime = Instant.now().minusSeconds(1);
        if (user != null) {
            otpRepository.expireAllPreviousOtpsForUser(user, purpose, expiredTime);
        } else {
            otpRepository.expireAllPreviousOtpsForEmail(email, purpose, expiredTime);
        }

        // Generate 6-digit OTP
        String otpValue = generateSecureOtp();
        String otpHash = passwordEncoder.encode(otpValue);

        // Create and persist OTP record
        Instant expiresAt = Instant.now().plusSeconds(OTP_EXPIRY_MINUTES * 60);
        OtpRecord otpRecord = new OtpRecord(user, email, purpose, otpHash, expiresAt);
        OtpRecord saved = otpRepository.save(otpRecord);

        // Send email with OTP (using display value, not hash)
        try {
            switch (purpose) {
                case REGISTRATION:
                    emailService.sendRegistrationOtp(email, otpValue);
                    break;
                case LOGIN:
                    emailService.sendLoginOtp(email, otpValue);
                    break;
                case PASSWORD_RESET:
                    emailService.sendPasswordResetOtp(email, otpValue);
                    break;
            }
            logger.info("OTP generated and sent for purpose: {} to email: {}", purpose, email);
        } catch (Exception ex) {
            logger.error("Failed to send OTP email for purpose {} to {}", purpose, email);
            // Delete the OTP record if email fails
            otpRepository.delete(saved);
            throw new ApplicationException("Failed to send verification code. Please try again.");
        }

        return saved;
    }

    /**
     * Verify OTP with atomic consumption.
     *
     * - Finds active OTP for user+purpose
     * - Checks expiration
     * - Verifies OTP value using password encoder
     * - Increments failed attempts on failure
     * - Atomically marks OTP as consumed on success
     * - Prevents race condition where OTP is used twice
     *
     * @param user User entity
     * @param otpValue OTP value from user
     * @param purpose OTP purpose (REGISTRATION, LOGIN, PASSWORD_RESET)
     * @return true if OTP is valid and consumed; false otherwise
     */
    @Transactional
    public boolean verifyAndConsumeOtp(User user, String otpValue, OtpPurpose purpose) {
        if (otpValue == null || otpValue.isBlank() || user == null) {
            logger.warn("Invalid OTP verification attempt: missing user or OTP value");
            return false;
        }

        otpValue = otpValue.trim();

        // Find active OTP for user+purpose (most recent unconsumed, non-expired)
        Optional<OtpRecord> otpOpt = otpRepository.findActiveOtpForUser(user, purpose);

        if (otpOpt.isEmpty()) {
            logger.warn("No active OTP found for user: {} purpose: {}", user.getId(), purpose);
            return false;
        }

        OtpRecord otp = otpOpt.get();

        // Check if OTP is already invalid (expired, consumed, or max attempts reached)
        if (otp.isInvalid()) {
            logger.warn("OTP invalid for user: {} purpose: {} (expired={}, consumed={}, failedAttempts={})",
                    user.getId(), purpose, otp.isExpired(), otp.isConsumed(), otp.getFailedAttempts());
            return false;
        }

        // Verify OTP value using password encoder
        boolean matches = passwordEncoder.matches(otpValue, otp.getOtpHash());

        if (!matches) {
            // Atomically increment failed attempts in database to prevent lost updates under race conditions
            otpRepository.incrementFailedAttempts(otp.getId());
            logger.warn("OTP verification failed for user: {} purpose: {} (attempt incremented)",
                    user.getId(), purpose);
            return false;
        }

        // OTP is valid. Atomically mark as consumed to prevent concurrent reuse.
        // The database query ensures we only consume if not already consumed.
        int updated = otpRepository.markAsConsumedIfNotAlready(otp.getId(), Instant.now());

        if (updated == 0) {
            // Another thread already consumed this OTP
            logger.warn("OTP already consumed by another request for user: {} purpose: {}", user.getId(), purpose);
            return false;
        }

        logger.info("OTP successfully verified and consumed for user: {} purpose: {}", user.getId(), purpose);
        return true;
    }

    /**
     * Verify OTP for email-based flows (password reset before user is known).
     * Uses email+purpose lookup instead of user+purpose.
     */
    @Transactional
    public boolean verifyAndConsumeOtpByEmail(String email, String otpValue, OtpPurpose purpose) {
        if (otpValue == null || otpValue.isBlank() || email == null) {
            logger.warn("Invalid OTP verification attempt: missing email or OTP value");
            return false;
        }

        email = email.trim().toLowerCase();
        otpValue = otpValue.trim();

        // Find active OTP for email+purpose
        Optional<OtpRecord> otpOpt = otpRepository.findActiveOtpForEmail(email, purpose);

        if (otpOpt.isEmpty()) {
            logger.warn("No active OTP found for email: {} purpose: {}", email, purpose);
            return false;
        }

        OtpRecord otp = otpOpt.get();

        // Check if OTP is already invalid
        if (otp.isInvalid()) {
            logger.warn("OTP invalid for email: {} purpose: {} (expired={}, consumed={}, failedAttempts={})",
                    email, purpose, otp.isExpired(), otp.isConsumed(), otp.getFailedAttempts());
            return false;
        }

        // Verify OTP value
        boolean matches = passwordEncoder.matches(otpValue, otp.getOtpHash());

        if (!matches) {
            otpRepository.incrementFailedAttempts(otp.getId());
            logger.warn("OTP verification failed for email: {} purpose: {} (attempt incremented)",
                    email, purpose);
            return false;
        }

        // Atomically mark as consumed
        int updated = otpRepository.markAsConsumedIfNotAlready(otp.getId(), Instant.now());

        if (updated == 0) {
            logger.warn("OTP already consumed by another request for email: {} purpose: {}", email, purpose);
            return false;
        }

        logger.info("OTP successfully verified and consumed for email: {} purpose: {}", email, purpose);
        return true;
    }

    /**
     * Check if resend is allowed (60-second cooldown).
     * Returns false if OTP was sent less than 60 seconds ago.
     */
    public boolean isResendAllowed(User user, OtpPurpose purpose) {
        Optional<OtpRecord> mostRecentOpt = otpRepository.findMostRecentOtpForUser(user, purpose);

        if (mostRecentOpt.isEmpty()) {
            return true; // No previous OTP, resend allowed
        }

        OtpRecord mostRecent = mostRecentOpt.get();
        Instant cooldownExpires = mostRecent.getLastSentAt().plusSeconds(RESEND_COOLDOWN_SECONDS);

        return Instant.now().isAfter(cooldownExpires);
    }

    /**
     * Check if resend is allowed for email-based lookup.
     */
    public boolean isResendAllowedByEmail(String email, OtpPurpose purpose) {
        email = email != null ? email.trim().toLowerCase() : "";
        Optional<OtpRecord> mostRecentOpt = otpRepository.findMostRecentOtpForEmail(email, purpose);

        if (mostRecentOpt.isEmpty()) {
            return true;
        }

        OtpRecord mostRecent = mostRecentOpt.get();
        Instant cooldownExpires = mostRecent.getLastSentAt().plusSeconds(RESEND_COOLDOWN_SECONDS);

        return Instant.now().isAfter(cooldownExpires);
    }

    /**
     * Get seconds remaining until resend is allowed.
     * Returns 0 if resend is allowed immediately.
     */
    public long getSecondUntilResendAllowed(User user, OtpPurpose purpose) {
        Optional<OtpRecord> mostRecentOpt = otpRepository.findMostRecentOtpForUser(user, purpose);

        if (mostRecentOpt.isEmpty()) {
            return 0;
        }

        OtpRecord mostRecent = mostRecentOpt.get();
        Instant cooldownExpires = mostRecent.getLastSentAt().plusSeconds(RESEND_COOLDOWN_SECONDS);
        long secondsRemaining = Instant.now().until(cooldownExpires, java.time.temporal.ChronoUnit.SECONDS);

        return Math.max(0, secondsRemaining);
    }

    /**
     * Get seconds remaining until email-based resend is allowed.
     */
    public long getSecondsUntilResendAllowedByEmail(String email, OtpPurpose purpose) {
        email = email != null ? email.trim().toLowerCase() : "";
        Optional<OtpRecord> mostRecentOpt = otpRepository.findMostRecentOtpForEmail(email, purpose);

        if (mostRecentOpt.isEmpty()) {
            return 0;
        }

        OtpRecord mostRecent = mostRecentOpt.get();
        Instant cooldownExpires = mostRecent.getLastSentAt().plusSeconds(RESEND_COOLDOWN_SECONDS);
        long secondsRemaining = Instant.now().until(cooldownExpires, java.time.temporal.ChronoUnit.SECONDS);

        return Math.max(0, secondsRemaining);
    }

    /**
     * Generate cryptographically secure 6-digit OTP.
     * Returns string with leading zeros preserved (e.g., "000123").
     */
    private String generateSecureOtp() {
        int otp = secureRandom.nextInt(1_000_000); // 0 to 999,999
        return String.format("%06d", otp);
    }

    /**
     * Cleanup task: Delete expired OTPs (should be run periodically).
     */
    @Transactional
    public void cleanupExpiredOtps() {
        otpRepository.deleteExpiredOtps();
        logger.info("Expired OTPs cleaned up");
    }

    /**
     * Cleanup task: Delete consumed OTPs older than 24 hours.
     */
    @Transactional
    public void cleanupOldConsumedOtps() {
        Instant beforeTime = Instant.now().minusSeconds(24 * 60 * 60);
        otpRepository.deleteConsumedOtpsBefore(beforeTime);
        logger.info("Old consumed OTPs cleaned up (before: {})", beforeTime);
    }
}
