package com.frauddetection.frauddetection.gui;

import java.awt.Color;
import java.awt.Component;
import java.awt.Dimension;
import java.awt.Font;
import java.awt.GridLayout;
import java.util.Timer;
import java.util.TimerTask;
import java.util.function.Consumer;

import javax.swing.BorderFactory;
import javax.swing.Box;
import javax.swing.BoxLayout;
import javax.swing.JButton;
import javax.swing.JDialog;
import javax.swing.JFrame;
import javax.swing.JLabel;
import javax.swing.JPanel;
import javax.swing.JPasswordField;
import javax.swing.JTextField;
import javax.swing.SwingUtilities;

/**
 * Password Reset Dialog for SafePay Swing Application.
 *
 * 3-step password reset flow:
 * 1. Email entry and OTP request
 * 2. OTP verification using OtpVerificationPanel
 * 3. New password entry and confirmation
 */
public class PasswordResetDialog extends JDialog {

    private static final Color COLOR_OBSIDIAN_BG = new Color(18, 41, 29);
    private static final Color COLOR_SURFACE_DARK = new Color(23, 47, 34);
    private static final Color COLOR_CARD_SURFACE = new Color(31, 61, 43);
    private static final Color COLOR_TEXT_WHITE = new Color(245, 240, 230);
    private static final Color COLOR_TEXT_MUTED = new Color(169, 170, 157);
    private static final Color COLOR_ALERT_ERR_BG = new Color(40, 10, 15);
    private static final Color COLOR_ALERT_ERR_BORDER = new Color(244, 63, 94);
    private static final Color COLOR_ALERT_ERR_TEXT = new Color(254, 202, 202);

    // Step 1: Email Entry
    private JPanel pnlEmailStep;
    private JTextField txtEmail;
    private JLabel lblEmailAlert;
    private JButton btnEmailSubmit;

    // Step 2: OTP Verification
    private OtpVerificationPanel otpPanel;

    // Step 3: New Password Entry
    private JPanel pnlPasswordStep;
    private JPasswordField txtNewPassword;
    private JPasswordField txtConfirmPassword;
    private JLabel lblPasswordAlert;
    private JButton btnResetPassword;

    // Current state
    private String currentEmail;
    private String currentOtp;
    private int currentStep = 1; // 1 = email, 2 = otp, 3 = password

    // Callbacks
    private Consumer<String> onInitiateReset;
    private Consumer<ResendOtpRequest> onResendOtp;
    private Consumer<VerifyResetRequest> onVerifyReset;
    private Runnable onCancel;

    public PasswordResetDialog(JFrame parent) {
        super(parent, "Reset Password", true);
        setDefaultCloseOperation(JDialog.DISPOSE_ON_CLOSE);
        setSize(500, 500);
        setLocationRelativeTo(parent);
        setResizable(false);
        getContentPane().setBackground(COLOR_OBSIDIAN_BG);

        initComponents();
        layoutComponents();
        setupEventHandlers();
        showEmailStep();
    }

    private void initComponents() {
        // ===== Step 1: Email Entry =====
        pnlEmailStep = new JPanel();
        pnlEmailStep.setLayout(new BoxLayout(pnlEmailStep, BoxLayout.Y_AXIS));
        pnlEmailStep.setBackground(COLOR_OBSIDIAN_BG);
        pnlEmailStep.setOpaque(false);
        pnlEmailStep.setBorder(BorderFactory.createEmptyBorder(20, 20, 20, 20));

        JLabel lblEmailTitle = new JLabel("RESET PASSWORD");
        lblEmailTitle.setFont(new Font("Segoe UI", Font.BOLD, 16));
        lblEmailTitle.setForeground(COLOR_TEXT_WHITE);
        lblEmailTitle.setAlignmentX(Component.CENTER_ALIGNMENT);

        JLabel lblEmailDesc = new JLabel("<html><div style='text-align: center;'>Enter your email address to receive a verification code.</div></html>");
        lblEmailDesc.setFont(new Font("Segoe UI", Font.PLAIN, 11));
        lblEmailDesc.setForeground(COLOR_TEXT_MUTED);
        lblEmailDesc.setAlignmentX(Component.CENTER_ALIGNMENT);

        lblEmailAlert = new JLabel();
        lblEmailAlert.setFont(new Font("Segoe UI", Font.PLAIN, 11));
        lblEmailAlert.setAlignmentX(Component.CENTER_ALIGNMENT);

        txtEmail = new JTextField();
        txtEmail.setMaximumSize(new Dimension(Integer.MAX_VALUE, 40));
        txtEmail.setFont(new Font("Segoe UI", Font.PLAIN, 12));
        txtEmail.setBackground(COLOR_CARD_SURFACE);
        txtEmail.setForeground(COLOR_TEXT_WHITE);
        txtEmail.setCaretColor(COLOR_TEXT_WHITE);
        txtEmail.setBorder(BorderFactory.createLineBorder(new Color(61, 82, 64), 1));

        btnEmailSubmit = new JButton("SEND CODE");
        btnEmailSubmit.setFont(new Font("Segoe UI", Font.BOLD, 12));
        btnEmailSubmit.setBackground(COLOR_TEXT_WHITE);
        btnEmailSubmit.setForeground(COLOR_OBSIDIAN_BG);
        btnEmailSubmit.setFocusPainted(false);
        btnEmailSubmit.setBorderPainted(false);
        btnEmailSubmit.setMaximumSize(new Dimension(Integer.MAX_VALUE, 42));

        pnlEmailStep.add(lblEmailTitle);
        pnlEmailStep.add(Box.createVerticalStrut(8));
        pnlEmailStep.add(lblEmailDesc);
        pnlEmailStep.add(Box.createVerticalStrut(14));
        pnlEmailStep.add(lblEmailAlert);
        pnlEmailStep.add(Box.createVerticalStrut(14));
        pnlEmailStep.add(txtEmail);
        pnlEmailStep.add(Box.createVerticalStrut(14));
        pnlEmailStep.add(btnEmailSubmit);

        // ===== Step 2: OTP Verification =====
        otpPanel = new OtpVerificationPanel();
        otpPanel.setBackground(COLOR_OBSIDIAN_BG);

        // ===== Step 3: New Password Entry =====
        pnlPasswordStep = new JPanel();
        pnlPasswordStep.setLayout(new BoxLayout(pnlPasswordStep, BoxLayout.Y_AXIS));
        pnlPasswordStep.setBackground(COLOR_OBSIDIAN_BG);
        pnlPasswordStep.setOpaque(false);
        pnlPasswordStep.setBorder(BorderFactory.createEmptyBorder(20, 20, 20, 20));

        JLabel lblPasswordTitle = new JLabel("CREATE NEW PASSWORD");
        lblPasswordTitle.setFont(new Font("Segoe UI", Font.BOLD, 16));
        lblPasswordTitle.setForeground(COLOR_TEXT_WHITE);
        lblPasswordTitle.setAlignmentX(Component.CENTER_ALIGNMENT);

        JLabel lblPasswordDesc = new JLabel("<html><div style='text-align: center;'>Enter a new password for your SafePay account.</div></html>");
        lblPasswordDesc.setFont(new Font("Segoe UI", Font.PLAIN, 11));
        lblPasswordDesc.setForeground(COLOR_TEXT_MUTED);
        lblPasswordDesc.setAlignmentX(Component.CENTER_ALIGNMENT);

        lblPasswordAlert = new JLabel();
        lblPasswordAlert.setFont(new Font("Segoe UI", Font.PLAIN, 11));
        lblPasswordAlert.setAlignmentX(Component.CENTER_ALIGNMENT);

        JLabel lblNewPassword = new JLabel("New Password");
        lblNewPassword.setFont(new Font("Segoe UI", Font.PLAIN, 11));
        lblNewPassword.setForeground(COLOR_TEXT_MUTED);

        txtNewPassword = new JPasswordField();
        txtNewPassword.setMaximumSize(new Dimension(Integer.MAX_VALUE, 40));
        txtNewPassword.setFont(new Font("Segoe UI", Font.PLAIN, 12));
        txtNewPassword.setBackground(COLOR_CARD_SURFACE);
        txtNewPassword.setForeground(COLOR_TEXT_WHITE);
        txtNewPassword.setCaretColor(COLOR_TEXT_WHITE);
        txtNewPassword.setBorder(BorderFactory.createLineBorder(new Color(61, 82, 64), 1));

        JLabel lblConfirmPassword = new JLabel("Confirm Password");
        lblConfirmPassword.setFont(new Font("Segoe UI", Font.PLAIN, 11));
        lblConfirmPassword.setForeground(COLOR_TEXT_MUTED);

        txtConfirmPassword = new JPasswordField();
        txtConfirmPassword.setMaximumSize(new Dimension(Integer.MAX_VALUE, 40));
        txtConfirmPassword.setFont(new Font("Segoe UI", Font.PLAIN, 12));
        txtConfirmPassword.setBackground(COLOR_CARD_SURFACE);
        txtConfirmPassword.setForeground(COLOR_TEXT_WHITE);
        txtConfirmPassword.setCaretColor(COLOR_TEXT_WHITE);
        txtConfirmPassword.setBorder(BorderFactory.createLineBorder(new Color(61, 82, 64), 1));

        btnResetPassword = new JButton("RESET PASSWORD");
        btnResetPassword.setFont(new Font("Segoe UI", Font.BOLD, 12));
        btnResetPassword.setBackground(COLOR_TEXT_WHITE);
        btnResetPassword.setForeground(COLOR_OBSIDIAN_BG);
        btnResetPassword.setFocusPainted(false);
        btnResetPassword.setBorderPainted(false);
        btnResetPassword.setMaximumSize(new Dimension(Integer.MAX_VALUE, 42));

        pnlPasswordStep.add(lblPasswordTitle);
        pnlPasswordStep.add(Box.createVerticalStrut(8));
        pnlPasswordStep.add(lblPasswordDesc);
        pnlPasswordStep.add(Box.createVerticalStrut(14));
        pnlPasswordStep.add(lblPasswordAlert);
        pnlPasswordStep.add(Box.createVerticalStrut(14));
        pnlPasswordStep.add(lblNewPassword);
        pnlPasswordStep.add(Box.createVerticalStrut(4));
        pnlPasswordStep.add(txtNewPassword);
        pnlPasswordStep.add(Box.createVerticalStrut(10));
        pnlPasswordStep.add(lblConfirmPassword);
        pnlPasswordStep.add(Box.createVerticalStrut(4));
        pnlPasswordStep.add(txtConfirmPassword);
        pnlPasswordStep.add(Box.createVerticalStrut(14));
        pnlPasswordStep.add(btnResetPassword);
    }

    private void layoutComponents() {
        JPanel mainPanel = new JPanel();
        mainPanel.setLayout(new BoxLayout(mainPanel, BoxLayout.Y_AXIS));
        mainPanel.setBackground(COLOR_OBSIDIAN_BG);

        mainPanel.add(pnlEmailStep);
        mainPanel.add(otpPanel);
        mainPanel.add(pnlPasswordStep);

        setContentPane(mainPanel);
    }

    private void setupEventHandlers() {
        btnEmailSubmit.addActionListener(e -> handleEmailSubmit());
        btnResetPassword.addActionListener(e -> handlePasswordSubmit());

        otpPanel.setOnOtpSubmit(otp -> handleOtpSubmit(otp));
        otpPanel.setOnResendClick(v -> handleOtpResend());
        otpPanel.setOnBackClick(v -> showEmailStep());
    }

    private void handleEmailSubmit() {
        String email = txtEmail.getText().trim();

        if (email.isEmpty()) {
            showEmailError("Please enter your email address.");
            return;
        }

        if (!isValidEmail(email)) {
            showEmailError("Please enter a valid email address.");
            return;
        }

        currentEmail = email;
        btnEmailSubmit.setEnabled(false);

        if (onInitiateReset != null) {
            onInitiateReset.accept(email);
        }
    }

    private void handleOtpSubmit(String otp) {
        currentOtp = otp;
        showPasswordStep();
    }

    private void handleOtpResend() {
        if (onResendOtp != null) {
            onResendOtp.accept(new ResendOtpRequest(currentEmail));
        }
    }

    private void handlePasswordSubmit() {
        String newPassword = new String(txtNewPassword.getPassword()).trim();
        String confirmPassword = new String(txtConfirmPassword.getPassword()).trim();

        if (newPassword.isEmpty()) {
            showPasswordError("Please enter a new password.");
            return;
        }

        if (newPassword.length() < 6) {
            showPasswordError("Password must be at least 6 characters.");
            return;
        }

        if (!newPassword.equals(confirmPassword)) {
            showPasswordError("Passwords do not match.");
            return;
        }

        btnResetPassword.setEnabled(false);

        if (onVerifyReset != null) {
            onVerifyReset.accept(new VerifyResetRequest(currentEmail, currentOtp, newPassword));
        }
    }

    // ===== Step Navigation =====

    private void showEmailStep() {
        currentStep = 1;
        pnlEmailStep.setVisible(true);
        otpPanel.setVisible(false);
        pnlPasswordStep.setVisible(false);
        txtEmail.requestFocus();
        btnEmailSubmit.setEnabled(true);
    }

    public void showOtpStep() {
        SwingUtilities.invokeLater(() -> {
            currentStep = 2;
            pnlEmailStep.setVisible(false);
            otpPanel.setVisible(true);
            pnlPasswordStep.setVisible(false);
            otpPanel.setEmail(currentEmail);
            otpPanel.clearOtpFields();
        });
    }

    private void showPasswordStep() {
        currentStep = 3;
        pnlEmailStep.setVisible(false);
        otpPanel.setVisible(false);
        pnlPasswordStep.setVisible(true);
        txtNewPassword.requestFocus();
        btnResetPassword.setEnabled(true);
    }

    // ===== Error Display =====

    private void showEmailError(String message) {
        SwingUtilities.invokeLater(() -> {
            lblEmailAlert.setText("<html><div style='color: #FECACA; background: rgb(64, 10, 15); border: 1px solid rgb(244, 63, 94); padding: 8px; border-radius: 4px; text-align: center;'>" +
                    message + "</div></html>");
            btnEmailSubmit.setEnabled(true);
        });
    }

    private void showPasswordError(String message) {
        SwingUtilities.invokeLater(() -> {
            lblPasswordAlert.setText("<html><div style='color: #FECACA; background: rgb(64, 10, 15); border: 1px solid rgb(244, 63, 94); padding: 8px; border-radius: 4px; text-align: center;'>" +
                    message + "</div></html>");
            btnResetPassword.setEnabled(true);
        });
    }

    public void showOtpError(String message) {
        otpPanel.showError(message);
    }

    public void showResetSuccess(String message) {
        SwingUtilities.invokeLater(() -> {
            lblPasswordAlert.setText("<html><div style='color: #A7F3D0; background: rgb(10, 35, 20); border: 1px solid rgb(16, 185, 129); padding: 8px; border-radius: 4px; text-align: center;'>" +
                    message + "</div></html>");
            new Timer().schedule(new TimerTask() {
                @Override
                public void run() {
                    SwingUtilities.invokeLater(() -> dispose());
                }
            }, 2000);
        });
    }

    // ===== Callback Setters =====

    public void setOnInitiateReset(Consumer<String> callback) {
        this.onInitiateReset = callback;
    }

    public void setOnResendOtp(Consumer<ResendOtpRequest> callback) {
        this.onResendOtp = callback;
    }

    public void setOnVerifyReset(Consumer<VerifyResetRequest> callback) {
        this.onVerifyReset = callback;
    }

    public void setOnCancel(Runnable callback) {
        this.onCancel = callback;
    }

    public void setOtpCooldown(int seconds) {
        otpPanel.setResendCooldown(seconds);
    }

    // ===== Utilities =====

    private boolean isValidEmail(String email) {
        return email.contains("@") && email.contains(".") && email.length() > 5;
    }

    // ===== Request/Response DTOs =====

    public static class ResendOtpRequest {
        public final String email;

        public ResendOtpRequest(String email) {
            this.email = email;
        }
    }

    public static class VerifyResetRequest {
        public final String email;
        public final String otp;
        public final String newPassword;

        public VerifyResetRequest(String email, String otp, String newPassword) {
            this.email = email;
            this.otp = otp;
            this.newPassword = newPassword;
        }
    }
}
