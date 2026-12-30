package com.frauddetection.frauddetection.service;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Service;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import jakarta.mail.MessagingException;
import jakarta.mail.internet.MimeMessage;
import java.util.Optional;

/**
 * Email service for sending OTP verification emails.
 *
 * Uses Spring Boot Mail with environment-based SMTP configuration.
 * Never includes OTP values in logs or error messages.
 *
 * Note: JavaMailSender is optional to support test environments without SMTP.
 * In production, it must be configured via application properties.
 */
@Service
public class EmailService {

    private static final Logger logger = LoggerFactory.getLogger(EmailService.class);

    private final Optional<JavaMailSender> mailSender;
    private final String smtpHost;
    private final String smtpUsername;
    private final String smtpPassword;

    public EmailService(
            Optional<JavaMailSender> mailSender,
            @Value("${spring.mail.host:}") String smtpHost,
            @Value("${spring.mail.username:}") String smtpUsername,
            @Value("${spring.mail.password:}") String smtpPassword,
            @Value("${mail.from.address:}") String fromEmail,
            @Value("${mail.from.name:SafePay Secure Banking}") String fromName) {
        this.mailSender = mailSender;
        this.smtpHost = smtpHost != null ? smtpHost.trim() : "";
        this.smtpUsername = smtpUsername != null ? smtpUsername.trim() : "";
        this.smtpPassword = smtpPassword != null ? smtpPassword : "";
        this.fromEmail = fromEmail != null ? fromEmail.trim() : "";
        this.fromName = fromName != null ? fromName.trim() : "SafePay Secure Banking";
    }

    private final String fromEmail;
    private final String fromName;

    /**
     * Send OTP registration verification email.
     */
    public void sendRegistrationOtp(String email, String otpDisplay) throws MessagingException {
        String subject = "Verify your SafePay account - Registration";
        String htmlContent = buildRegistrationOtpHtml(otpDisplay);
        sendHtmlEmail(email, subject, htmlContent);
        logger.info("Registration OTP email sent to: {}", email);
    }

    /**
     * Send OTP login verification email.
     */
    public void sendLoginOtp(String email, String otpDisplay) throws MessagingException {
        String subject = "Sign in to SafePay - Verification code";
        String htmlContent = buildLoginOtpHtml(otpDisplay);
        sendHtmlEmail(email, subject, htmlContent);
        logger.info("Login OTP email sent to: {}", email);
    }

    /**
     * Send OTP password reset email.
     */
    public void sendPasswordResetOtp(String email, String otpDisplay) throws MessagingException {
        String subject = "Reset your SafePay password - Verification code";
        String htmlContent = buildPasswordResetOtpHtml(otpDisplay);
        sendHtmlEmail(email, subject, htmlContent);
        logger.info("Password reset OTP email sent to: {}", email);
    }

    /**
     * Send HTML email via SMTP.
     * Never exposes OTP values in error logs.
     *
     * In test environments where JavaMailSender is not available,
     * logs the email instead of sending it.
     */
    private void sendHtmlEmail(String recipient, String subject, String htmlContent) throws MessagingException {
        if (smtpHost.isBlank() || smtpUsername.isBlank() || smtpPassword.isBlank()) {
            throw new MessagingException(
                    "SMTP is not configured. Set MAIL_HOST, MAIL_USERNAME, and MAIL_PASSWORD. "
                            + "Set MAIL_FROM_ADDRESS to a sender address accepted by your provider."
            );
        }
        if (fromEmail.isBlank()) {
            throw new MessagingException(
                    "SMTP sender address is not configured. Set MAIL_FROM_ADDRESS or MAIL_USERNAME."
            );
        }

        if (mailSender.isEmpty()) {
            throw new MessagingException(
                    "Spring did not create an SMTP mail sender. Check MAIL_HOST and Spring Mail configuration."
            );
        }

        try {
            JavaMailSender sender = mailSender.get();
            MimeMessage message = sender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(message, true, "UTF-8");

            helper.setFrom(fromEmail, fromName);
            helper.setTo(recipient);
            helper.setSubject(subject);
            helper.setText(htmlContent, true);

            sender.send(message);
            logger.debug("Email sent successfully to: {}", recipient);
        } catch (Exception ex) {
            logger.error("Failed to send email to {} ({}). Check the configured SMTP account and sender authorization.",
                    recipient, ex.getClass().getSimpleName());
            throw new MessagingException("Failed to send email", ex);
        }
    }

    /**
     * Build professional registration OTP email HTML.
     */
    private String buildRegistrationOtpHtml(String otpDisplay) {
        StringBuilder html = new StringBuilder();
        html.append("<!DOCTYPE html>\n");
        html.append("<html lang=\"en\">\n");
        html.append("<head>\n");
        html.append("    <meta charset=\"UTF-8\">\n");
        html.append("    <meta name=\"viewport\" content=\"width=device-width, initial-scale=1.0\">\n");
        html.append("    <title>Verify Your SafePay Account</title>\n");
        html.append("    <style>\n");
        html.append("        body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; line-height: 1.6; color: #333; }\n");
        html.append("        .container { max-width: 600px; margin: 0 auto; padding: 20px; }\n");
        html.append("        .header { background: linear-gradient(135deg, #12291D 0%, #1F3D2B 100%); color: #F5F0E6; padding: 30px; border-radius: 8px 8px 0 0; text-align: center; }\n");
        html.append("        .header h1 { margin: 0; font-size: 24px; }\n");
        html.append("        .content { background: #f9f9f9; padding: 30px; border-radius: 0 0 8px 8px; border: 1px solid #e0e0e0; }\n");
        html.append("        .otp-box { background: #fff; border: 2px solid #8B5CF6; border-radius: 8px; padding: 20px; text-align: center; margin: 20px 0; }\n");
        html.append("        .otp-code { font-size: 32px; font-weight: bold; letter-spacing: 8px; color: #12291D; font-family: 'Courier New', monospace; }\n");
        html.append("        .otp-expires { color: #666; font-size: 14px; margin-top: 10px; }\n");
        html.append("        .security-note { background: #FFF3CD; border-left: 4px solid #FFC107; padding: 15px; margin: 20px 0; border-radius: 4px; font-size: 13px; color: #856404; }\n");
        html.append("        .footer { text-align: center; color: #888; font-size: 12px; padding-top: 20px; border-top: 1px solid #ddd; margin-top: 20px; }\n");
        html.append("        a { color: #8B5CF6; text-decoration: none; }\n");
        html.append("    </style>\n");
        html.append("</head>\n");
        html.append("<body>\n");
        html.append("    <div class=\"container\">\n");
        html.append("        <div class=\"header\">\n");
        html.append("            <h1>SafePay Account Verification</h1>\n");
        html.append("        </div>\n");
        html.append("        <div class=\"content\">\n");
        html.append("            <p>Welcome to SafePay! To complete your account registration, please verify your email with the code below.</p>\n");
        html.append("            <div class=\"otp-box\">\n");
        html.append("                <p style=\"margin: 0 0 10px 0; color: #666; font-size: 14px;\">Your verification code:</p>\n");
        html.append("                <div class=\"otp-code\">").append(escapeHtml(otpDisplay)).append("</div>\n");
        html.append("                <div class=\"otp-expires\">Valid for 5 minutes</div>\n");
        html.append("            </div>\n");
        html.append("            <p>Enter this code in the SafePay registration form to verify your email and activate your account.</p>\n");
        html.append("            <div class=\"security-note\">\n");
        html.append("                <strong>Security reminder:</strong> Never share this code with anyone. SafePay staff will never ask for this code.\n");
        html.append("            </div>\n");
        html.append("            <p>Didn't request this code? If you didn't attempt to create a SafePay account, please ignore this email.</p>\n");
        html.append("            <div class=\"footer\">\n");
        html.append("                <p>Copyright 2026 SafePay Secure Banking. All rights reserved.<br>\n");
        html.append("                Questions? Contact support@safepay.example</p>\n");
        html.append("            </div>\n");
        html.append("        </div>\n");
        html.append("    </div>\n");
        html.append("</body>\n");
        html.append("</html>");
        return html.toString();
    }

    /**
     * Build professional login OTP email HTML.
     */
    private String buildLoginOtpHtml(String otpDisplay) {
        StringBuilder html = new StringBuilder();
        html.append("<!DOCTYPE html>\n");
        html.append("<html lang=\"en\">\n");
        html.append("<head>\n");
        html.append("    <meta charset=\"UTF-8\">\n");
        html.append("    <meta name=\"viewport\" content=\"width=device-width, initial-scale=1.0\">\n");
        html.append("    <title>SafePay Sign In Code</title>\n");
        html.append("    <style>\n");
        html.append("        body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; line-height: 1.6; color: #333; }\n");
        html.append("        .container { max-width: 600px; margin: 0 auto; padding: 20px; }\n");
        html.append("        .header { background: linear-gradient(135deg, #12291D 0%, #1F3D2B 100%); color: #F5F0E6; padding: 30px; border-radius: 8px 8px 0 0; text-align: center; }\n");
        html.append("        .header h1 { margin: 0; font-size: 24px; }\n");
        html.append("        .content { background: #f9f9f9; padding: 30px; border-radius: 0 0 8px 8px; border: 1px solid #e0e0e0; }\n");
        html.append("        .otp-box { background: #fff; border: 2px solid #8B5CF6; border-radius: 8px; padding: 20px; text-align: center; margin: 20px 0; }\n");
        html.append("        .otp-code { font-size: 32px; font-weight: bold; letter-spacing: 8px; color: #12291D; font-family: 'Courier New', monospace; }\n");
        html.append("        .otp-expires { color: #666; font-size: 14px; margin-top: 10px; }\n");
        html.append("        .security-note { background: #FFF3CD; border-left: 4px solid #FFC107; padding: 15px; margin: 20px 0; border-radius: 4px; font-size: 13px; color: #856404; }\n");
        html.append("        .footer { text-align: center; color: #888; font-size: 12px; padding-top: 20px; border-top: 1px solid #ddd; margin-top: 20px; }\n");
        html.append("        a { color: #8B5CF6; text-decoration: none; }\n");
        html.append("    </style>\n");
        html.append("</head>\n");
        html.append("<body>\n");
        html.append("    <div class=\"container\">\n");
        html.append("        <div class=\"header\">\n");
        html.append("            <h1>SafePay Sign In Code</h1>\n");
        html.append("        </div>\n");
        html.append("        <div class=\"content\">\n");
        html.append("            <p>Someone is trying to sign into your SafePay account. If that was you, use the code below to complete your sign-in.</p>\n");
        html.append("            <div class=\"otp-box\">\n");
        html.append("                <p style=\"margin: 0 0 10px 0; color: #666; font-size: 14px;\">Your sign-in code:</p>\n");
        html.append("                <div class=\"otp-code\">").append(escapeHtml(otpDisplay)).append("</div>\n");
        html.append("                <div class=\"otp-expires\">Valid for 5 minutes</div>\n");
        html.append("            </div>\n");
        html.append("            <p>Enter this code in the SafePay sign-in form to access your account securely.</p>\n");
        html.append("            <div class=\"security-note\">\n");
        html.append("                <strong>Security reminder:</strong> Never share this code. SafePay staff will never ask for this code. If you did not attempt to sign in, please change your password immediately.\n");
        html.append("            </div>\n");
        html.append("            <p>Didn't attempt to sign in? Your account may be at risk. Review your account security or change your password right away.</p>\n");
        html.append("            <div class=\"footer\">\n");
        html.append("                <p>Copyright 2026 SafePay Secure Banking. All rights reserved.<br>\n");
        html.append("                Questions? Contact support@safepay.example</p>\n");
        html.append("            </div>\n");
        html.append("        </div>\n");
        html.append("    </div>\n");
        html.append("</body>\n");
        html.append("</html>");
        return html.toString();
    }

    /**
     * Build professional password reset OTP email HTML.
     */
    private String buildPasswordResetOtpHtml(String otpDisplay) {
        StringBuilder html = new StringBuilder();
        html.append("<!DOCTYPE html>\n");
        html.append("<html lang=\"en\">\n");
        html.append("<head>\n");
        html.append("    <meta charset=\"UTF-8\">\n");
        html.append("    <meta name=\"viewport\" content=\"width=device-width, initial-scale=1.0\">\n");
        html.append("    <title>Reset Your SafePay Password</title>\n");
        html.append("    <style>\n");
        html.append("        body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; line-height: 1.6; color: #333; }\n");
        html.append("        .container { max-width: 600px; margin: 0 auto; padding: 20px; }\n");
        html.append("        .header { background: linear-gradient(135deg, #12291D 0%, #1F3D2B 100%); color: #F5F0E6; padding: 30px; border-radius: 8px 8px 0 0; text-align: center; }\n");
        html.append("        .header h1 { margin: 0; font-size: 24px; }\n");
        html.append("        .content { background: #f9f9f9; padding: 30px; border-radius: 0 0 8px 8px; border: 1px solid #e0e0e0; }\n");
        html.append("        .otp-box { background: #fff; border: 2px solid #8B5CF6; border-radius: 8px; padding: 20px; text-align: center; margin: 20px 0; }\n");
        html.append("        .otp-code { font-size: 32px; font-weight: bold; letter-spacing: 8px; color: #12291D; font-family: 'Courier New', monospace; }\n");
        html.append("        .otp-expires { color: #666; font-size: 14px; margin-top: 10px; }\n");
        html.append("        .security-note { background: #E8F5E9; border-left: 4px solid #4CAF50; padding: 15px; margin: 20px 0; border-radius: 4px; font-size: 13px; color: #1B5E20; }\n");
        html.append("        .footer { text-align: center; color: #888; font-size: 12px; padding-top: 20px; border-top: 1px solid #ddd; margin-top: 20px; }\n");
        html.append("        a { color: #8B5CF6; text-decoration: none; }\n");
        html.append("    </style>\n");
        html.append("</head>\n");
        html.append("<body>\n");
        html.append("    <div class=\"container\">\n");
        html.append("        <div class=\"header\">\n");
        html.append("            <h1>SafePay Password Reset</h1>\n");
        html.append("        </div>\n");
        html.append("        <div class=\"content\">\n");
        html.append("            <p>We received a request to reset your SafePay account password. To proceed, verify your identity using the code below.</p>\n");
        html.append("            <div class=\"otp-box\">\n");
        html.append("                <p style=\"margin: 0 0 10px 0; color: #666; font-size: 14px;\">Your verification code:</p>\n");
        html.append("                <div class=\"otp-code\">").append(escapeHtml(otpDisplay)).append("</div>\n");
        html.append("                <div class=\"otp-expires\">Valid for 5 minutes</div>\n");
        html.append("            </div>\n");
        html.append("            <p>Enter this code on the password reset page to create a new password for your SafePay account.</p>\n");
        html.append("            <div class=\"security-note\">\n");
        html.append("                <strong>Account protection:</strong> This code will only work for password reset. It expires in 5 minutes.\n");
        html.append("            </div>\n");
        html.append("            <p>Did not request to reset your password? Ignore this email if you recognize no unauthorized access attempts.</p>\n");
        html.append("            <div class=\"footer\">\n");
        html.append("                <p>Copyright 2026 SafePay Secure Banking. All rights reserved.<br>\n");
        html.append("                Questions? Contact support@safepay.example</p>\n");
        html.append("            </div>\n");
        html.append("        </div>\n");
        html.append("    </div>\n");
        html.append("</body>\n");
        html.append("</html>");
        return html.toString();
    }

    /**
     * Escape HTML special characters for safe display in email.
     */
    private String escapeHtml(String text) {
        if (text == null) {
            return "";
        }
        return text.replace("&", "&amp;")
                   .replace("<", "&lt;")
                   .replace(">", "&gt;")
                   .replace("\"", "&quot;")
                   .replace("'", "&#39;");
    }
}
