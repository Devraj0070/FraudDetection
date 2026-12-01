package com.frauddetection.frauddetection.gui;

import java.awt.BasicStroke;
import java.awt.BorderLayout;
import java.awt.CardLayout;
import java.awt.Color;
import java.awt.Component;
import java.awt.Cursor;
import java.awt.Dimension;
import java.awt.FlowLayout;
import java.awt.Font;
import java.awt.GradientPaint;
import java.awt.Graphics;
import java.awt.Graphics2D;
import java.awt.GridLayout;
import java.awt.RenderingHints;
import java.awt.event.FocusAdapter;
import java.awt.event.FocusEvent;
import java.awt.event.MouseAdapter;
import java.awt.event.MouseEvent;
import java.awt.event.WindowAdapter;
import java.awt.event.WindowEvent;
import java.util.ArrayList;
import java.util.List;
import java.util.Random;
import java.util.function.Consumer;
import javax.swing.BorderFactory;
import javax.swing.Box;
import javax.swing.BoxLayout;
import javax.swing.JButton;
import javax.swing.JFrame;
import javax.swing.JLabel;
import javax.swing.JPanel;
import javax.swing.JPasswordField;
import javax.swing.JTextField;
import javax.swing.SwingConstants;
import javax.swing.SwingWorker;
import javax.swing.Timer;

import com.frauddetection.frauddetection.client.ApiClientException;
import com.frauddetection.frauddetection.client.SafePayApiClient;
import com.frauddetection.frauddetection.dto.AuthResponse;
import com.frauddetection.frauddetection.dto.OtpResponse;

/**
 * Premium Java Swing Desktop Authentication Window (Login & Registration) for SafePay.
 *
 * Implements the SafePay Unified Fintech Design Language:
 * - Canvas: Deep Carbon Obsidian (#0B0C10) with subtle ambient particle drift.
 * - Left Stage: BrandPane featuring the SafePay identity and account navigation.
 * - Right Stage: Responsive glassmorphic container with crisp high-contrast actions,
 *   styled inputs and toggleable password visibility.
 */
public class AuthFrame extends BaseAppFrame {

    private static final String CARD_LOGIN = "CARD_LOGIN";
    private static final String CARD_REGISTER = "CARD_REGISTER";
    private static final String CARD_OTP_LOGIN = "CARD_OTP_LOGIN";
    private static final String CARD_OTP_REGISTRATION = "CARD_OTP_REGISTRATION";

    // Design Tokens
    public static final Color COLOR_OBSIDIAN_BG = new Color(18, 41, 29);       // #0B0C10
    public static final Color COLOR_SURFACE_DARK = new Color(23, 47, 34);      // #111319
    public static final Color COLOR_CARD_SURFACE = new Color(31, 61, 43);      // #161921
    public static final Color COLOR_CARD_BORDER = new Color(61, 82, 64);       // #262A36
    public static final Color COLOR_LIME_PRIMARY = new Color(245, 240, 230);   // #F8FAFC High-contrast white CTA
    public static final Color COLOR_LIME_HOVER = new Color(245, 240, 230);     // Warm off-white hover
    public static final Color COLOR_TEXT_WHITE = new Color(245, 240, 230);
    public static final Color COLOR_TEXT_MUTED = new Color(169, 170, 157);     // #9CA3AF

    // Backward compatibility aliases
    public static final Color COLOR_CANVAS_PINK = COLOR_OBSIDIAN_BG;
    public static final Color COLOR_CANVAS_PURPLE = COLOR_OBSIDIAN_BG;
    public static final Color COLOR_BLUE_PRIMARY = COLOR_LIME_PRIMARY;
    public static final Color COLOR_BLUE_HOVER = COLOR_LIME_HOVER;
    public static final Color COLOR_BG_PANEL = COLOR_CARD_SURFACE;
    public static final Color COLOR_TEXT_MAIN = COLOR_TEXT_WHITE;
    public static final Color COLOR_BORDER_INPUT = COLOR_CARD_BORDER;
    public static final Color COLOR_INPUT_BG = COLOR_SURFACE_DARK;

    public static final Color COLOR_ALERT_ERR_BG = new Color(40, 10, 15);
    public static final Color COLOR_ALERT_ERR_BORDER = new Color(244, 63, 94);
    public static final Color COLOR_ALERT_ERR_TEXT = new Color(254, 202, 202);
    public static final Color COLOR_ALERT_SUCC_BG = new Color(10, 35, 20);
    public static final Color COLOR_ALERT_SUCC_BORDER = new Color(16, 185, 129);
    public static final Color COLOR_ALERT_SUCC_TEXT = new Color(167, 243, 208);

    private final SafePayApiClient apiClient;
    private final Consumer<AuthResponse> onLoginSuccess;

    // Card Layout Container
    private final CardLayout cardLayout = new CardLayout();
    private final JPanel cardsPanel = new JPanel(cardLayout);

    // 3D Card & Brand Pane
    private final BrandPane brandPane = new BrandPane();
    private final ParticleCanvas ambientCanvas = new ParticleCanvas();

    // Login Form Components
    private final JTextField txtLoginUsername = createStyledTextField("Username or Email");
    private final JPasswordField txtLoginPassword = createStyledPasswordField();
    private final JButton btnToggleLoginPass = createEyeToggleButton();
    private final JButton btnLoginSubmit = createPillActionButton("SIGN IN");
    private final JLabel lblLoginAlert = createAlertLabel();

    // Register Form Components
    private final JTextField txtRegUsername = createStyledTextField("Choose a username");
    private final JTextField txtRegEmail = createStyledTextField("your.email@example.com");
    private final JPasswordField txtRegPassword = createStyledPasswordField();
    private final JPasswordField txtRegConfirmPassword = createStyledPasswordField();
    private final JButton btnToggleRegPass = createEyeToggleButton();
    private final JButton btnToggleRegConfirmPass = createEyeToggleButton();
    private final JButton btnRegSubmit = createPillActionButton("CREATE ACCOUNT");
    private final JLabel lblRegAlert = createAlertLabel();

    // OTP Verification Components
    private OtpVerificationPanel otpLoginPanel;
    private OtpVerificationPanel otpRegisterPanel;

    // State for OTP flows
    private String currentUsername;
    private String currentEmail;
    private String currentPassword;
    private String currentRegisterPassword;

    // Password Reset Dialog
    private PasswordResetDialog passwordResetDialog;

    public AuthFrame(SafePayApiClient apiClient, Consumer<AuthResponse> onLoginSuccess) {
        super("SafePay — AI-Powered Fraud Detection System");
        this.apiClient = apiClient != null ? apiClient : new SafePayApiClient();
        this.onLoginSuccess = onLoginSuccess;

        setSize(1040, 700);
        setMinimumSize(new Dimension(920, 600));
        setLocationRelativeTo(null);
        setDefaultCloseOperation(JFrame.EXIT_ON_CLOSE);

        initUI();
    }

    public AuthFrame() {
        this(new SafePayApiClient(), null);
    }

        public void showRegisterCard() {
        cardLayout.show(cardsPanel, CARD_REGISTER);
    }

    public void showLoginCard() {
        cardLayout.show(cardsPanel, CARD_LOGIN);
    }

    public BrandPane getBrandPane() {
        return brandPane;
    }

    public void stopAnimationTimer() {
        ambientCanvas.stop();
    }

    private void initUI() {
        setLayout(new BorderLayout());

        ambientCanvas.setLayout(new BorderLayout());
        ambientCanvas.setBorder(BorderFactory.createEmptyBorder(20, 24, 20, 24));

        // Responsive Split Frame Container
        JPanel mainContainer = new JPanel(new GridLayout(1, 2, 1, 0)) {
            @Override
            protected void paintComponent(Graphics g) {
                super.paintComponent(g);
                Graphics2D g2 = (Graphics2D) g.create();
                g2.setRenderingHint(RenderingHints.KEY_ANTIALIASING, RenderingHints.VALUE_ANTIALIAS_ON);

                int w = getWidth();
                int h = getHeight();

                // Drop shadow
                g2.setColor(new Color(0, 0, 0, 180));
                g2.fillRoundRect(4, 4, w - 8, h - 8, 20, 20);

                // Container body
                g2.setColor(COLOR_CARD_SURFACE);
                g2.fillRoundRect(0, 0, w - 1, h - 1, 20, 20);

                // Perimeter Border
                g2.setColor(COLOR_CARD_BORDER);
                g2.setStroke(new BasicStroke(1.2f));
                g2.drawRoundRect(0, 0, w - 1, h - 1, 20, 20);

                // Vertical Divider between stages
                g2.drawLine(w / 2, 0, w / 2, h);

                g2.dispose();
            }
        };
        mainContainer.setOpaque(false);

        // --- LEFT PANE: BrandPane ---
        mainContainer.add(brandPane);

        // --- RIGHT PANE: Form Switcher (Login / Register / OTP) ---
        cardsPanel.setOpaque(false);
        cardsPanel.add(buildLoginCard(), CARD_LOGIN);
        cardsPanel.add(buildRegisterCard(), CARD_REGISTER);

        // Initialize OTP panels
        otpLoginPanel = new OtpVerificationPanel();
        otpRegisterPanel = new OtpVerificationPanel();
        cardsPanel.add(otpLoginPanel, CARD_OTP_LOGIN);
        cardsPanel.add(otpRegisterPanel, CARD_OTP_REGISTRATION);

        mainContainer.add(cardsPanel);

        ambientCanvas.add(mainContainer, BorderLayout.CENTER);
        add(ambientCanvas, BorderLayout.CENTER);

        addWindowListener(new WindowAdapter() {
            @Override
            public void windowClosing(WindowEvent e) {
                stopAnimationTimer();
            }
        });

    }

    private JPanel buildLoginCard() {
        JPanel form = new JPanel();
        form.setLayout(new BoxLayout(form, BoxLayout.Y_AXIS));
        form.setOpaque(false);
        form.setBorder(BorderFactory.createEmptyBorder(28, 36, 24, 36));

        // Segmented Switcher (SIGN IN | REGISTER)
        form.add(buildSegmentedSwitcher(true));
        form.add(Box.createVerticalStrut(14));

        JLabel accountHint = new JLabel("<html><div style='text-align:center;width:340px'>Sign in with your SafePay account details</div></html>");
        accountHint.setFont(new Font("Segoe UI", Font.PLAIN, 12));
        accountHint.setForeground(COLOR_TEXT_MUTED);
        accountHint.setAlignmentX(Component.CENTER_ALIGNMENT);
        form.add(accountHint);
        form.add(Box.createVerticalStrut(14));

        // Alert Banner
        form.add(lblLoginAlert);
        form.add(Box.createVerticalStrut(8));

        // Username Field
        JLabel lblUser = new JLabel("ACCOUNT IDENTIFIER");
        lblUser.setFont(new Font("Segoe UI", Font.BOLD, 10));
        lblUser.setForeground(COLOR_TEXT_MUTED);
        lblUser.setAlignmentX(Component.CENTER_ALIGNMENT);
        form.add(lblUser);
        form.add(Box.createVerticalStrut(4));
        txtLoginUsername.setAlignmentX(Component.CENTER_ALIGNMENT);
        form.add(txtLoginUsername);
        form.add(Box.createVerticalStrut(12));

        // Password Field
        JLabel lblPass = new JLabel("PASSWORD");
        lblPass.setFont(new Font("Segoe UI", Font.BOLD, 10));
        lblPass.setForeground(COLOR_TEXT_MUTED);
        lblPass.setAlignmentX(Component.CENTER_ALIGNMENT);
        form.add(lblPass);
        form.add(Box.createVerticalStrut(4));

        JPanel passRow = new JPanel(new BorderLayout(8, 0));
        passRow.setOpaque(false);
        passRow.setMaximumSize(new Dimension(Integer.MAX_VALUE, 38));
        passRow.setAlignmentX(Component.CENTER_ALIGNMENT);
        passRow.add(txtLoginPassword, BorderLayout.CENTER);
        passRow.add(btnToggleLoginPass, BorderLayout.EAST);
        form.add(passRow);
        form.add(Box.createVerticalStrut(18));

        // Submit Action Button
        btnLoginSubmit.setAlignmentX(Component.CENTER_ALIGNMENT);
        form.add(btnLoginSubmit);
        btnLoginSubmit.addActionListener(e -> executeLogin());
        form.add(Box.createVerticalStrut(14));

        // Forgot Password Link
        JLabel lblForgot = new JLabel("Forgot password?   ");
        lblForgot.setPreferredSize(new Dimension(240, 22));
        lblForgot.setFont(new Font("Segoe UI", Font.PLAIN, 11));
        lblForgot.setForeground(COLOR_TEXT_MUTED);
        lblForgot.setCursor(Cursor.getPredefinedCursor(Cursor.HAND_CURSOR));
        lblForgot.addMouseListener(new MouseAdapter() {
            @Override
            public void mouseClicked(MouseEvent e) {
                showPasswordResetDialog();
            }
            @Override
            public void mouseEntered(MouseEvent e) {
                lblForgot.setForeground(Color.WHITE);
            }
            @Override
            public void mouseExited(MouseEvent e) {
                lblForgot.setForeground(COLOR_TEXT_MUTED);
            }
        });
        lblForgot.setAlignmentX(Component.CENTER_ALIGNMENT);
        form.add(lblForgot);
        form.add(Box.createVerticalStrut(8));

        // Switch to Register Link
        JLabel lblSwitch = new JLabel("New to SafePay? Sign up   ");
        lblSwitch.setPreferredSize(new Dimension(240, 22));
        lblSwitch.setFont(new Font("Segoe UI", Font.PLAIN, 11));
        lblSwitch.setForeground(COLOR_TEXT_MUTED);
        lblSwitch.setCursor(Cursor.getPredefinedCursor(Cursor.HAND_CURSOR));
        lblSwitch.addMouseListener(new MouseAdapter() {
            @Override
            public void mouseClicked(MouseEvent e) {
                cardLayout.show(cardsPanel, CARD_REGISTER);
            }
            @Override
            public void mouseEntered(MouseEvent e) {
                lblSwitch.setForeground(Color.WHITE);
            }
            @Override
            public void mouseExited(MouseEvent e) {
                lblSwitch.setForeground(COLOR_TEXT_MUTED);
            }
        });

        lblSwitch.setAlignmentX(Component.CENTER_ALIGNMENT);
        form.add(lblSwitch);

        return form;
    }

    private JPanel buildRegisterCard() {
        JPanel form = new JPanel();
        form.setLayout(new BoxLayout(form, BoxLayout.Y_AXIS));
        form.setOpaque(false);
        form.setBorder(BorderFactory.createEmptyBorder(24, 36, 20, 36));

        // Segmented Switcher (SIGN IN | REGISTER)
        form.add(buildSegmentedSwitcher(false));
        form.add(Box.createVerticalStrut(12));

        // Alert Banner
        form.add(lblRegAlert);
        form.add(Box.createVerticalStrut(6));

        // Desired Username
        JLabel lblUser = new JLabel("DESIRED USERNAME");
        lblUser.setFont(new Font("Segoe UI", Font.BOLD, 10));
        lblUser.setForeground(COLOR_TEXT_MUTED);
        form.add(lblUser);
        form.add(Box.createVerticalStrut(3));
        form.add(txtRegUsername);
        form.add(Box.createVerticalStrut(8));

        // Email Address
        JLabel lblEmail = new JLabel("EMAIL ADDRESS");
        lblEmail.setFont(new Font("Segoe UI", Font.BOLD, 10));
        lblEmail.setForeground(COLOR_TEXT_MUTED);
        form.add(lblEmail);
        form.add(Box.createVerticalStrut(3));
        form.add(txtRegEmail);
        form.add(Box.createVerticalStrut(8));

        // Password
        JLabel lblPass = new JLabel("PASSWORD (MIN 6 CHARACTERS)");
        lblPass.setFont(new Font("Segoe UI", Font.BOLD, 10));
        lblPass.setForeground(COLOR_TEXT_MUTED);
        form.add(lblPass);
        form.add(Box.createVerticalStrut(3));

        JPanel passRow1 = new JPanel(new BorderLayout(8, 0));
        passRow1.setOpaque(false);
        passRow1.setMaximumSize(new Dimension(Integer.MAX_VALUE, 36));
        passRow1.add(txtRegPassword, BorderLayout.CENTER);
        passRow1.add(btnToggleRegPass, BorderLayout.EAST);
        form.add(passRow1);
        form.add(Box.createVerticalStrut(8));

        // Confirm Password
        JLabel lblConfirm = new JLabel("CONFIRM PASSWORD");
        lblConfirm.setFont(new Font("Segoe UI", Font.BOLD, 10));
        lblConfirm.setForeground(COLOR_TEXT_MUTED);
        form.add(lblConfirm);
        form.add(Box.createVerticalStrut(3));

        JPanel passRow2 = new JPanel(new BorderLayout(8, 0));
        passRow2.setOpaque(false);
        passRow2.setMaximumSize(new Dimension(Integer.MAX_VALUE, 36));
        passRow2.add(txtRegConfirmPassword, BorderLayout.CENTER);
        passRow2.add(btnToggleRegConfirmPass, BorderLayout.EAST);
        form.add(passRow2);
        form.add(Box.createVerticalStrut(14));

        // Submit Action Button
        form.add(btnRegSubmit);
        btnRegSubmit.addActionListener(e -> executeRegistration());
        form.add(Box.createVerticalStrut(10));

        // Switch to Login Link
        JLabel lblSwitch = new JLabel("Already registered? Sign in   ");
        lblSwitch.setFont(new Font("Segoe UI", Font.PLAIN, 11));
        lblSwitch.setForeground(COLOR_TEXT_MUTED);
        lblSwitch.setAlignmentX(0.5f);
        lblSwitch.setCursor(Cursor.getPredefinedCursor(Cursor.HAND_CURSOR));
        lblSwitch.addMouseListener(new MouseAdapter() {
            @Override
            public void mouseClicked(MouseEvent e) {
                cardLayout.show(cardsPanel, CARD_LOGIN);
            }
            @Override
            public void mouseEntered(MouseEvent e) {
                lblSwitch.setForeground(Color.WHITE);
            }
            @Override
            public void mouseExited(MouseEvent e) {
                lblSwitch.setForeground(COLOR_TEXT_MUTED);
            }
        });
        form.add(lblSwitch);

        return form;
    }

    private JPanel buildSegmentedSwitcher(boolean isLoginActive) {
        JPanel switcher = new JPanel(new FlowLayout(FlowLayout.CENTER, 24, 0));
        switcher.setOpaque(false);
        switcher.setMaximumSize(new Dimension(Integer.MAX_VALUE, 30));
        switcher.setAlignmentX(Component.CENTER_ALIGNMENT);

        JLabel btnLogin = new JLabel("SIGN IN");
        btnLogin.setFont(new Font("Segoe UI", Font.BOLD, 12));
        btnLogin.setForeground(isLoginActive ? Color.WHITE : COLOR_TEXT_MUTED);
        btnLogin.setCursor(Cursor.getPredefinedCursor(Cursor.HAND_CURSOR));
        btnLogin.addMouseListener(new MouseAdapter() {
            @Override
            public void mouseClicked(MouseEvent e) {
                cardLayout.show(cardsPanel, CARD_LOGIN);
            }
        });

        JLabel btnRegister = new JLabel("REGISTER");
        btnRegister.setFont(new Font("Segoe UI", Font.BOLD, 12));
        btnRegister.setForeground(!isLoginActive ? Color.WHITE : COLOR_TEXT_MUTED);
        btnRegister.setCursor(Cursor.getPredefinedCursor(Cursor.HAND_CURSOR));
        btnRegister.addMouseListener(new MouseAdapter() {
            @Override
            public void mouseClicked(MouseEvent e) {
                cardLayout.show(cardsPanel, CARD_REGISTER);
            }
        });

        switcher.add(btnLogin);
        switcher.add(btnRegister);
        return switcher;
    }

    private JTextField createStyledTextField(String placeholder) {
        JTextField tf = new JTextField(placeholder) {
            private boolean showingPlaceholder = true;

            {
                setForeground(COLOR_TEXT_MUTED);
                addFocusListener(new FocusAdapter() {
                    @Override
                    public void focusGained(FocusEvent e) {
                        if (showingPlaceholder) {
                            setText("");
                            setForeground(COLOR_TEXT_WHITE);
                            showingPlaceholder = false;
                        }
                    }

                    @Override
                    public void focusLost(FocusEvent e) {
                        if (getText().trim().isEmpty()) {
                            setText(placeholder);
                            setForeground(COLOR_TEXT_MUTED);
                            showingPlaceholder = true;
                        }
                    }
                });
            }

            @Override
            protected void paintComponent(Graphics g) {
                Graphics2D g2 = (Graphics2D) g.create();
                g2.setRenderingHint(RenderingHints.KEY_ANTIALIASING, RenderingHints.VALUE_ANTIALIAS_ON);

                g2.setColor(COLOR_INPUT_BG);
                g2.fillRoundRect(0, 0, getWidth(), getHeight(), 10, 10);

                boolean focused = hasFocus();
                g2.setColor(focused ? new Color(183, 161, 232) : COLOR_CARD_BORDER);
                g2.setStroke(new BasicStroke(focused ? 1.5f : 1.0f));
                g2.drawRoundRect(0, 0, getWidth() - 1, getHeight() - 1, 10, 10);

                g2.dispose();
                super.paintComponent(g);
            }
        };
        tf.setFont(new Font("Consolas", Font.PLAIN, 12));
        tf.setCaretColor(Color.WHITE);
        tf.setOpaque(false);
        tf.setBorder(BorderFactory.createEmptyBorder(8, 12, 8, 12));
        tf.setMaximumSize(new Dimension(Integer.MAX_VALUE, 38));
        return tf;
    }

    private JPasswordField createStyledPasswordField() {
        JPasswordField pf = new JPasswordField() {
            @Override
            protected void paintComponent(Graphics g) {
                Graphics2D g2 = (Graphics2D) g.create();
                g2.setRenderingHint(RenderingHints.KEY_ANTIALIASING, RenderingHints.VALUE_ANTIALIAS_ON);

                g2.setColor(COLOR_INPUT_BG);
                g2.fillRoundRect(0, 0, getWidth(), getHeight(), 10, 10);

                boolean focused = hasFocus();
                g2.setColor(focused ? new Color(183, 161, 232) : COLOR_CARD_BORDER);
                g2.setStroke(new BasicStroke(focused ? 1.5f : 1.0f));
                g2.drawRoundRect(0, 0, getWidth() - 1, getHeight() - 1, 10, 10);

                g2.dispose();
                super.paintComponent(g);
            }
        };
        pf.setFont(new Font("Consolas", Font.PLAIN, 12));
        pf.setForeground(Color.WHITE);
        pf.setCaretColor(Color.WHITE);
        pf.setOpaque(false);
        pf.setBorder(BorderFactory.createEmptyBorder(8, 12, 8, 12));
        pf.setMaximumSize(new Dimension(Integer.MAX_VALUE, 38));
        return pf;
    }

    private JButton createEyeToggleButton() {
        JButton btn = new JButton("Show") {
            @Override
            protected void paintComponent(Graphics g) {
                Graphics2D g2 = (Graphics2D) g.create();
                g2.setRenderingHint(RenderingHints.KEY_ANTIALIASING, RenderingHints.VALUE_ANTIALIAS_ON);
                g2.setColor(new Color(24, 27, 36));
                g2.fillRoundRect(0, 0, getWidth(), getHeight(), 8, 8);
                g2.setColor(COLOR_CARD_BORDER);
                g2.drawRoundRect(0, 0, getWidth() - 1, getHeight() - 1, 8, 8);
                g2.dispose();
                super.paintComponent(g);
            }
        };
        btn.setFont(new Font("Segoe UI", Font.PLAIN, 10));
        btn.setForeground(COLOR_TEXT_MUTED);
        btn.setPreferredSize(new Dimension(64, 36));
        btn.setContentAreaFilled(false);
        btn.setBorderPainted(false);
        btn.setFocusPainted(false);
        btn.setCursor(Cursor.getPredefinedCursor(Cursor.HAND_CURSOR));
        btn.addActionListener(e -> {
            boolean isLogin = btn == btnToggleLoginPass;
            JPasswordField target = isLogin ? txtLoginPassword : (btn == btnToggleRegPass ? txtRegPassword : txtRegConfirmPassword);
            if (target.getEchoChar() != (char) 0) {
                target.setEchoChar((char) 0);
                btn.setText("Hide");
            } else {
                target.setEchoChar('\u2022');
                btn.setText("Show");
            }
        });
        return btn;
    }

    private JButton createPillActionButton(String text) {
        JButton btn = new JButton(text) {
            @Override
            protected void paintComponent(Graphics g) {
                Graphics2D g2 = (Graphics2D) g.create();
                g2.setRenderingHint(RenderingHints.KEY_ANTIALIASING, RenderingHints.VALUE_ANTIALIAS_ON);

                boolean hover = getModel().isRollover();
                g2.setColor(hover ? COLOR_LIME_HOVER : COLOR_LIME_PRIMARY);
                g2.fillRoundRect(0, 0, getWidth(), getHeight(), 10, 10);

                if (hover) {
                    g2.setColor(new Color(255, 255, 255, 60));
                    g2.drawRoundRect(1, 1, getWidth() - 3, getHeight() - 3, 9, 9);
                }

                g2.dispose();
                super.paintComponent(g);
            }
        };
        btn.setFont(new Font("Segoe UI", Font.BOLD, 12));
        btn.setForeground(new Color(18, 41, 29));
        btn.setMaximumSize(new Dimension(Integer.MAX_VALUE, 40));
        btn.setAlignmentX(0.5f);
        btn.setContentAreaFilled(false);
        btn.setBorderPainted(false);
        btn.setFocusPainted(false);
        btn.setCursor(Cursor.getPredefinedCursor(Cursor.HAND_CURSOR));
        return btn;
    }

    private JLabel createAlertLabel() {
        JLabel l = new JLabel(" ");
        l.setFont(new Font("Segoe UI", Font.PLAIN, 11));
        l.setOpaque(true);
        l.setBackground(COLOR_CARD_SURFACE);
        l.setForeground(COLOR_TEXT_WHITE);
        l.setBorder(BorderFactory.createEmptyBorder(6, 12, 6, 12));
        l.setMaximumSize(new Dimension(Integer.MAX_VALUE, 32));
        l.setVisible(false);
        return l;
    }

    private void showAlert(JLabel label, String text, boolean isError) {
        label.setText(text);
        label.setBackground(isError ? COLOR_ALERT_ERR_BG : COLOR_ALERT_SUCC_BG);
        label.setForeground(isError ? COLOR_ALERT_ERR_TEXT : COLOR_ALERT_SUCC_TEXT);
        label.setBorder(BorderFactory.createCompoundBorder(
                BorderFactory.createLineBorder(isError ? COLOR_ALERT_ERR_BORDER : COLOR_ALERT_SUCC_BORDER, 1),
                BorderFactory.createEmptyBorder(5, 12, 5, 12)
        ));
        label.setVisible(true);
        label.revalidate();
    }

    private void hideAlert(JLabel label) {
        label.setVisible(false);
    }

    private void executeLogin() {
        String username = txtLoginUsername.getText().trim();
        String password = new String(txtLoginPassword.getPassword());

        if (username.isEmpty() || username.equals("Username or Email") || password.isEmpty()) {
            showAlert(lblLoginAlert, "Please provide both username and password.", true);
            return;
        }

        btnLoginSubmit.setEnabled(false);
        btnLoginSubmit.setText("SENDING CODE...");
        hideAlert(lblLoginAlert);

        // Store credentials for OTP verification
        currentUsername = username;
        currentPassword = password;

        // Step 1: Initiate login OTP
        SwingWorker<OtpResponse, Void> worker = new SwingWorker<OtpResponse, Void>() {
            @Override
            protected OtpResponse doInBackground() throws Exception {
                return apiClient.initiateLoginOtp(username, password);
            }

            @Override
            protected void done() {
                btnLoginSubmit.setEnabled(true);
                btnLoginSubmit.setText("SIGN IN");
                try {
                    OtpResponse resp = get();
                    if (resp != null && resp.success()) {
                        // Success: show OTP panel
                        hideAlert(lblLoginAlert);
                        otpLoginPanel.setEmail("Email verification code sent");
                        otpLoginPanel.clearOtpFields();
                        otpLoginPanel.setResendCooldown((int) resp.secondsUntilResendAllowed());

                        // Wire OTP callbacks
                        otpLoginPanel.setOnOtpSubmit(otp -> verifyLoginOtp(otp));
                        otpLoginPanel.setOnResendClick(v -> resendLoginOtp());
                        otpLoginPanel.setOnBackClick(v -> showLoginCard());

                        // Show OTP panel
                        cardLayout.show(cardsPanel, CARD_OTP_LOGIN);
                    } else {
                        showAlert(lblLoginAlert, resp != null ? resp.message() : "Failed to send verification code.", true);
                    }
                } catch (Exception ex) {
                    Throwable cause = ex.getCause() != null ? ex.getCause() : ex;
                    String errorMsg = cause.getMessage();
                    if (errorMsg == null || errorMsg.isEmpty()) {
                        errorMsg = "Network error. Please try again.";
                    }
                    showAlert(lblLoginAlert, "Error: " + errorMsg, true);
                }
            }
        };
        worker.execute();
    }

    private void verifyLoginOtp(String otp) {
        if (currentUsername == null || currentUsername.isEmpty()) {
            otpLoginPanel.showError("Session lost. Please sign in again.");
            return;
        }

        // Step 2: Verify OTP and establish session
        SwingWorker<AuthResponse, Void> worker = new SwingWorker<AuthResponse, Void>() {
            @Override
            protected AuthResponse doInBackground() throws Exception {
                return apiClient.verifyLoginOtp(currentUsername, otp);
            }

            @Override
            protected void done() {
                try {
                    AuthResponse resp = get();
                    if (resp != null && resp.success()) {
                        // Session established - redirect based on role
                        otpLoginPanel.showSuccess("Authentication successful!");
                        Timer delay = new Timer(500, ev -> {
                            dispose();
                            if (onLoginSuccess != null) {
                                onLoginSuccess.accept(resp);
                            }
                        });
                        delay.setRepeats(false);
                        delay.start();
                    } else {
                        otpLoginPanel.showError(resp != null ? resp.message() : "Verification failed.");
                    }
                } catch (Exception ex) {
                    Throwable cause = ex.getCause() != null ? ex.getCause() : ex;
                    String errorMsg = cause.getMessage();
                    if (errorMsg == null || errorMsg.isEmpty()) {
                        errorMsg = "Invalid or expired code. Please try again.";
                    }
                    otpLoginPanel.showError(errorMsg);
                }
            }
        };
        worker.execute();
    }

    private void resendLoginOtp() {
        if (currentUsername == null || currentUsername.isEmpty()) {
            otpLoginPanel.showError("Session lost. Please sign in again.");
            return;
        }

        SwingWorker<OtpResponse, Void> worker = new SwingWorker<OtpResponse, Void>() {
            @Override
            protected OtpResponse doInBackground() throws Exception {
                return apiClient.resendLoginOtp(currentUsername);
            }

            @Override
            protected void done() {
                try {
                    OtpResponse resp = get();
                    if (resp != null && resp.success()) {
                        otpLoginPanel.showSuccess("Code resent. Check your email.");
                        otpLoginPanel.setResendCooldown((int) resp.secondsUntilResendAllowed());
                    } else {
                        otpLoginPanel.showError(resp != null ? resp.message() : "Failed to resend code.");
                    }
                } catch (Exception ex) {
                    Throwable cause = ex.getCause() != null ? ex.getCause() : ex;
                    otpLoginPanel.showError("Error resending code: " + (cause.getMessage() != null ? cause.getMessage() : "Network error"));
                }
            }
        };
        worker.execute();
    }

    private void executeRegistration() {
        String username = txtRegUsername.getText().trim();
        String email = txtRegEmail.getText().trim();
        String password = new String(txtRegPassword.getPassword());
        String confirm = new String(txtRegConfirmPassword.getPassword());

        if (username.isEmpty() || username.equals("Choose a username") || email.isEmpty() || email.equals("your.email@example.com") || password.isEmpty()) {
            showAlert(lblRegAlert, "All registration fields are required.", true);
            return;
        }

        if (!password.equals(confirm)) {
            showAlert(lblRegAlert, "Passwords do not match.", true);
            return;
        }

        if (password.length() < 6) {
            showAlert(lblRegAlert, "Password must be at least 6 characters.", true);
            return;
        }

        btnRegSubmit.setEnabled(false);
        btnRegSubmit.setText("SENDING CODE...");
        hideAlert(lblRegAlert);

        // Store registration details for OTP verification
        currentUsername = username;
        currentEmail = email;
        currentRegisterPassword = password;

        // Step 1: Initiate registration OTP
        SwingWorker<OtpResponse, Void> worker = new SwingWorker<OtpResponse, Void>() {
            @Override
            protected OtpResponse doInBackground() throws Exception {
                return apiClient.initiateRegistrationOtp(username, email, password);
            }

            @Override
            protected void done() {
                btnRegSubmit.setEnabled(true);
                btnRegSubmit.setText("CREATE ACCOUNT");
                try {
                    OtpResponse resp = get();
                    if (resp != null && resp.success()) {
                        // Success: show OTP panel
                        hideAlert(lblRegAlert);
                        otpRegisterPanel.setEmail("Verification code sent to " + email);
                        otpRegisterPanel.clearOtpFields();
                        otpRegisterPanel.setResendCooldown((int) resp.secondsUntilResendAllowed());

                        // Wire OTP callbacks
                        otpRegisterPanel.setOnOtpSubmit(otp -> verifyRegistrationOtp(otp));
                        otpRegisterPanel.setOnResendClick(v -> resendRegistrationOtp());
                        otpRegisterPanel.setOnBackClick(v -> showRegisterCard());

                        // Show OTP panel
                        cardLayout.show(cardsPanel, CARD_OTP_REGISTRATION);
                    } else {
                        showAlert(lblRegAlert, resp != null ? resp.message() : "Failed to send verification code.", true);
                    }
                } catch (Exception ex) {
                    Throwable cause = ex.getCause() != null ? ex.getCause() : ex;
                    String errorMsg = cause.getMessage();
                    if (errorMsg == null || errorMsg.isEmpty()) {
                        errorMsg = "Network error. Please try again.";
                    }
                    showAlert(lblRegAlert, "Error: " + errorMsg, true);
                }
            }
        };
        worker.execute();
    }

    private void verifyRegistrationOtp(String otp) {
        if (currentUsername == null || currentEmail == null || currentRegisterPassword == null) {
            otpRegisterPanel.showError("Session lost. Please sign up again.");
            return;
        }

        // Step 2: Verify OTP and create account
        SwingWorker<AuthResponse, Void> worker = new SwingWorker<AuthResponse, Void>() {
            @Override
            protected AuthResponse doInBackground() throws Exception {
                return apiClient.verifyRegistrationOtp(currentUsername, currentEmail, currentRegisterPassword, otp);
            }

            @Override
            protected void done() {
                try {
                    AuthResponse resp = get();
                    if (resp != null && resp.success()) {
                        // Account created - return to login
                        otpRegisterPanel.showSuccess("Account created successfully!");
                        Timer delay = new Timer(1500, ev -> {
                            cardLayout.show(cardsPanel, CARD_LOGIN);
                            txtLoginUsername.setText(currentUsername);
                            txtLoginPassword.setText("");
                            showAlert(lblLoginAlert, "Account created! Please sign in with your credentials.", false);
                            currentUsername = null;
                            currentEmail = null;
                            currentRegisterPassword = null;
                        });
                        delay.setRepeats(false);
                        delay.start();
                    } else {
                        otpRegisterPanel.showError(resp != null ? resp.message() : "Verification failed.");
                    }
                } catch (Exception ex) {
                    Throwable cause = ex.getCause() != null ? ex.getCause() : ex;
                    String errorMsg = cause.getMessage();
                    if (errorMsg == null || errorMsg.isEmpty()) {
                        errorMsg = "Invalid or expired code. Please try again.";
                    }
                    otpRegisterPanel.showError(errorMsg);
                }
            }
        };
        worker.execute();
    }

    private void resendRegistrationOtp() {
        if (currentEmail == null || currentEmail.isEmpty()) {
            otpRegisterPanel.showError("Session lost. Please sign up again.");
            return;
        }

        SwingWorker<OtpResponse, Void> worker = new SwingWorker<OtpResponse, Void>() {
            @Override
            protected OtpResponse doInBackground() throws Exception {
                return apiClient.resendRegistrationOtp(currentEmail);
            }

            @Override
            protected void done() {
                try {
                    OtpResponse resp = get();
                    if (resp != null && resp.success()) {
                        otpRegisterPanel.showSuccess("Code resent. Check your email.");
                        otpRegisterPanel.setResendCooldown((int) resp.secondsUntilResendAllowed());
                    } else {
                        otpRegisterPanel.showError(resp != null ? resp.message() : "Failed to resend code.");
                    }
                } catch (Exception ex) {
                    Throwable cause = ex.getCause() != null ? ex.getCause() : ex;
                    otpRegisterPanel.showError("Error resending code: " + (cause.getMessage() != null ? cause.getMessage() : "Network error"));
                }
            }
        };
        worker.execute();
    }

    private void showPasswordResetDialog() {
        passwordResetDialog = new PasswordResetDialog(this);

        // Wire Step 1: Initiate password reset
        passwordResetDialog.setOnInitiateReset(email -> {
            SwingWorker<OtpResponse, Void> worker = new SwingWorker<OtpResponse, Void>() {
                @Override
                protected OtpResponse doInBackground() throws Exception {
                    return apiClient.initiatePasswordReset(email);
                }

                @Override
                protected void done() {
                    try {
                        OtpResponse resp = get();
                        if (resp != null && resp.success()) {
                            currentEmail = email;
                            passwordResetDialog.showOtpStep();
                            passwordResetDialog.setOtpCooldown((int) resp.secondsUntilResendAllowed());
                        } else {
                            passwordResetDialog.showOtpError(resp != null ? resp.message() : "Failed to send verification code.");
                        }
                    } catch (Exception ex) {
                        Throwable cause = ex.getCause() != null ? ex.getCause() : ex;
                        passwordResetDialog.showOtpError("Error: " + (cause.getMessage() != null ? cause.getMessage() : "Network error"));
                    }
                }
            };
            worker.execute();
        });

        // Wire Step 2: Resend OTP
        passwordResetDialog.setOnResendOtp(req -> {
            SwingWorker<OtpResponse, Void> worker = new SwingWorker<OtpResponse, Void>() {
                @Override
                protected OtpResponse doInBackground() throws Exception {
                    return apiClient.initiatePasswordReset(req.email);
                }

                @Override
                protected void done() {
                    try {
                        OtpResponse resp = get();
                        if (resp != null && resp.success()) {
                            passwordResetDialog.setOtpCooldown((int) resp.secondsUntilResendAllowed());
                        } else {
                            passwordResetDialog.showOtpError(resp != null ? resp.message() : "Failed to resend code.");
                        }
                    } catch (Exception ex) {
                        Throwable cause = ex.getCause() != null ? ex.getCause() : ex;
                        passwordResetDialog.showOtpError("Error: " + (cause.getMessage() != null ? cause.getMessage() : "Network error"));
                    }
                }
            };
            worker.execute();
        });

        // Wire Step 3: Verify password reset and change password
        passwordResetDialog.setOnVerifyReset(req -> {
            SwingWorker<OtpResponse, Void> worker = new SwingWorker<OtpResponse, Void>() {
                @Override
                protected OtpResponse doInBackground() throws Exception {
                    return apiClient.verifyPasswordReset(req.email, req.otp, req.newPassword);
                }

                @Override
                protected void done() {
                    try {
                        OtpResponse resp = get();
                        if (resp != null && resp.success()) {
                            passwordResetDialog.showResetSuccess("Password reset successful! Returning to login...");
                            currentEmail = null;
                        } else {
                            passwordResetDialog.showOtpError(resp != null ? resp.message() : "Password reset failed.");
                        }
                    } catch (Exception ex) {
                        Throwable cause = ex.getCause() != null ? ex.getCause() : ex;
                        passwordResetDialog.showOtpError("Error: " + (cause.getMessage() != null ? cause.getMessage() : "Network error"));
                    }
                }
            };
            worker.execute();
        });

        passwordResetDialog.setVisible(true);
    }

    /**
     * BrandPane: Left stage introducing the SafePay account experience.
     */
    public static class BrandPane extends JPanel {
        public BrandPane() {
            setLayout(new BorderLayout());
            setOpaque(false);
            setBorder(BorderFactory.createEmptyBorder(28, 36, 28, 36));

            // Content Panel
            JPanel content = new JPanel();
            content.setLayout(new BoxLayout(content, BoxLayout.Y_AXIS));
            content.setOpaque(false);

            // Brand Header
            JLabel lblBrand = new JLabel("SafePay");
            lblBrand.setFont(new Font("Georgia", Font.BOLD, 23));
            lblBrand.setForeground(Color.WHITE);
            lblBrand.setAlignmentX(Component.LEFT_ALIGNMENT);
            content.add(lblBrand);

            JLabel lblSub = new JLabel("Everyday banking, with a clearer view   ");
            lblSub.setPreferredSize(new Dimension(340, 20));
            lblSub.setFont(new Font("Segoe UI", Font.PLAIN, 11));
            lblSub.setForeground(COLOR_TEXT_MUTED);
            lblSub.setAlignmentX(Component.LEFT_ALIGNMENT);
            content.add(lblSub);

            content.add(Box.createVerticalStrut(24));

            // Custom painted, illustrative account panel
            TitaniumCardPreview card = new TitaniumCardPreview();
            card.setPreferredSize(new Dimension(320, 190));

            JPanel cardRow = new JPanel(new FlowLayout(FlowLayout.LEFT, 0, 0));
            cardRow.setOpaque(false);
            cardRow.setMaximumSize(new Dimension(Integer.MAX_VALUE, 190));
            cardRow.setAlignmentX(Component.LEFT_ALIGNMENT);
            cardRow.add(card);
            content.add(cardRow);

            content.add(Box.createVerticalStrut(24));

            // Supported account tasks
            content.add(createSecurityItem("Account overview", "Review your balance and account details"));
            content.add(Box.createVerticalStrut(8));
            content.add(createSecurityItem("Transfers & payments", "Send a transfer from your account"));
            content.add(Box.createVerticalStrut(8));
            content.add(createSecurityItem("Transaction history", "Review recent activity and status"));

            add(content, BorderLayout.CENTER);
        }

        private JPanel createSecurityItem(String title, String desc) {
            JPanel p = new JPanel();
            p.setLayout(new BoxLayout(p, BoxLayout.Y_AXIS));
            p.setOpaque(false);
            p.setAlignmentX(Component.LEFT_ALIGNMENT);
            p.setMaximumSize(new Dimension(Integer.MAX_VALUE, 58));

            JLabel lblT = new JLabel("\u2022  " + title);
            lblT.setPreferredSize(new Dimension(320, 18));
            lblT.setFont(new Font("Segoe UI", Font.BOLD, 12));
            lblT.setForeground(Color.WHITE);
            lblT.setAlignmentX(Component.LEFT_ALIGNMENT);

            JLabel lblD = new JLabel("<html><div style='width:290px'>" + desc + "</div></html>");
            lblD.setBorder(BorderFactory.createEmptyBorder(0, 14, 0, 0));
            lblD.setPreferredSize(new Dimension(320, 30));
            lblD.setFont(new Font("Segoe UI", Font.PLAIN, 12));
            lblD.setForeground(COLOR_TEXT_MUTED);
            lblD.setAlignmentX(Component.LEFT_ALIGNMENT);

            p.add(lblT);
            p.add(Box.createVerticalStrut(2));
            p.add(lblD);
            return p;
        }

        @Override
        protected void paintComponent(Graphics g) {
            super.paintComponent(g);
            Graphics2D g2 = (Graphics2D) g.create();
            g2.setRenderingHint(RenderingHints.KEY_ANTIALIASING, RenderingHints.VALUE_ANTIALIAS_ON);

            int w = getWidth();
            int h = getHeight();

            // Keep the sign-in story within SafePay's forest palette.
            g2.setPaint(new GradientPaint(0, 0, COLOR_CARD_SURFACE, w, h, COLOR_OBSIDIAN_BG));
            g2.fillRoundRect(0, 0, w, h, 20, 20);

            g2.dispose();
        }
    }

    /**
     * TitaniumCardPreview: Renders a sleek titanium card with chip, contactless waves, and embossed typography.
     */
    private static class TitaniumCardPreview extends JPanel {
        TitaniumCardPreview() {
            setOpaque(false);
        }

        @Override
        protected void paintComponent(Graphics g) {
            super.paintComponent(g);
            Graphics2D g2 = (Graphics2D) g.create();
            g2.setRenderingHint(RenderingHints.KEY_ANTIALIASING, RenderingHints.VALUE_ANTIALIAS_ON);
            g2.setRenderingHint(RenderingHints.KEY_TEXT_ANTIALIASING, RenderingHints.VALUE_TEXT_ANTIALIAS_ON);

            int w = getWidth() - 4;
            int h = getHeight() - 4;

            // Card Body (Brushed Titanium Gradient)
            GradientPaint gp = new GradientPaint(
                    0, 0, new Color(47, 68, 51),
                    w, h, new Color(18, 41, 29)
            );
            g2.setPaint(gp);
            g2.fillRoundRect(2, 2, w, h, 14, 14);

            // Card Hairline Border
            g2.setColor(new Color(183, 161, 232, 125));
            g2.setStroke(new BasicStroke(1.2f));
            g2.drawRoundRect(2, 2, w, h, 14, 14);

            // Metallic Specular Accent Arc
            g2.setColor(new Color(183, 161, 232, 28));
            g2.drawArc(-30, -50, w + 60, h + 80, 200, 140);

            // Chip
            g2.setColor(new Color(212, 175, 55));
            g2.fillRoundRect(24, 38, 36, 26, 4, 4);
            g2.setColor(new Color(160, 130, 35));
            g2.drawRoundRect(24, 38, 36, 26, 4, 4);
            g2.drawLine(42, 38, 42, 64);
            g2.drawLine(24, 51, 60, 51);

            // Contactless Wave
            g2.setColor(new Color(169, 170, 157));
            g2.setStroke(new BasicStroke(1.5f));
            g2.drawArc(68, 44, 10, 14, -50, 100);
            g2.drawArc(73, 41, 14, 20, -50, 100);

            // Brand Label
            g2.setColor(Color.WHITE);
            g2.setFont(new Font("Segoe UI", Font.BOLD, 14));
            g2.drawString("SafePay", w - 75, 34);

            g2.setColor(new Color(226, 184, 116));
            g2.setFont(new Font("Segoe UI", Font.BOLD, 9));
            g2.drawString("YOUR ACCOUNT", w - 94, 46);

            g2.setColor(new Color(245, 240, 230));
            g2.setFont(new Font("Georgia", Font.PLAIN, 21));
            g2.drawString("Your money,", 24, 116);
            g2.drawString("in clear view.", 24, 144);

            g2.setColor(new Color(169, 170, 157));
            g2.setFont(new Font("Segoe UI", Font.PLAIN, 10));
            g2.drawString("ACCOUNT  /  TRANSFERS  /  ACTIVITY", 24, 170);

            g2.dispose();
        }
    }

    /**
     * Ambient particle canvas: Drifts subtle stars across dark obsidian space.
     */
    private static class ParticleCanvas extends JPanel {
        private final List<Star> stars = new ArrayList<>();
        private Timer timer;

        ParticleCanvas() {
            setOpaque(true);
            setBackground(COLOR_OBSIDIAN_BG);

            Random r = new Random();
            for (int i = 0; i < 40; i++) {
                stars.add(new Star(
                        r.nextDouble() * 1200,
                        r.nextDouble() * 800,
                        r.nextDouble() * 1.5 + 0.8,
                        r.nextDouble() * 0.4 + 0.1
                ));
            }

            timer = new Timer(33, e -> {
                for (Star s : stars) {
                    s.y -= s.speed;
                    if (s.y < 0) {
                        s.y = getHeight() > 0 ? getHeight() : 800;
                    }
                }
                repaint();
            });
        }

        @Override
        public void addNotify() {
            super.addNotify();
            if (timer != null && !timer.isRunning()) timer.start();
        }

        public void stop() {
            if (timer != null) timer.stop();
        }

        @Override
        public void removeNotify() {
            stop();
            super.removeNotify();
        }

        @Override
        protected void paintComponent(Graphics g) {
            super.paintComponent(g);
            Graphics2D g2 = (Graphics2D) g.create();
            g2.setColor(new Color(255, 255, 255, 40));
            for (Star s : stars) {
                int r = (int) s.radius;
                g2.fillOval((int) s.x, (int) s.y, r, r);
            }
            g2.dispose();
        }

        private static class Star {
            double x, y, radius, speed;
            Star(double x, double y, double radius, double speed) {
                this.x = x;
                this.y = y;
                this.radius = radius;
                this.speed = speed;
            }
        }
    }
}
