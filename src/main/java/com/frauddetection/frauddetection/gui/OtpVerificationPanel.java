package com.frauddetection.frauddetection.gui;

import java.awt.BasicStroke;
import java.awt.Color;
import java.awt.Component;
import java.awt.Dimension;
import java.awt.FlowLayout;
import java.awt.Font;
import java.awt.Graphics;
import java.awt.Graphics2D;
import java.awt.GridLayout;
import java.awt.RenderingHints;
import java.awt.event.ActionEvent;
import java.awt.event.FocusAdapter;
import java.awt.event.FocusEvent;
import java.awt.event.KeyAdapter;
import java.awt.event.KeyEvent;
import java.util.Timer;
import java.util.TimerTask;
import java.util.function.Consumer;

import javax.swing.BorderFactory;
import javax.swing.Box;
import javax.swing.BoxLayout;
import javax.swing.JButton;
import javax.swing.JLabel;
import javax.swing.JPanel;
import javax.swing.JTextField;
import javax.swing.SwingConstants;
import javax.swing.SwingUtilities;
import javax.swing.event.DocumentEvent;
import javax.swing.event.DocumentListener;

/**
 * OTP Verification Panel for SafePay Swing Application.
 *
 * Displays 6-digit OTP input with auto-focus advancement,
 * resend countdown, and error handling.
 */
public class OtpVerificationPanel extends JPanel {

    private static final Color COLOR_OBSIDIAN_BG = new Color(18, 41, 29);
    private static final Color COLOR_SURFACE_DARK = new Color(23, 47, 34);
    private static final Color COLOR_CARD_SURFACE = new Color(31, 61, 43);
    private static final Color COLOR_CARD_BORDER = new Color(61, 82, 64);
    private static final Color COLOR_TEXT_WHITE = new Color(245, 240, 230);
    private static final Color COLOR_TEXT_MUTED = new Color(169, 170, 157);
    private static final Color COLOR_ALERT_ERR_BG = new Color(40, 10, 15);
    private static final Color COLOR_ALERT_ERR_BORDER = new Color(244, 63, 94);
    private static final Color COLOR_ALERT_ERR_TEXT = new Color(254, 202, 202);
    private static final Color COLOR_ALERT_SUCC_BG = new Color(10, 35, 20);
    private static final Color COLOR_ALERT_SUCC_BORDER = new Color(16, 185, 129);
    private static final Color COLOR_ALERT_SUCC_TEXT = new Color(167, 243, 208);
    private static final Color COLOR_BUTTON_DISABLED = new Color(169, 170, 157);

    private final JTextField[] otpFields = new JTextField[6];
    private final JLabel lblEmail = new JLabel();
    private final JLabel lblAlert = new JLabel();
    private final JButton btnVerify = new JButton("VERIFY CODE");
    private final JButton btnResend = new JButton("RESEND CODE");
    private final JLabel lblCountdown = new JLabel();
    private final JButton btnBack = new JButton("← BACK");

    private Consumer<String> onOtpSubmit;
    private Consumer<Void> onResendClick;
    private Consumer<Void> onBackClick;
    private boolean isResending = false;
    private int resendCooldownSeconds = 0;
    private Timer countdownTimer;

    public OtpVerificationPanel() {
        setLayout(new BoxLayout(this, BoxLayout.Y_AXIS));
        setOpaque(false);
        setBorder(BorderFactory.createEmptyBorder(28, 36, 24, 36));

        initComponents();
        layoutComponents();
        setupEventHandlers();
    }

    private void initComponents() {
        // Header: Email confirmation
        lblEmail.setFont(new Font("Segoe UI", Font.PLAIN, 12));
        lblEmail.setForeground(COLOR_TEXT_MUTED);
        lblEmail.setAlignmentX(Component.CENTER_ALIGNMENT);

        // Alert Label
        lblAlert.setFont(new Font("Segoe UI", Font.PLAIN, 11));
        lblAlert.setAlignmentX(Component.CENTER_ALIGNMENT);
        lblAlert.setMaximumSize(new Dimension(Integer.MAX_VALUE, 50));

        // OTP Input Fields (6 digits)
        for (int i = 0; i < 6; i++) {
            otpFields[i] = new JTextField();
            otpFields[i].setFont(new Font("Courier New", Font.BOLD, 24));
            otpFields[i].setHorizontalAlignment(SwingConstants.CENTER);
            otpFields[i].setMaximumSize(new Dimension(50, 50));
            otpFields[i].setPreferredSize(new Dimension(50, 50));
            otpFields[i].setText("");
            final int index = i;

            otpFields[i].addKeyListener(new KeyAdapter() {
                @Override
                public void keyTyped(KeyEvent e) {
                    if (!Character.isDigit(e.getKeyChar())) {
                        e.consume();
                        return;
                    }
                    if (otpFields[index].getText().length() >= 1) {
                        e.consume();
                        return;
                    }
                }

                @Override
                public void keyReleased(KeyEvent e) {
                    if (otpFields[index].getText().length() == 1) {
                        if (index < 5) {
                            otpFields[index + 1].requestFocus();
                        } else {
                            btnVerify.requestFocus();
                        }
                    } else if (e.getKeyCode() == KeyEvent.VK_BACK_SPACE && index > 0) {
                        otpFields[index - 1].requestFocus();
                    }
                }
            });

            otpFields[i].addFocusListener(new FocusAdapter() {
                @Override
                public void focusGained(FocusEvent e) {
                    otpFields[index].selectAll();
                }
            });

            otpFields[i].getDocument().addDocumentListener(new DocumentListener() {
                @Override
                public void insertUpdate(DocumentEvent e) {
                    updateButtonState();
                }

                @Override
                public void removeUpdate(DocumentEvent e) {
                    updateButtonState();
                }

                @Override
                public void changedUpdate(DocumentEvent e) {
                    updateButtonState();
                }
            });
        }

        // Verify Button
        btnVerify.setFont(new Font("Segoe UI", Font.BOLD, 12));
        btnVerify.setBackground(COLOR_TEXT_WHITE);
        btnVerify.setForeground(COLOR_OBSIDIAN_BG);
        btnVerify.setFocusPainted(false);
        btnVerify.setBorderPainted(false);
        btnVerify.setMaximumSize(new Dimension(Integer.MAX_VALUE, 42));
        btnVerify.setEnabled(false);

        // Resend Button
        btnResend.setFont(new Font("Segoe UI", Font.PLAIN, 11));
        btnResend.setBackground(COLOR_CARD_SURFACE);
        btnResend.setForeground(COLOR_TEXT_WHITE);
        btnResend.setFocusPainted(false);
        btnResend.setBorderPainted(false);
        btnResend.setMaximumSize(new Dimension(Integer.MAX_VALUE, 32));

        // Countdown Label
        lblCountdown.setFont(new Font("Segoe UI", Font.PLAIN, 11));
        lblCountdown.setForeground(COLOR_TEXT_MUTED);
        lblCountdown.setAlignmentX(Component.CENTER_ALIGNMENT);

        // Back Button
        btnBack.setFont(new Font("Segoe UI", Font.PLAIN, 11));
        btnBack.setBackground(COLOR_SURFACE_DARK);
        btnBack.setForeground(COLOR_TEXT_MUTED);
        btnBack.setFocusPainted(false);
        btnBack.setBorderPainted(false);
        btnBack.setMaximumSize(new Dimension(Integer.MAX_VALUE, 32));
    }

    private void layoutComponents() {
        add(Box.createVerticalStrut(12));

        JLabel lblTitle = new JLabel("VERIFY YOUR EMAIL");
        lblTitle.setFont(new Font("Segoe UI", Font.BOLD, 14));
        lblTitle.setForeground(COLOR_TEXT_WHITE);
        lblTitle.setAlignmentX(Component.CENTER_ALIGNMENT);
        add(lblTitle);

        add(Box.createVerticalStrut(8));
        lblEmail.setText("Enter the 6-digit code sent to your email");
        add(lblEmail);

        add(Box.createVerticalStrut(14));
        add(lblAlert);

        add(Box.createVerticalStrut(14));

        // OTP Fields Layout
        JPanel otpPanel = new JPanel(new FlowLayout(FlowLayout.CENTER, 8, 0));
        otpPanel.setOpaque(false);
        otpPanel.setMaximumSize(new Dimension(Integer.MAX_VALUE, 60));
        for (JTextField field : otpFields) {
            otpPanel.add(createOtpFieldPanel(field));
        }
        add(otpPanel);

        add(Box.createVerticalStrut(20));

        // Verify Button
        add(btnVerify);

        add(Box.createVerticalStrut(10));

        // Resend Container
        JPanel resendPanel = new JPanel();
        resendPanel.setLayout(new BoxLayout(resendPanel, BoxLayout.Y_AXIS));
        resendPanel.setOpaque(false);
        resendPanel.setMaximumSize(new Dimension(Integer.MAX_VALUE, 60));

        lblCountdown.setText("");
        resendPanel.add(lblCountdown);
        add(Box.createVerticalStrut(2));
        resendPanel.add(btnResend);
        add(resendPanel);

        add(Box.createVerticalStrut(10));

        // Back Button
        add(btnBack);
    }

    private JPanel createOtpFieldPanel(JTextField field) {
        JPanel panel = new JPanel() {
            @Override
            protected void paintComponent(Graphics g) {
                super.paintComponent(g);
                Graphics2D g2 = (Graphics2D) g.create();
                g2.setRenderingHint(RenderingHints.KEY_ANTIALIASING, RenderingHints.VALUE_ANTIALIAS_ON);

                int w = getWidth();
                int h = getHeight();

                // Border
                g2.setColor(field.hasFocus() ? COLOR_TEXT_WHITE : COLOR_CARD_BORDER);
                g2.setStroke(new BasicStroke(1.5f));
                g2.drawRoundRect(2, 2, w - 4, h - 4, 8, 8);

                // Background
                g2.setColor(COLOR_SURFACE_DARK);
                g2.fillRoundRect(2, 2, w - 4, h - 4, 8, 8);

                g2.dispose();
            }
        };
        panel.setLayout(new FlowLayout(FlowLayout.CENTER, 0, 0));
        panel.setOpaque(false);
        panel.setPreferredSize(new Dimension(60, 60));
        panel.add(field);
        return panel;
    }

    private void setupEventHandlers() {
        btnVerify.addActionListener(e -> submitOtp());
        btnResend.addActionListener(e -> resendOtp());
        btnBack.addActionListener(e -> goBack());
    }

    public void setEmail(String email) {
        lblEmail.setText("Enter the 6-digit code sent to " + email);
    }

    public void setOnOtpSubmit(Consumer<String> callback) {
        this.onOtpSubmit = callback;
    }

    public void setOnResendClick(Consumer<Void> callback) {
        this.onResendClick = callback;
    }

    public void setOnBackClick(Consumer<Void> callback) {
        this.onBackClick = callback;
    }

    private void submitOtp() {
        StringBuilder otp = new StringBuilder();
        for (JTextField field : otpFields) {
            otp.append(field.getText());
        }

        if (otp.length() == 6 && onOtpSubmit != null) {
            clearAlert();
            btnVerify.setEnabled(false);
            onOtpSubmit.accept(otp.toString());
        }
    }

    private void resendOtp() {
        if (onResendClick != null && resendCooldownSeconds == 0) {
            clearAlert();
            isResending = true;
            btnResend.setEnabled(false);
            clearOtpFields();
            onResendClick.accept(null);
        }
    }

    private void goBack() {
        if (onBackClick != null) {
            clearOtpFields();
            clearAlert();
            stopCountdown();
            onBackClick.accept(null);
        }
    }

    public void showError(String message) {
        SwingUtilities.invokeLater(() -> {
            lblAlert.setText("<html><div style='color: #FECACA; background: rgb(64, 10, 15); border: 1px solid rgb(244, 63, 94); padding: 8px; border-radius: 4px;'>" +
                    message + "</div></html>");
            clearOtpFields();
            btnVerify.setEnabled(false);
        });
    }

    public void showSuccess(String message) {
        SwingUtilities.invokeLater(() -> {
            lblAlert.setText("<html><div style='color: #A7F3D0; background: rgb(10, 35, 20); border: 1px solid rgb(16, 185, 129); padding: 8px; border-radius: 4px;'>" +
                    message + "</div></html>");
        });
    }

    public void setResendCooldown(int seconds) {
        SwingUtilities.invokeLater(() -> {
            resendCooldownSeconds = seconds;
            startCountdown();
        });
    }

    private void startCountdown() {
        stopCountdown();

        if (resendCooldownSeconds <= 0) {
            lblCountdown.setText("");
            btnResend.setEnabled(true);
            return;
        }

        btnResend.setEnabled(false);
        countdownTimer = new Timer();
        countdownTimer.scheduleAtFixedRate(new TimerTask() {
            @Override
            public void run() {
                SwingUtilities.invokeLater(() -> {
                    resendCooldownSeconds--;
                    if (resendCooldownSeconds > 0) {
                        lblCountdown.setText("Request new code in " + resendCooldownSeconds + "s");
                    } else {
                        stopCountdown();
                        lblCountdown.setText("");
                        btnResend.setEnabled(true);
                    }
                });
            }
        }, 1000, 1000);
    }

    private void stopCountdown() {
        if (countdownTimer != null) {
            countdownTimer.cancel();
            countdownTimer = null;
        }
    }

    public void clearOtpFields() {
        for (JTextField field : otpFields) {
            field.setText("");
        }
        otpFields[0].requestFocus();
    }

    private void clearAlert() {
        lblAlert.setText("");
    }

    private void updateButtonState() {
        boolean allFilled = true;
        for (JTextField field : otpFields) {
            if (field.getText().length() != 1) {
                allFilled = false;
                break;
            }
        }
        btnVerify.setEnabled(allFilled && resendCooldownSeconds == 0);
    }

    public void setEnabled(boolean enabled) {
        super.setEnabled(enabled);
        for (JTextField field : otpFields) {
            field.setEnabled(enabled);
        }
        btnVerify.setEnabled(enabled && isOtpComplete());
        btnResend.setEnabled(enabled && resendCooldownSeconds == 0);
        btnBack.setEnabled(enabled);
    }

    private boolean isOtpComplete() {
        for (JTextField field : otpFields) {
            if (field.getText().length() != 1) {
                return false;
            }
        }
        return true;
    }
}
