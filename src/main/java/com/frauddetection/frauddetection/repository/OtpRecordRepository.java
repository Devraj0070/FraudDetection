package com.frauddetection.frauddetection.repository;

import com.frauddetection.frauddetection.entity.OtpPurpose;
import com.frauddetection.frauddetection.entity.OtpRecord;
import com.frauddetection.frauddetection.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

/**
 * Repository for OTP records with atomic operations for security.
 */
@Repository
public interface OtpRecordRepository extends JpaRepository<OtpRecord, Long> {

    /**
     * Find the most recent (by creation time) unconsumed OTP for a user and purpose.
     * Used during verification to get the current active OTP.
     */
    @Query("SELECT o FROM OtpRecord o WHERE o.user = :user AND o.purpose = :purpose " +
           "AND o.consumed = false AND o.expiresAt > CURRENT_TIMESTAMP " +
           "ORDER BY o.createdAt DESC LIMIT 1")
    Optional<OtpRecord> findActiveOtpForUser(@Param("user") User user, @Param("purpose") OtpPurpose purpose);

    /**
     * Find the most recent unconsumed OTP for an email and purpose.
     * Used for password reset (email-based lookup before user is known).
     */
    @Query("SELECT o FROM OtpRecord o WHERE o.email = :email AND o.purpose = :purpose " +
           "AND o.consumed = false AND o.expiresAt > CURRENT_TIMESTAMP " +
           "ORDER BY o.createdAt DESC LIMIT 1")
    Optional<OtpRecord> findActiveOtpForEmail(@Param("email") String email, @Param("purpose") OtpPurpose purpose);

    /**
     * Find all OTPs for a user (for cleanup and audit purposes).
     */
    List<OtpRecord> findByUserOrderByCreatedAtDesc(User user);

    /**
     * Find OTPs by email (for password reset flows).
     */
    List<OtpRecord> findByEmailOrderByCreatedAtDesc(String email);

    /**
     * Delete all expired OTPs (housekeeping).
     * Should be run periodically to clean up old records.
     */
    @Modifying
    @Transactional
    @Query("DELETE FROM OtpRecord o WHERE o.expiresAt < CURRENT_TIMESTAMP")
    void deleteExpiredOtps();

    /**
     * Delete all consumed OTPs older than 24 hours (retention policy).
     */
    @Modifying
    @Transactional
    @Query("DELETE FROM OtpRecord o WHERE o.consumed = true AND o.consumedAt < :beforeTime")
    void deleteConsumedOtpsBefore(@Param("beforeTime") Instant beforeTime);

    /**
     * Atomically increment failed attempts.
     * Uses direct update to ensure atomicity and prevent lost updates.
     */
    @Modifying
    @Transactional
    @Query("UPDATE OtpRecord o SET o.failedAttempts = o.failedAttempts + 1 WHERE o.id = :id")
    int incrementFailedAttempts(@Param("id") Long id);

    /**
     * Atomically mark OTP as consumed.
     * Uses direct update to ensure atomicity and prevent missed updates.
     */
    @Modifying
    @Transactional
    @Query("UPDATE OtpRecord o SET o.consumed = true, o.consumedAt = :now WHERE o.id = :id AND o.consumed = false")
    int markAsConsumedIfNotAlready(@Param("id") Long id, @Param("now") Instant now);

    /**
     * Check if a resend is allowed (60-second cooldown).
     * Returns the most recent OTP for the user+purpose combination.
     */
    @Query("SELECT o FROM OtpRecord o WHERE o.user = :user AND o.purpose = :purpose " +
           "ORDER BY o.createdAt DESC LIMIT 1")
    Optional<OtpRecord> findMostRecentOtpForUser(@Param("user") User user, @Param("purpose") OtpPurpose purpose);

    /**
     * Check if a resend is allowed for email-based lookup.
     */
    @Query("SELECT o FROM OtpRecord o WHERE o.email = :email AND o.purpose = :purpose " +
           "ORDER BY o.createdAt DESC LIMIT 1")
    Optional<OtpRecord> findMostRecentOtpForEmail(@Param("email") String email, @Param("purpose") OtpPurpose purpose);

    /**
     * Invalidate all previous OTPs for a user+purpose when new OTP is generated.
     * Prevents confusion and ensures only the latest OTP is valid.
     */
    @Modifying(clearAutomatically = true)
    @Transactional
    @Query("UPDATE OtpRecord o SET o.expiresAt = :now WHERE o.user = :user AND o.purpose = :purpose AND o.consumed = false")
    void expireAllPreviousOtpsForUser(@Param("user") User user, @Param("purpose") OtpPurpose purpose, @Param("now") Instant now);

    /**
     * Invalidate all previous OTPs for an email+purpose.
     */
    @Modifying(clearAutomatically = true)
    @Transactional
    @Query("UPDATE OtpRecord o SET o.expiresAt = :now WHERE o.email = :email AND o.purpose = :purpose AND o.consumed = false")
    void expireAllPreviousOtpsForEmail(@Param("email") String email, @Param("purpose") OtpPurpose purpose, @Param("now") Instant now);
}
