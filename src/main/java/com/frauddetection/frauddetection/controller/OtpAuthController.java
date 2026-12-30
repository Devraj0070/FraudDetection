package com.frauddetection.frauddetection.controller;

import com.frauddetection.frauddetection.dto.*;
import com.frauddetection.frauddetection.entity.OtpPurpose;
import com.frauddetection.frauddetection.entity.User;
import com.frauddetection.frauddetection.exception.ApplicationException;
import com.frauddetection.frauddetection.repository.UserRepository;
import com.frauddetection.frauddetection.service.OtpService;
import com.frauddetection.frauddetection.service.UserService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.context.SecurityContextRepository;
import org.springframework.web.bind.annotation.*;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

/**
 * OTP Authentication API Controller
 *
 * Implements multi-step authentication flows:
 * 1. Registration with email verification OTP
 * 2. Login with password + OTP verification
 * 3. Password reset with email verification OTP
 *
 * Security properties:
 * - OTP sent via email, never returned in API response
 * - Session only established after successful OTP verification
 * - Rate limiting and resend cooldown enforced
 * - Maximum 5 incorrect verification attempts
 * - 5-minute OTP expiration
 */
@RestController
@RequestMapping("/api/auth/otp")
public class OtpAuthController {

    private final OtpService otpService;
    private final UserService userService;
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final AuthenticationManager authenticationManager;
    private final SecurityContextRepository securityContextRepository;

    public OtpAuthController(
            OtpService otpService,
            UserService userService,
            UserRepository userRepository,
            PasswordEncoder passwordEncoder,
            AuthenticationManager authenticationManager,
            SecurityContextRepository securityContextRepository) {
        this.otpService = otpService;
        this.userService = userService;
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.authenticationManager = authenticationManager;
        this.securityContextRepository = securityContextRepository;
    }

    /**
     * Step 1: Initiate registration with email OTP.
     * Validates user details, creates pending registration, sends OTP via email.
     *
     * Response: success=true with resend cooldown, or error message
     * Note: OTP is never returned, only sent via email
     */
    @PostMapping("/register/initiate")
    public ResponseEntity<OtpResponse> initiateRegistration(
            @RequestBody GenerateRegistrationOtpRequest request) {

        if (request == null || request.username() == null || request.email() == null || request.password() == null) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(new OtpResponse(false, "Username, email, and password are required.", 0));
        }

        try {
            // Validate the registration details (will throw if invalid)
            String username = request.username().trim();
            String email = request.email().trim().toLowerCase();
            String password = request.password();

            if (username.length() < 3 || username.length() > 50) {
                return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                        .body(new OtpResponse(false, "Username must be between 3 and 50 characters.", 0));
            }

            if (!email.matches("^[A-Za-z0-9+_.-]+@(.+)$")) {
                return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                        .body(new OtpResponse(false, "Please provide a valid email address.", 0));
            }

            if (password.length() < 6) {
                return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                        .body(new OtpResponse(false, "Password must be at least 6 characters.", 0));
            }

            if (userRepository.existsByUsername(username)) {
                return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                        .body(new OtpResponse(false, "Username is already taken.", 0));
            }

            if (userRepository.existsByEmail(email)) {
                return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                        .body(new OtpResponse(false, "An account with this email already exists.", 0));
            }

            // Check if resend is allowed (60-second cooldown)
            boolean resendAllowed = otpService.isResendAllowedByEmail(email, OtpPurpose.REGISTRATION);
            if (!resendAllowed) {
                long secondsRemaining = otpService.getSecondsUntilResendAllowedByEmail(email, OtpPurpose.REGISTRATION);
                return ResponseEntity.status(HttpStatus.TOO_MANY_REQUESTS)
                        .body(new OtpResponse(false,
                                String.format("Please wait %d seconds before requesting another code.", secondsRemaining),
                                secondsRemaining));
            }

            // Generate and send OTP
            // We pass a temporary User object with the email for OTP generation
            User tempUser = new User();
            tempUser.setUsername(username);
            tempUser.setEmail(email);
            tempUser.setPassword(password);
            // Note: not persisting this user yet; OTP is generated for the email

            otpService.generateAndSendRegistrationOtp(null, email);

            return ResponseEntity.ok(
                    new OtpResponse(true, "Verification code sent to your email. Please check your inbox.", 0)
            );

        } catch (ApplicationException ex) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(new OtpResponse(false, ex.getMessage(), 0));
        } catch (Exception ex) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(new OtpResponse(false, "Failed to send verification code. Please try again.", 0));
        }
    }

    /**
     * Step 2: Verify registration OTP and create account.
     * Validates OTP, creates user and account, issues session.
     *
     * Only after successful OTP verification is the account activated.
     */
    @PostMapping("/register/verify")
    public ResponseEntity<AuthResponse> verifyRegistration(
            @RequestBody VerifyRegistrationOtpRequest request,
            HttpServletRequest servletRequest,
            HttpServletResponse servletResponse) {

        if (request == null || request.email() == null || request.otp() == null) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(new AuthResponse(false, "Email and OTP are required.", null, null, null, null));
        }

        try {
            String email = request.email().trim().toLowerCase();
            String otp = request.otp().trim();

            // SEC-07: Validate registration request details before consuming the OTP
            if (request.username() == null || request.username().isBlank() ||
                request.password() == null || request.password().length() < 6) {
                return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                        .body(new AuthResponse(false, "Invalid registration details.", null, null, null, null));
            }

            // Verify OTP by email
            boolean verified = otpService.verifyAndConsumeOtpByEmail(email, otp, OtpPurpose.REGISTRATION);

            if (!verified) {
                return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                        .body(new AuthResponse(false, "Invalid or expired verification code.", null, null, null, null));
            }

            // OTP verified. Now create the user account.
            User user = new User();
            user.setUsername(request.username());
            user.setEmail(email);
            user.setPassword(request.password());
            user.setRole("USER");

            User savedUser = userService.registerUser(user);

            // Establish session for the new user
            Authentication authentication = authenticationManager.authenticate(
                    new UsernamePasswordAuthenticationToken(
                            savedUser.getUsername(),
                            request.password()
                    )
            );

            SecurityContext context = SecurityContextHolder.createEmptyContext();
            context.setAuthentication(authentication);
            SecurityContextHolder.setContext(context);
            securityContextRepository.saveContext(context, servletRequest, servletResponse);

            return ResponseEntity.status(HttpStatus.CREATED)
                    .body(new AuthResponse(
                            true,
                            "Account created and verified successfully.",
                            savedUser.getUsername(),
                            savedUser.getEmail(),
                            savedUser.getRole(),
                            "" // Account number will be fetched separately if needed
                    ));

        } catch (ApplicationException ex) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(new AuthResponse(false, ex.getMessage(), null, null, null, null));
        } catch (Exception ex) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(new AuthResponse(false, "Account creation failed.", null, null, null, null));
        }
    }

    /**
     * Step 1: Initiate login with OTP.
     * Validates credentials, generates and sends login OTP via email.
     * Session NOT established yet; only after OTP verification.
     */
    @PostMapping("/login/initiate")
    public ResponseEntity<OtpResponse> initiateLogin(
            @RequestBody GenerateLoginOtpRequest request) {

        if (request == null || request.username() == null || request.password() == null) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(new OtpResponse(false, "Username and password are required.", 0));
        }

        try {
            String username = request.username().trim();

            // Validate credentials exist
            var userOpt = userRepository.findByUsername(username);
            if (userOpt.isEmpty()) {
                return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                        .body(new OtpResponse(false, "Invalid username or password.", 0));
            }

            User user = userOpt.get();

            // Verify password
            if (!passwordEncoder.matches(request.password(), user.getPassword())) {
                return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                        .body(new OtpResponse(false, "Invalid username or password.", 0));
            }

            // Check resend cooldown
            boolean resendAllowed = otpService.isResendAllowed(user, OtpPurpose.LOGIN);
            if (!resendAllowed) {
                long secondsRemaining = otpService.getSecondUntilResendAllowed(user, OtpPurpose.LOGIN);
                return ResponseEntity.status(HttpStatus.TOO_MANY_REQUESTS)
                        .body(new OtpResponse(false,
                                String.format("Please wait %d seconds before requesting another code.", secondsRemaining),
                                secondsRemaining));
            }

            // Generate and send OTP
            otpService.generateAndSendLoginOtp(user, user.getEmail());

            return ResponseEntity.ok(
                    new OtpResponse(true, "Sign-in code sent to your email. Please check your inbox.", 0)
            );

        } catch (Exception ex) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(new OtpResponse(false, "Failed to send sign-in code. Please try again.", 0));
        }
    }

    /**
     * Step 2: Verify login OTP and establish session.
     * Only after successful OTP verification is the user authenticated and session established.
     */
    @PostMapping("/login/verify")
    public ResponseEntity<AuthResponse> verifyLogin(
            @RequestBody VerifyLoginOtpRequest request,
            HttpServletRequest servletRequest,
            HttpServletResponse servletResponse) {

        if (request == null || request.username() == null || request.otp() == null) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(new AuthResponse(false, "Username and OTP are required.", null, null, null, null));
        }

        try {
            String username = request.username().trim();
            String otp = request.otp().trim();

            // Find user
            var userOpt = userRepository.findByUsername(username);
            if (userOpt.isEmpty()) {
                return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                        .body(new AuthResponse(false, "User not found.", null, null, null, null));
            }

            User user = userOpt.get();

            // Verify OTP
            boolean verified = otpService.verifyAndConsumeOtp(user, otp, OtpPurpose.LOGIN);

            if (!verified) {
                return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                        .body(new AuthResponse(false, "Invalid or expired sign-in code.", null, null, null, null));
            }

            // OTP verified. Establish authenticated session.
            Authentication authentication = new UsernamePasswordAuthenticationToken(
                    user.getUsername(),
                    null,
                    org.springframework.security.core.authority.AuthorityUtils.createAuthorityList(
                            "ROLE_" + (user.getRole() != null ? user.getRole() : "USER")
                    )
            );

            SecurityContext context = SecurityContextHolder.createEmptyContext();
            context.setAuthentication(authentication);
            SecurityContextHolder.setContext(context);
            securityContextRepository.saveContext(context, servletRequest, servletResponse);

            return ResponseEntity.ok(new AuthResponse(
                    true,
                    "Sign-in successful.",
                    user.getUsername(),
                    user.getEmail(),
                    user.getRole(),
                    "" // Account number fetched separately if needed
            ));

        } catch (Exception ex) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(new AuthResponse(false, "Sign-in failed.", null, null, null, null));
        }
    }

    /**
     * Step 1: Initiate password reset.
     * Sends reset OTP via email (email-based, before user is known).
     * Does not reveal whether email exists (security best practice).
     */
    @PostMapping("/password-reset/initiate")
    public ResponseEntity<OtpResponse> initiatePasswordReset(
            @RequestBody InitiatePasswordResetRequest request) {

        if (request == null || request.email() == null) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(new OtpResponse(false, "Email address is required.", 0));
        }

        try {
            String email = request.email().trim().toLowerCase();

            // Check resend cooldown
            boolean resendAllowed = otpService.isResendAllowedByEmail(email, OtpPurpose.PASSWORD_RESET);
            if (!resendAllowed) {
                long secondsRemaining = otpService.getSecondsUntilResendAllowedByEmail(email, OtpPurpose.PASSWORD_RESET);
                return ResponseEntity.status(HttpStatus.TOO_MANY_REQUESTS)
                        .body(new OtpResponse(false,
                                String.format("Please wait %d seconds before requesting another code.", secondsRemaining),
                                secondsRemaining));
            }

            // Generate and send OTP (whether or not email exists in database)
            // This prevents email enumeration attacks
            try {
                otpService.generateAndSendPasswordResetOtp(email);
            } catch (Exception ex) {
                // Email delivery failed, but don't reveal why
            }

            // Always return success (whether email exists or not)
            return ResponseEntity.ok(
                    new OtpResponse(true, "If this email is registered, you will receive a password reset code shortly.", 0)
            );

        } catch (Exception ex) {
            // Generic response to prevent email enumeration
            return ResponseEntity.ok(
                    new OtpResponse(true, "If this email is registered, you will receive a password reset code shortly.", 0)
            );
        }
    }

    /**
     * Step 2: Verify password reset OTP and update password.
     * Only after successful OTP verification is the password updated.
     */
    @PostMapping("/password-reset/verify")
    public ResponseEntity<OtpResponse> verifyPasswordReset(
            @RequestBody VerifyPasswordResetOtpRequest request) {

        if (request == null || request.email() == null || request.otp() == null || request.newPassword() == null) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(new OtpResponse(false, "Email, OTP, and new password are required.", 0));
        }

        try {
            String email = request.email().trim().toLowerCase();
            String otp = request.otp().trim();
            String newPassword = request.newPassword();

            if (newPassword.length() < 6) {
                return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                        .body(new OtpResponse(false, "Password must be at least 6 characters.", 0));
            }

            // Verify OTP
            boolean verified = otpService.verifyAndConsumeOtpByEmail(email, otp, OtpPurpose.PASSWORD_RESET);

            if (!verified) {
                return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                        .body(new OtpResponse(false, "Invalid or expired reset code.", 0));
            }

            // OTP verified. Find user by email and update password.
            var userOpt = userRepository.findByEmail(email);
            if (userOpt.isEmpty()) {
                // Should not happen if OTP exists, but handle gracefully
                return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                        .body(new OtpResponse(false, "Email not found.", 0));
            }

            User user = userOpt.get();
            user.setPassword(passwordEncoder.encode(newPassword));
            userRepository.save(user);

            return ResponseEntity.ok(
                    new OtpResponse(true, "Password updated successfully. You can now sign in with your new password.", 0)
            );

        } catch (Exception ex) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(new OtpResponse(false, "Password reset failed. Please try again.", 0));
        }
    }

    /**
     * Resend OTP for registration.
     * Respects 60-second cooldown.
     */
    @PostMapping("/register/resend")
    public ResponseEntity<OtpResponse> resendRegistrationOtp(
            @RequestBody InitiatePasswordResetRequest request) {

        if (request == null || request.email() == null) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(new OtpResponse(false, "Email address is required.", 0));
        }

        try {
            String email = request.email().trim().toLowerCase();

            // Check resend cooldown
            boolean resendAllowed = otpService.isResendAllowedByEmail(email, OtpPurpose.REGISTRATION);
            if (!resendAllowed) {
                long secondsRemaining = otpService.getSecondsUntilResendAllowedByEmail(email, OtpPurpose.REGISTRATION);
                return ResponseEntity.status(HttpStatus.TOO_MANY_REQUESTS)
                        .body(new OtpResponse(false,
                                String.format("Please wait %d seconds before requesting another code.", secondsRemaining),
                                secondsRemaining));
            }

            // Resend OTP
            otpService.generateAndSendRegistrationOtp(null, email);

            return ResponseEntity.ok(
                    new OtpResponse(true, "Verification code has been resent to your email.", 0)
            );

        } catch (Exception ex) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(new OtpResponse(false, "Failed to resend verification code.", 0));
        }
    }

    /**
     * Resend OTP for login.
     * Respects 60-second cooldown and requires valid password authentication.
     */
    @PostMapping("/login/resend")
    public ResponseEntity<OtpResponse> resendLoginOtp(
            @RequestBody GenerateLoginOtpRequest request) {

        if (request == null || request.username() == null || request.password() == null) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(new OtpResponse(false, "Username and password are required.", 0));
        }

        try {
            String username = request.username().trim();

            var userOpt = userRepository.findByUsername(username);
            if (userOpt.isEmpty()) {
                return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                        .body(new OtpResponse(false, "Invalid username or password.", 0));
            }

            User user = userOpt.get();

            if (!passwordEncoder.matches(request.password(), user.getPassword())) {
                return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                        .body(new OtpResponse(false, "Invalid username or password.", 0));
            }

            // Check resend cooldown
            boolean resendAllowed = otpService.isResendAllowed(user, OtpPurpose.LOGIN);
            if (!resendAllowed) {
                long secondsRemaining = otpService.getSecondUntilResendAllowed(user, OtpPurpose.LOGIN);
                return ResponseEntity.status(HttpStatus.TOO_MANY_REQUESTS)
                        .body(new OtpResponse(false,
                                String.format("Please wait %d seconds before requesting another code.", secondsRemaining),
                                secondsRemaining));
            }

            // Resend OTP
            otpService.generateAndSendLoginOtp(user, user.getEmail());

            return ResponseEntity.ok(
                    new OtpResponse(true, "Sign-in code has been resent to your email.", 0)
            );

        } catch (Exception ex) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(new OtpResponse(false, "Failed to resend sign-in code.", 0));
        }
    }
}
