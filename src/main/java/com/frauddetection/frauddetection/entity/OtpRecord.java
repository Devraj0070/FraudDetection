package com.frauddetection.frauddetection.entity;

import jakarta.persistence.*;
import java.time.Instant;

/**
 * Represents a One-Time Password (OTP) for multi-step authentication.
 *
 * Security properties:
 * - Stores only hashed OTP values (never plaintext)
 * - Single-use: consumed after successful verification
 * - Purpose-bound: OTP generated for one purpose cannot be used for another
 * - Expiration: 5 minutes from generation
 * - Attempt-limited: max 5 incorrect attempts before expiration
 * - Resend-limited: 60-second cooldown between sends
 */
@Entity
@Table(name = "otp_records", indexes = {
    @Index(name = "idx_otp_user_purpose", columnList = "user_id, purpose"),
    @Index(name = "idx_otp_email_purpose", columnList = "email, purpose"),
    @Index(name = "idx_otp_expires_at", columnList = "expires_at")
})
public class OtpRecord {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /**
     * User associated with this OTP. May be null for password reset (email-based lookup).
     */
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = true)
    private User user;

    /**
     * Email address this OTP was sent to. Required for password reset flows.
     * For registered users, this should match user.email.
     */
    @Column(nullable = false, length = 255)
    private String email;

    /**
     * Purpose of this OTP: REGISTRATION, LOGIN, or PASSWORD_RESET.
     * Ensures OTP generated for one purpose cannot be used for another.
     */
    @Column(nullable = false)
    @Enumerated(EnumType.STRING)
    private OtpPurpose purpose;

    /**
     * BCrypt-hashed OTP value. Never stored or logged in plaintext.
     * Hashed using the same encoder as passwords.
     */
    @Column(nullable = false, length = 100)
    private String otpHash;

    /**
     * Number of failed verification attempts.
     * OTP becomes invalid after 5 incorrect attempts.
     */
    @Column(nullable = false)
    private int failedAttempts = 0;

    /**
     * Whether this OTP has been successfully consumed.
     * Once consumed (true), the OTP cannot be verified again.
     */
    @Column(nullable = false)
    private boolean consumed = false;

    /**
     * When this OTP expires (5 minutes from creation).
     * Any verification attempt after this time is rejected.
     */
    @Column(nullable = false)
    private Instant expiresAt;

    /**
     * When the OTP was created.
     */
    @Column(nullable = false, updatable = false)
    private Instant createdAt = Instant.now();

    /**
     * When the OTP was last sent (for resend cooldown enforcement).
     */
    @Column(nullable = false)
    private Instant lastSentAt = Instant.now();

    /**
     * When this OTP was successfully verified and consumed.
     */
    @Column(nullable = true)
    private Instant consumedAt;

    // Constructors

    public OtpRecord() {
    }

    public OtpRecord(User user, String email, OtpPurpose purpose, String otpHash, Instant expiresAt) {
        this.user = user;
        this.email = email != null ? email.toLowerCase() : email;
        this.purpose = purpose;
        this.otpHash = otpHash;
        this.expiresAt = expiresAt;
        this.createdAt = Instant.now();
        this.lastSentAt = Instant.now();
    }

    // Getters and Setters

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public User getUser() {
        return user;
    }

    public void setUser(User user) {
        this.user = user;
    }

    public String getEmail() {
        return email;
    }

    public void setEmail(String email) {
        this.email = email != null ? email.toLowerCase() : email;
    }

    public OtpPurpose getPurpose() {
        return purpose;
    }

    public void setPurpose(OtpPurpose purpose) {
        this.purpose = purpose;
    }

    public String getOtpHash() {
        return otpHash;
    }

    public void setOtpHash(String otpHash) {
        this.otpHash = otpHash;
    }

    public int getFailedAttempts() {
        return failedAttempts;
    }

    public void setFailedAttempts(int failedAttempts) {
        this.failedAttempts = failedAttempts;
    }

    public boolean isConsumed() {
        return consumed;
    }

    public void setConsumed(boolean consumed) {
        this.consumed = consumed;
    }

    public Instant getExpiresAt() {
        return expiresAt;
    }

    public void setExpiresAt(Instant expiresAt) {
        this.expiresAt = expiresAt;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(Instant createdAt) {
        this.createdAt = createdAt;
    }

    public Instant getLastSentAt() {
        return lastSentAt;
    }

    public void setLastSentAt(Instant lastSentAt) {
        this.lastSentAt = lastSentAt;
    }

    public Instant getConsumedAt() {
        return consumedAt;
    }

    public void setConsumedAt(Instant consumedAt) {
        this.consumedAt = consumedAt;
    }

    // Helper methods

    /**
     * Check if this OTP is expired.
     */
    public boolean isExpired() {
        return Instant.now().isAfter(expiresAt);
    }

    /**
     * Check if this OTP has exceeded max failed attempts.
     */
    public boolean isInvalid() {
        return failedAttempts >= 5 || consumed || isExpired();
    }

    /**
     * Increment failed attempt counter.
     */
    public void incrementFailedAttempts() {
        this.failedAttempts++;
    }

    /**
     * Mark OTP as consumed after successful verification.
     */
    public void markConsumed() {
        this.consumed = true;
        this.consumedAt = Instant.now();
    }
}
