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
import java.awt.RenderingHints;
import java.awt.event.FocusAdapter;
import java.awt.event.FocusEvent;
import java.math.BigDecimal;
import java.util.Locale;
import javax.swing.BorderFactory;
import javax.swing.Box;
import javax.swing.BoxLayout;
import javax.swing.DefaultListCellRenderer;
import javax.swing.JButton;
import javax.swing.JComboBox;
import javax.swing.JComponent;
import javax.swing.JLabel;
import javax.swing.JList;
import javax.swing.JPanel;
import javax.swing.JScrollPane;
import javax.swing.JTextField;
import javax.swing.ScrollPaneConstants;
import javax.swing.SwingConstants;
import javax.swing.SwingWorker;

import com.frauddetection.frauddetection.client.SafePayApiClient;
import com.frauddetection.frauddetection.dto.TransactionRequest;
import com.frauddetection.frauddetection.dto.TransactionResponse;
import com.frauddetection.frauddetection.entity.TransactionType;

/**
 * Architectural Java Swing and Java 2D New Transaction screen for SafePay desktop client.
 * Follows the SafePay dark obsidian luxury fintech design system:
 * - Elevated obsidian cards with subtle hairline borders
 * - Precision client-side validation (positive amount, scale <= 2)
 * - Anti-duplicate submission protection
 * - High-contrast action buttons and responsive chip presets
 * - Comprehensive result receipt displaying APPROVED, DECLINED, or BLOCKED outcomes
 * - Automatic dashboard ledger synchronization on completion
 */
public class TransactionPanel extends JPanel {

    public static final String VIEW_FORM = "VIEW_FORM";
    public static final String VIEW_RESULT = "VIEW_RESULT";

    // Design Tokens matching DashboardFrame
    public static final Color COLOR_PURPLE_PRIMARY = DashboardFrame.COLOR_PURPLE_PRIMARY;
    public static final Color COLOR_PURPLE_LIGHT = new Color(255, 255, 255, 60);
    public static final Color COLOR_PURPLE_PILL = new Color(255, 255, 255, 25);
    public static final Color COLOR_HERO_BG = new Color(23, 47, 34);           // #111319
    public static final Color COLOR_CARD_WHITE = new Color(31, 61, 43);        // #161921
    public static final Color COLOR_CARD_OUTLINE = new Color(61, 82, 64);      // #262A36
    public static final Color COLOR_BORDER_SUBTLE = new Color(61, 82, 64);     // #262A36
    public static final Color COLOR_TEXT_MAIN = new Color(245, 240, 230);      // #F8FAFC
    public static final Color COLOR_TEXT_SUBTLE = new Color(169, 170, 157);    // #9CA3AF
    public static final Color COLOR_INPUT_BG = new Color(23, 47, 34);          // #111319

    public static final Color COLOR_STATUS_APPROVED = new Color(16, 185, 129); // #10B981 Emerald
    public static final Color COLOR_STATUS_BLOCKED = new Color(244, 63, 94);   // #F43F5E Rose Red
    public static final Color COLOR_STATUS_DECLINED = new Color(245, 158, 11); // #F59E0B Amber
    public static final Color COLOR_STATUS_PENDING = new Color(245, 158, 11);  // #F59E0B Amber Escrow

    private final SafePayApiClient apiClient;
    private final Runnable onTransactionSuccess;
    private final Runnable onNavigateToDashboard;

    private final CardLayout cardLayout = new CardLayout();
    private final JPanel containerPanel = new JPanel(cardLayout);

    // Form Controls
    private JComboBox<TransactionTypeItem> cmbType;
    private JPanel receiverAccountContainer;
    private JLabel lblReceiverPrompt;
    private JTextField txtReceiverAccount;
    private JTextField txtAmount;
    private JLabel lblLimitNotice;
    private JLabel lblValidationError;
    private JLabel lblProcessingNotice;
    private JButton btnSubmit;
    private JButton[] presetChips;

    // Result Controls
    private JPanel resultBannerCard;
    private JLabel lblResultTitle;
    private JLabel lblResultSubtitle;
    private JLabel lblReceiptId;
    private JLabel lblReceiptAmount;
    private JLabel lblReceiptType;
    private JLabel lblReceiptStatus;
    private JLabel lblReceiptTime;
    private JLabel lblReceiptRisk;
    private JLabel lblReceiptReason;
    private JLabel lblReceiptBalance;

    private boolean isSubmitting = false;

    public TransactionPanel(SafePayApiClient apiClient) {
        this(apiClient, null, null);
    }

    public TransactionPanel() {
        this(new SafePayApiClient(), null, null);
    }

    public TransactionPanel(SafePayApiClient apiClient, Runnable onTransactionSuccess, Runnable onNavigateToDashboard) {
        this.apiClient = apiClient != null ? apiClient : new SafePayApiClient();
        this.onTransactionSuccess = onTransactionSuccess;
        this.onNavigateToDashboard = onNavigateToDashboard;

        setLayout(new BorderLayout());
        setOpaque(false);

        containerPanel.setOpaque(false);
        containerPanel.add(createFormScreen(), VIEW_FORM);
        containerPanel.add(createResultScreen(), VIEW_RESULT);

        add(containerPanel, BorderLayout.CENTER);
    }

    // =========================================================================
    // 1. TRANSACTION FORM SCREEN
    // =========================================================================

    private JScrollPane createFormScreen() {
        JPanel content = new JPanel();
        content.setLayout(new BoxLayout(content, BoxLayout.Y_AXIS));
        content.setOpaque(false);
        content.setBorder(BorderFactory.createEmptyBorder(6, 18, 18, 18));

        // 1. Header Hero Card
        content.add(createHeaderHeroCard());
        content.add(Box.createVerticalStrut(14));

        // 2. Two-Column Layout (Form Card on Left + Info & Security on Right)
        JPanel columnsPanel = new JPanel(new BorderLayout(14, 0));
        columnsPanel.setOpaque(false);

        // Left Column: Interactive Input Card
        JPanel leftColumn = createInteractiveFormCard();
        columnsPanel.add(leftColumn, BorderLayout.CENTER);

        // Right Column: Limits and Security Info (Fixed width 340px)
        JPanel rightColumn = createSecurityAndLimitsCard();
        columnsPanel.add(rightColumn, BorderLayout.EAST);

        content.add(columnsPanel);

        JScrollPane scrollPane = new JScrollPane(content);
        scrollPane.setBorder(null);
        scrollPane.setOpaque(false);
        scrollPane.getViewport().setOpaque(false);
        scrollPane.setHorizontalScrollBarPolicy(ScrollPaneConstants.HORIZONTAL_SCROLLBAR_NEVER);
        scrollPane.setVerticalScrollBarPolicy(ScrollPaneConstants.VERTICAL_SCROLLBAR_AS_NEEDED);
        scrollPane.getVerticalScrollBar().setUnitIncrement(16);
        scrollPane.getVerticalScrollBar().setUI(new BaseAppFrame.DarkScrollBarUI());
        return scrollPane;
    }

    private JPanel createHeaderHeroCard() {
        JPanel hero = new JPanel(new BorderLayout(14, 0)) {
            @Override
            protected void paintComponent(Graphics g) {
                super.paintComponent(g);
                Graphics2D g2 = (Graphics2D) g.create();
                g2.setRenderingHint(RenderingHints.KEY_ANTIALIASING, RenderingHints.VALUE_ANTIALIAS_ON);
                int w = getWidth();
                int h = getHeight();

                // Refined dark card background with hairline border
                g2.setColor(COLOR_HERO_BG);
                g2.fillRoundRect(0, 0, w, h, 16, 16);
                g2.setColor(COLOR_BORDER_SUBTLE);
                g2.setStroke(new BasicStroke(1.0f));
                g2.drawRoundRect(0, 0, w - 1, h - 1, 16, 16);
                g2.dispose();
            }
        };
        hero.setOpaque(false);
        hero.setBorder(BorderFactory.createEmptyBorder(18, 22, 18, 22));
        hero.setPreferredSize(new Dimension(0, 84));
        hero.setMaximumSize(new Dimension(Integer.MAX_VALUE, 84));

        JPanel textGroup = new JPanel();
        textGroup.setLayout(new BoxLayout(textGroup, BoxLayout.Y_AXIS));
        textGroup.setOpaque(false);

        JLabel lblTitle = new JLabel("Initiate New Transaction ");
        lblTitle.setFont(new Font("Segoe UI", Font.BOLD, 17));
        lblTitle.setForeground(COLOR_TEXT_MAIN);
        textGroup.add(lblTitle);
        textGroup.add(Box.createVerticalStrut(4));

        JLabel lblSubtitle = new JLabel("Real-time behavioral risk scoring via SafePay Random Forest AI Engine.");
        lblSubtitle.setFont(new Font("Segoe UI", Font.PLAIN, 12));
        lblSubtitle.setForeground(COLOR_TEXT_SUBTLE);
        textGroup.add(lblSubtitle);

        hero.add(textGroup, BorderLayout.CENTER);

        // Security badge pill
        JPanel badge = new JPanel(new FlowLayout(FlowLayout.CENTER, 8, 4)) {
            @Override
            protected void paintComponent(Graphics g) {
                Graphics2D g2 = (Graphics2D) g.create();
                g2.setRenderingHint(RenderingHints.KEY_ANTIALIASING, RenderingHints.VALUE_ANTIALIAS_ON);
                g2.setColor(new Color(16, 185, 129, 20));
                g2.fillRoundRect(0, 0, getWidth(), getHeight(), 12, 12);
                g2.setColor(new Color(16, 185, 129, 70));
                g2.drawRoundRect(0, 0, getWidth() - 1, getHeight() - 1, 12, 12);
                g2.dispose();
                super.paintComponent(g);
            }
        };
        badge.setOpaque(false);
        badge.setBorder(BorderFactory.createEmptyBorder(4, 12, 4, 12));

        JLabel lblBadgeText = new JLabel("PROTECTION ENGINE ACTIVE");
        lblBadgeText.setFont(new Font("Segoe UI", Font.BOLD, 10));
        lblBadgeText.setForeground(COLOR_STATUS_APPROVED);
        badge.add(lblBadgeText);

        hero.add(badge, BorderLayout.EAST);
        return hero;
    }

    private JPanel createInteractiveFormCard() {
        JPanel card = DashboardFrame.createStyledCardPanel();
        card.setLayout(new BoxLayout(card, BoxLayout.Y_AXIS));
        card.setBorder(BorderFactory.createEmptyBorder(20, 24, 24, 24));

        JLabel lblSec1 = new JLabel("Transaction Details");
        lblSec1.setFont(new Font("Segoe UI", Font.BOLD, 15));
        lblSec1.setForeground(COLOR_TEXT_MAIN);
        card.add(lblSec1);
        card.add(Box.createVerticalStrut(14));

        // 1. Transaction Type Dropdown
        JLabel lblTypePrompt = new JLabel("Select Transaction Type");
        lblTypePrompt.setFont(new Font("Segoe UI", Font.BOLD, 12));
        lblTypePrompt.setForeground(COLOR_TEXT_MAIN);
        card.add(lblTypePrompt);
        card.add(Box.createVerticalStrut(6));

        TransactionTypeItem[] typeItems = {
                new TransactionTypeItem(TransactionType.PAYMENT, "Payment", "Merchant & Peer-to-Peer payment", "Max \u20B9100,000"),
                new TransactionTypeItem(TransactionType.TRANSFER, "Transfer", "Account-to-Account funds transfer", "Max \u20B9200,000"),
                new TransactionTypeItem(TransactionType.CASH_OUT, "Cash Out", "ATM & Cash withdrawal", "Max \u20B950,000"),
                new TransactionTypeItem(TransactionType.DEBIT, "Debit", "Direct debit card payment", "Max \u20B9100,000"),
                new TransactionTypeItem(TransactionType.CASH_IN, "Cash In", "Cash deposit & balance top-up", "Max \u20B950,000")
        };

        cmbType = new JComboBox<>(typeItems);
        cmbType.setFont(new Font("Segoe UI", Font.PLAIN, 13));
        cmbType.setMaximumSize(new Dimension(Short.MAX_VALUE, 40));
        cmbType.setPreferredSize(new Dimension(420, 40));
        cmbType.setBackground(COLOR_INPUT_BG);
        cmbType.setForeground(COLOR_TEXT_MAIN);
        cmbType.setRenderer(new TransactionTypeCellRenderer());
        cmbType.addActionListener(e -> {
            updateLimitNotice();
            updateReceiverFieldVisibility();
        });
        card.add(cmbType);
        card.add(Box.createVerticalStrut(6));

        // Limit Notice Pill
        lblLimitNotice = new JLabel();
        lblLimitNotice.setFont(new Font("Segoe UI", Font.PLAIN, 11));
        lblLimitNotice.setForeground(COLOR_TEXT_SUBTLE);
        updateLimitNotice();
        card.add(lblLimitNotice);
        card.add(Box.createVerticalStrut(14));

        // 2. Recipient Account Number Field (for Transfers)
        receiverAccountContainer = new JPanel();
        receiverAccountContainer.setLayout(new BoxLayout(receiverAccountContainer, BoxLayout.Y_AXIS));
        receiverAccountContainer.setOpaque(false);

        lblReceiverPrompt = new JLabel("Recipient Account Number");
        lblReceiverPrompt.setFont(new Font("Segoe UI", Font.BOLD, 12));
        lblReceiverPrompt.setForeground(COLOR_TEXT_MAIN);
        receiverAccountContainer.add(lblReceiverPrompt);
        receiverAccountContainer.add(Box.createVerticalStrut(6));

        JPanel receiverInputContainer = new JPanel(new BorderLayout(8, 0)) {
            @Override
            protected void paintComponent(Graphics g) {
                super.paintComponent(g);
                Graphics2D g2 = (Graphics2D) g.create();
                g2.setRenderingHint(RenderingHints.KEY_ANTIALIASING, RenderingHints.VALUE_ANTIALIAS_ON);
                g2.setColor(COLOR_INPUT_BG);
                g2.fillRoundRect(0, 0, getWidth(), getHeight(), 12, 12);
                g2.setColor(txtReceiverAccount != null && txtReceiverAccount.hasFocus() ? COLOR_TEXT_MAIN : COLOR_BORDER_SUBTLE);
                g2.setStroke(new BasicStroke(txtReceiverAccount != null && txtReceiverAccount.hasFocus() ? 1.5f : 1.0f));
                g2.drawRoundRect(0, 0, getWidth() - 1, getHeight() - 1, 12, 12);
                g2.dispose();
            }
        };
        receiverInputContainer.setOpaque(false);
        receiverInputContainer.setMaximumSize(new Dimension(Short.MAX_VALUE, 44));
        receiverInputContainer.setPreferredSize(new Dimension(420, 44));
        receiverInputContainer.setBorder(BorderFactory.createEmptyBorder(4, 14, 4, 14));

        txtReceiverAccount = new JTextField();
        txtReceiverAccount.setFont(new Font("Segoe UI", Font.BOLD, 14));
        txtReceiverAccount.setForeground(COLOR_TEXT_MAIN);
        txtReceiverAccount.setCaretColor(COLOR_TEXT_MAIN);
        txtReceiverAccount.setOpaque(false);
        txtReceiverAccount.setBorder(null);
        txtReceiverAccount.addFocusListener(new FocusAdapter() {
            @Override
            public void focusGained(FocusEvent e) {
                receiverInputContainer.repaint();
            }
            @Override
            public void focusLost(FocusEvent e) {
                receiverInputContainer.repaint();
            }
        });
        receiverInputContainer.add(txtReceiverAccount, BorderLayout.CENTER);
        receiverAccountContainer.add(receiverInputContainer);
        receiverAccountContainer.add(Box.createVerticalStrut(14));

        card.add(receiverAccountContainer);
        updateReceiverFieldVisibility();

        // 3. Amount Input Section
        JLabel lblAmountPrompt = new JLabel("Transaction Amount (\u20B9 INR)");
        lblAmountPrompt.setFont(new Font("Segoe UI", Font.BOLD, 12));
        lblAmountPrompt.setForeground(COLOR_TEXT_MAIN);
        card.add(lblAmountPrompt);
        card.add(Box.createVerticalStrut(6));

        JPanel amountInputContainer = new JPanel(new BorderLayout(8, 0)) {
            @Override
            protected void paintComponent(Graphics g) {
                super.paintComponent(g);
                Graphics2D g2 = (Graphics2D) g.create();
                g2.setRenderingHint(RenderingHints.KEY_ANTIALIASING, RenderingHints.VALUE_ANTIALIAS_ON);
                g2.setColor(COLOR_INPUT_BG);
                g2.fillRoundRect(0, 0, getWidth(), getHeight(), 12, 12);
                g2.setColor(txtAmount != null && txtAmount.hasFocus() ? COLOR_TEXT_MAIN : COLOR_BORDER_SUBTLE);
                g2.setStroke(new BasicStroke(txtAmount != null && txtAmount.hasFocus() ? 1.5f : 1.0f));
                g2.drawRoundRect(0, 0, getWidth() - 1, getHeight() - 1, 12, 12);
                g2.dispose();
            }
        };
        amountInputContainer.setOpaque(false);
        amountInputContainer.setMaximumSize(new Dimension(Short.MAX_VALUE, 46));
        amountInputContainer.setPreferredSize(new Dimension(420, 46));
        amountInputContainer.setBorder(BorderFactory.createEmptyBorder(4, 14, 4, 14));

        JLabel lblCurrencySymbol = new JLabel("\u20B9");
        lblCurrencySymbol.setFont(new Font("Segoe UI", Font.BOLD, 16));
        lblCurrencySymbol.setForeground(COLOR_TEXT_SUBTLE);
        amountInputContainer.add(lblCurrencySymbol, BorderLayout.WEST);

        txtAmount = new JTextField();
        txtAmount.setFont(new Font("Segoe UI", Font.BOLD, 16));
        txtAmount.setForeground(COLOR_TEXT_MAIN);
        txtAmount.setCaretColor(COLOR_TEXT_MAIN);
        txtAmount.setOpaque(false);
        txtAmount.setBorder(null);
        txtAmount.addFocusListener(new FocusAdapter() {
            @Override
            public void focusGained(FocusEvent e) {
                amountInputContainer.repaint();
                lblValidationError.setText(" ");
            }
            @Override
            public void focusLost(FocusEvent e) {
                amountInputContainer.repaint();
            }
        });
        amountInputContainer.add(txtAmount, BorderLayout.CENTER);
        card.add(amountInputContainer);
        card.add(Box.createVerticalStrut(10));

        // Quick Amount Preset Chips (Width 88px prevents any truncation)
        JPanel presetsRow = new JPanel(new FlowLayout(FlowLayout.LEFT, 8, 0));
        presetsRow.setOpaque(false);

        String[] presets = {"500", "1,000", "5,000", "15,000", "50,000"};
        presetChips = new JButton[presets.length];
        for (int i = 0; i < presets.length; i++) {
            String val = presets[i];
            JButton chip = createPresetChip("\u20B9 " + val);
            chip.addActionListener(e -> {
                txtAmount.setText(val.replace(",", ""));
                txtAmount.requestFocusInWindow();
                lblValidationError.setText(" ");
            });
            presetChips[i] = chip;
            presetsRow.add(chip);
        }
        card.add(presetsRow);
        card.add(Box.createVerticalStrut(14));

        // Client-side Validation Error Label
        lblValidationError = new JLabel(" ");
        lblValidationError.setFont(new Font("Segoe UI", Font.BOLD, 11));
        lblValidationError.setForeground(COLOR_STATUS_BLOCKED);
        card.add(lblValidationError);
        card.add(Box.createVerticalStrut(6));

        // Submitting / Processing Notification Label
        lblProcessingNotice = new JLabel(" ");
        lblProcessingNotice.setFont(new Font("Segoe UI", Font.BOLD, 12));
        lblProcessingNotice.setForeground(COLOR_STATUS_APPROVED);
        card.add(lblProcessingNotice);
        card.add(Box.createVerticalStrut(16));

        // Primary Submit Action Button
        btnSubmit = DashboardFrame.createGradientPillButton("Authorize & Process Transaction \u2192", 340, 44);
        btnSubmit.setFont(new Font("Segoe UI", Font.BOLD, 14));
        btnSubmit.setCursor(Cursor.getPredefinedCursor(Cursor.HAND_CURSOR));
        btnSubmit.addActionListener(e -> executeTransactionSubmission());
        card.add(btnSubmit);

        return card;
    }

    private JButton createPresetChip(String text) {
        JButton btn = new JButton(text) {
            @Override
            protected void paintComponent(Graphics g) {
                Graphics2D g2 = (Graphics2D) g.create();
                g2.setRenderingHint(RenderingHints.KEY_ANTIALIASING, RenderingHints.VALUE_ANTIALIAS_ON);
                if (getModel().isPressed()) {
                    g2.setColor(new Color(61, 82, 64));
                } else if (getModel().isRollover()) {
                    g2.setColor(new Color(31, 61, 43));
                } else {
                    g2.setColor(new Color(31, 61, 43));
                }
                g2.fillRoundRect(0, 0, getWidth(), getHeight(), 10, 10);
                g2.setColor(new Color(45, 50, 65));
                g2.drawRoundRect(0, 0, getWidth() - 1, getHeight() - 1, 10, 10);
                g2.dispose();
                super.paintComponent(g);
            }
        };
        btn.setFont(new Font("Segoe UI", Font.BOLD, 11));
        btn.setForeground(new Color(245, 240, 230));
        btn.setOpaque(false);
        btn.setContentAreaFilled(false);
        btn.setBorderPainted(false);
        btn.setFocusPainted(false);
        btn.setCursor(Cursor.getPredefinedCursor(Cursor.HAND_CURSOR));
        btn.setPreferredSize(new Dimension(88, 30));
        btn.setMaximumSize(new Dimension(88, 30));
        return btn;
    }

    private JPanel createSecurityAndLimitsCard() {
        JPanel container = new JPanel();
        container.setLayout(new BoxLayout(container, BoxLayout.Y_AXIS));
        container.setAlignmentX(Component.LEFT_ALIGNMENT);
        container.setOpaque(false);
        container.setPreferredSize(new Dimension(310, 0));
        container.setMaximumSize(new Dimension(310, Integer.MAX_VALUE));

        // 1. Transaction Limits Reference Table
        JPanel limitsCard = DashboardFrame.createStyledCardPanel();
        limitsCard.setLayout(new BoxLayout(limitsCard, BoxLayout.Y_AXIS));
        limitsCard.setAlignmentX(Component.LEFT_ALIGNMENT);
        limitsCard.setBorder(BorderFactory.createEmptyBorder(16, 16, 16, 16));

        JLabel lblLimitsTitle = new JLabel("Transaction Limits ");
        lblLimitsTitle.setFont(new Font("Segoe UI", Font.BOLD, 13));
        lblLimitsTitle.setForeground(COLOR_TEXT_MAIN);
        lblLimitsTitle.setAlignmentX(Component.LEFT_ALIGNMENT);
        limitsCard.add(lblLimitsTitle);
        limitsCard.add(Box.createVerticalStrut(12));

        limitsCard.add(createLimitRow("Transfer", "\u20B9 200,000", "Account-to-Account"));
        limitsCard.add(Box.createVerticalStrut(8));
        limitsCard.add(createLimitRow("Payment", "\u20B9 100,000", "Peer / Merchant"));
        limitsCard.add(Box.createVerticalStrut(8));
        limitsCard.add(createLimitRow("Debit", "\u20B9 100,000", "Direct Debit"));
        limitsCard.add(Box.createVerticalStrut(8));
        limitsCard.add(createLimitRow("Cash Out", "\u20B9 50,000", "ATM Withdrawal"));
        limitsCard.add(Box.createVerticalStrut(8));
        limitsCard.add(createLimitRow("Cash In", "\u20B9 50,000", "Cash Deposit"));

        container.add(limitsCard);
        container.add(Box.createVerticalStrut(14));

        // 2. AI Security Assurance Card
        JPanel secCard = DashboardFrame.createStyledCardPanel();
        secCard.setLayout(new BoxLayout(secCard, BoxLayout.Y_AXIS));
        secCard.setAlignmentX(Component.LEFT_ALIGNMENT);
        secCard.setBorder(BorderFactory.createEmptyBorder(18, 20, 18, 20));

        JLabel lblSecTitle = new JLabel("SafePay AI Fraud Protection ");
        lblSecTitle.setFont(new Font("Segoe UI", Font.BOLD, 13));
        lblSecTitle.setForeground(COLOR_TEXT_MAIN);
        lblSecTitle.setAlignmentX(Component.LEFT_ALIGNMENT);
        secCard.add(lblSecTitle);
        secCard.add(Box.createVerticalStrut(12));

        secCard.add(createBulletPoint("Real-time behavioral risk scoring"));
        secCard.add(Box.createVerticalStrut(6));
        secCard.add(createBulletPoint("Pre-auth velocity & anomaly rule engine"));
        secCard.add(Box.createVerticalStrut(6));
        secCard.add(createBulletPoint("Instant atomic balance debit on APPROVED"));
        secCard.add(Box.createVerticalStrut(6));
        secCard.add(createBulletPoint("Immutable cryptographic audit trail"));

        container.add(secCard);
        return container;
    }

    private JPanel createLimitRow(String type, String maxVal, String desc) {
        JPanel row = new JPanel(new BorderLayout(12, 0));
        row.setOpaque(false);

        JPanel left = new JPanel();
        left.setLayout(new BoxLayout(left, BoxLayout.Y_AXIS));
        left.setOpaque(false);

        JLabel lblType = new JLabel(type);
        lblType.setFont(new Font("Segoe UI", Font.BOLD, 12));
        lblType.setForeground(COLOR_TEXT_MAIN);
        left.add(lblType);

        JLabel lblDesc = new JLabel(desc);
        lblDesc.setFont(new Font("Segoe UI", Font.PLAIN, 10));
        lblDesc.setForeground(COLOR_TEXT_SUBTLE);
        left.add(lblDesc);

        JLabel lblVal = new JLabel(maxVal + "  ");
        lblVal.setFont(new Font("Segoe UI", Font.BOLD, 12));
        lblVal.setForeground(COLOR_TEXT_MAIN);
        lblVal.setHorizontalAlignment(SwingConstants.RIGHT);

        row.add(left, BorderLayout.CENTER);
        row.add(lblVal, BorderLayout.EAST);
        row.setAlignmentX(Component.LEFT_ALIGNMENT);
        row.setMaximumSize(new Dimension(Integer.MAX_VALUE, 36));
        return row;
    }

    private JPanel createBulletPoint(String text) {
        JPanel row = new JPanel(new BorderLayout(8, 0));
        row.setOpaque(false);
        row.setAlignmentX(Component.LEFT_ALIGNMENT);
        row.setMaximumSize(new Dimension(Integer.MAX_VALUE, 26));

        JLabel dot = new JLabel("\u2022");
        dot.setFont(new Font("Segoe UI", Font.BOLD, 14));
        dot.setForeground(COLOR_STATUS_APPROVED);
        row.add(dot, BorderLayout.WEST);

        JLabel lbl = new JLabel(text);
        lbl.setFont(new Font("Segoe UI", Font.PLAIN, 11));
        lbl.setForeground(COLOR_TEXT_SUBTLE);
        row.add(lbl, BorderLayout.CENTER);
        return row;
    }

    private void updateLimitNotice() {
        TransactionTypeItem item = (TransactionTypeItem) cmbType.getSelectedItem();
        if (item != null) {
            lblLimitNotice.setText("Policy Limit: " + item.limitText + " / transaction");
                    }
    }

    private void updateReceiverFieldVisibility() {
        TransactionTypeItem item = cmbType != null ? (TransactionTypeItem) cmbType.getSelectedItem() : null;
        boolean isTransfer = item != null && item.type == TransactionType.TRANSFER;
        if (receiverAccountContainer != null) {
            receiverAccountContainer.setVisible(isTransfer);
            receiverAccountContainer.revalidate();
            receiverAccountContainer.repaint();
        }
        if (txtReceiverAccount != null) {
            txtReceiverAccount.setEnabled(isTransfer);
        }
    }

    // =========================================================================
    // SUBMISSION & VALIDATION LOGIC
    // =========================================================================

    public void executeTransactionSubmission() {
        if (isSubmitting) return;

        // Reset error message
        lblValidationError.setText(" ");

        TransactionTypeItem selectedItem = (TransactionTypeItem) cmbType.getSelectedItem();
        if (selectedItem == null) {
            lblValidationError.setText("Please select a transaction type.");
            return;
        }

        String rawAmount = txtAmount.getText().trim();
        if (rawAmount.isEmpty()) {
            lblValidationError.setText("Please enter a transaction amount.");
            txtAmount.requestFocusInWindow();
            return;
        }

        BigDecimal amount;
        try {
            amount = new BigDecimal(rawAmount);
        } catch (NumberFormatException ex) {
            lblValidationError.setText("Invalid amount format. Please enter a valid decimal number.");
            txtAmount.requestFocusInWindow();
            return;
        }

        if (amount.compareTo(BigDecimal.ZERO) <= 0) {
            lblValidationError.setText("Amount must be greater than zero.");
            txtAmount.requestFocusInWindow();
            return;
        }

        if (amount.scale() > 2) {
            lblValidationError.setText("Amount cannot have more than 2 decimal places.");
            txtAmount.requestFocusInWindow();
            return;
        }

        String receiverAccountNumber = null;
        if (selectedItem.type == TransactionType.TRANSFER) {
            String rawReceiver = txtReceiverAccount.getText().trim();
            if (rawReceiver.isEmpty()) {
                lblValidationError.setText("Please enter the recipient's account number for transfers.");
                txtReceiverAccount.requestFocusInWindow();
                return;
            }
            if (!rawReceiver.matches("\\d{10,20}")) {
                lblValidationError.setText("Recipient account number must be 10-20 numeric digits.");
                txtReceiverAccount.requestFocusInWindow();
                return;
            }
            receiverAccountNumber = rawReceiver;
        }

        // Set submittal state (prevents duplicate submission)
        setSubmittingState(true);
        lblProcessingNotice.setText("Evaluating transaction with SafePay AI Protection...");

        final TransactionRequest req = new TransactionRequest(amount, selectedItem.type.name(), receiverAccountNumber);

        new SwingWorker<TransactionResponse, Void>() {
            @Override
            protected TransactionResponse doInBackground() throws Exception {
                return apiClient.createTransaction(req);
            }

            @Override
            protected void done() {
                try {
                    TransactionResponse res = get();
                    setSubmittingState(false);
                    lblProcessingNotice.setText(" ");
                    if (onTransactionSuccess != null) {
                        onTransactionSuccess.run();
                    }
                    displayResultScreen(res);
                } catch (Exception ex) {
                    setSubmittingState(false);
                    lblProcessingNotice.setText(" ");
                    String err = ex.getCause() != null ? ex.getCause().getMessage() : ex.getMessage();
                    if (err == null || err.isBlank()) err = "Connection to SafePay server failed.";
                    lblValidationError.setText(err);
                }
            }
        }.execute();
    }

    private void setSubmittingState(boolean submitting) {
        this.isSubmitting = submitting;
        btnSubmit.setEnabled(!submitting);
        txtAmount.setEnabled(!submitting);
        cmbType.setEnabled(!submitting);
        if (txtReceiverAccount != null) {
            txtReceiverAccount.setEnabled(!submitting);
        }
        for (JButton chip : presetChips) {
            chip.setEnabled(!submitting);
        }
    }

    // =========================================================================
    // 2. RESULT & AUDIT RECEIPT SCREEN
    // =========================================================================

    private JScrollPane createResultScreen() {
        JPanel content = new JPanel();
        content.setLayout(new BoxLayout(content, BoxLayout.Y_AXIS));
        content.setOpaque(false);
        content.setBorder(BorderFactory.createEmptyBorder(10, 18, 18, 18));

        // 1. Result Status Hero Banner
        resultBannerCard = new JPanel(new BorderLayout(14, 0)) {
            @Override
            protected void paintComponent(Graphics g) {
                super.paintComponent(g);
                Graphics2D g2 = (Graphics2D) g.create();
                g2.setRenderingHint(RenderingHints.KEY_ANTIALIASING, RenderingHints.VALUE_ANTIALIAS_ON);
                int w = getWidth();
                int h = getHeight();

                Color c1 = COLOR_STATUS_APPROVED;
                Color c2 = new Color(5, 150, 105);

                String st = lblReceiptStatus != null ? lblReceiptStatus.getText() : "APPROVED";
                if ("PENDING_REVIEW".equalsIgnoreCase(st)) {
                    c1 = new Color(217, 119, 6);  // Amber
                    c2 = new Color(180, 83, 9);
                } else if ("BLOCKED".equalsIgnoreCase(st)) {
                    c1 = COLOR_STATUS_BLOCKED;
                    c2 = new Color(185, 28, 28);
                } else if ("DECLINED".equalsIgnoreCase(st)) {
                    c1 = COLOR_STATUS_DECLINED;
                    c2 = new Color(180, 83, 9);
                }

                GradientPaint gp = new GradientPaint(0, 0, c1, w, h, c2);
                g2.setPaint(gp);
                g2.fillRoundRect(0, 0, w, h, 18, 18);
                g2.dispose();
            }
        };
        resultBannerCard.setOpaque(false);
        resultBannerCard.setBorder(BorderFactory.createEmptyBorder(20, 24, 20, 24));
        resultBannerCard.setMaximumSize(new Dimension(Short.MAX_VALUE, 100));

        JPanel bannerTextCluster = new JPanel();
        bannerTextCluster.setLayout(new BoxLayout(bannerTextCluster, BoxLayout.Y_AXIS));
        bannerTextCluster.setOpaque(false);

        lblResultTitle = new JLabel("Transaction Approved");
        lblResultTitle.setFont(new Font("Segoe UI", Font.BOLD, 20));
        lblResultTitle.setForeground(Color.WHITE);
        bannerTextCluster.add(lblResultTitle);
        bannerTextCluster.add(Box.createVerticalStrut(4));

        lblResultSubtitle = new JLabel("Your transaction has been authorized and settled.");
        lblResultSubtitle.setFont(new Font("Segoe UI", Font.PLAIN, 12));
        lblResultSubtitle.setForeground(new Color(241, 245, 249));
        bannerTextCluster.add(lblResultSubtitle);

        resultBannerCard.add(bannerTextCluster, BorderLayout.CENTER);
        content.add(resultBannerCard);
        content.add(Box.createVerticalStrut(14));

        // 2. Receipt Details Card
        JPanel receiptCard = DashboardFrame.createStyledCardPanel();
        receiptCard.setLayout(new BoxLayout(receiptCard, BoxLayout.Y_AXIS));
        receiptCard.setBorder(BorderFactory.createEmptyBorder(20, 24, 20, 24));

        JLabel lblReceiptHeader = new JLabel("Official Audit Receipt");
        lblReceiptHeader.setFont(new Font("Segoe UI", Font.BOLD, 15));
        lblReceiptHeader.setForeground(COLOR_TEXT_MAIN);
        receiptCard.add(lblReceiptHeader);
        receiptCard.add(Box.createVerticalStrut(14));

        lblReceiptId = new JLabel();
        lblReceiptAmount = new JLabel();
        lblReceiptType = new JLabel();
        lblReceiptStatus = new JLabel();
        lblReceiptTime = new JLabel();
        lblReceiptRisk = new JLabel();
        lblReceiptReason = new JLabel();
        lblReceiptBalance = new JLabel();

        receiptCard.add(createReceiptRow("Transaction ID", lblReceiptId));
        receiptCard.add(createDivider());
        receiptCard.add(createReceiptRow("Amount", lblReceiptAmount));
        receiptCard.add(createDivider());
        receiptCard.add(createReceiptRow("Type", lblReceiptType));
        receiptCard.add(createDivider());
        receiptCard.add(createReceiptRow("Final Status", lblReceiptStatus));
        receiptCard.add(createDivider());
        receiptCard.add(createReceiptRow("Timestamp", lblReceiptTime));
        receiptCard.add(createDivider());
        receiptCard.add(createReceiptRow("Risk Evaluation", lblReceiptRisk));
        receiptCard.add(createDivider());
        receiptCard.add(createReceiptRow("Detection Reason", lblReceiptReason));
        receiptCard.add(createDivider());
        receiptCard.add(createReceiptRow("Available Balance", lblReceiptBalance));

        content.add(receiptCard);
        content.add(Box.createVerticalStrut(16));

        // 3. Navigation & Reset Action Buttons
        JPanel actionRow = new JPanel(new FlowLayout(FlowLayout.CENTER, 14, 0));
        actionRow.setOpaque(false);

        JButton btnNewTx = DashboardFrame.createGradientPillButton("Initiate Another Transaction", 220, 42);
        btnNewTx.addActionListener(e -> resetFormAndShow());
        actionRow.add(btnNewTx);

        JButton btnHome = new JButton("Return to Dashboard \u2192") {
            @Override
            protected void paintComponent(Graphics g) {
                Graphics2D g2 = (Graphics2D) g.create();
                g2.setRenderingHint(RenderingHints.KEY_ANTIALIASING, RenderingHints.VALUE_ANTIALIAS_ON);
                if (getModel().isPressed()) {
                    g2.setColor(new Color(61, 82, 64));
                } else if (getModel().isRollover()) {
                    g2.setColor(new Color(31, 61, 43));
                } else {
                    g2.setColor(new Color(31, 61, 43));
                }
                g2.fillRoundRect(0, 0, getWidth(), getHeight(), 12, 12);
                g2.setColor(new Color(45, 50, 65));
                g2.drawRoundRect(0, 0, getWidth() - 1, getHeight() - 1, 12, 12);
                g2.dispose();
                super.paintComponent(g);
            }
        };
        btnHome.setFont(new Font("Segoe UI", Font.BOLD, 13));
        btnHome.setForeground(COLOR_TEXT_MAIN);
        btnHome.setOpaque(false);
        btnHome.setContentAreaFilled(false);
        btnHome.setBorderPainted(false);
        btnHome.setFocusPainted(false);
        btnHome.setCursor(Cursor.getPredefinedCursor(Cursor.HAND_CURSOR));
        btnHome.setPreferredSize(new Dimension(190, 42));
        btnHome.addActionListener(e -> {
            if (onNavigateToDashboard != null) {
                onNavigateToDashboard.run();
            }
        });
        actionRow.add(btnHome);

        content.add(actionRow);

        JScrollPane scrollPane = new JScrollPane(content);
        scrollPane.setBorder(null);
        scrollPane.setOpaque(false);
        scrollPane.getViewport().setOpaque(false);
        scrollPane.setHorizontalScrollBarPolicy(ScrollPaneConstants.HORIZONTAL_SCROLLBAR_NEVER);
        scrollPane.setVerticalScrollBarPolicy(ScrollPaneConstants.VERTICAL_SCROLLBAR_AS_NEEDED);
        scrollPane.getVerticalScrollBar().setUnitIncrement(16);
        scrollPane.getVerticalScrollBar().setUI(new BaseAppFrame.DarkScrollBarUI());
        return scrollPane;
    }

    private JPanel createReceiptRow(String label, JLabel valLabel) {
        JPanel row = new JPanel(new BorderLayout());
        row.setOpaque(false);
        row.setBorder(BorderFactory.createEmptyBorder(6, 0, 6, 0));

        JLabel lbl = new JLabel(label + "  ");
        lbl.setFont(new Font("Segoe UI", Font.PLAIN, 12));
        lbl.setForeground(COLOR_TEXT_SUBTLE);
        row.add(lbl, BorderLayout.WEST);

        valLabel.setFont(new Font("Segoe UI", Font.BOLD, 13));
        valLabel.setForeground(COLOR_TEXT_MAIN);
        row.add(valLabel, BorderLayout.EAST);
        return row;
    }

    private JPanel createDivider() {
        JPanel div = new JPanel() {
            @Override
            protected void paintComponent(Graphics g) {
                g.setColor(COLOR_BORDER_SUBTLE);
                g.fillRect(0, 0, getWidth(), 1);
            }
        };
        div.setOpaque(false);
        div.setMaximumSize(new Dimension(Short.MAX_VALUE, 1));
        div.setPreferredSize(new Dimension(0, 1));
        return div;
    }

    public void displayResultScreen(TransactionResponse res) {
        String status = res.status() != null ? res.status() : "UNKNOWN";
        boolean approved = "APPROVED".equalsIgnoreCase(status);
        boolean pendingReview = "PENDING_REVIEW".equalsIgnoreCase(status);

        if (pendingReview) {
            lblResultTitle.setText("Transaction Submitted for Review");
            lblResultSubtitle.setText("Your transaction requires administrator review. Balances remain unchanged until evaluated.");
            lblReceiptStatus.setForeground(COLOR_STATUS_PENDING);
        } else if (approved) {
            lblResultTitle.setText("Transaction Approved");
            lblResultSubtitle.setText(res.message() != null ? res.message() : "Your transaction was authorized and settled.");
            lblReceiptStatus.setForeground(COLOR_STATUS_APPROVED);
        } else if ("DECLINED".equalsIgnoreCase(status)) {
            lblResultTitle.setText("Transaction Declined");
            lblResultSubtitle.setText(res.message() != null ? res.message() : "Transaction declined per policy limits.");
            lblReceiptStatus.setForeground(COLOR_STATUS_DECLINED);
        } else {
            lblResultTitle.setText("Transaction Blocked");
            lblResultSubtitle.setText(res.message() != null ? res.message() : "High fraud risk detected. Transaction was halted.");
            lblReceiptStatus.setForeground(COLOR_STATUS_BLOCKED);
        }

        lblReceiptId.setText("#" + (res.transactionId() != null ? res.transactionId() : "---"));
        lblReceiptAmount.setText(DashboardFrame.formatCurrency(res.amount()));
        lblReceiptType.setText(res.transactionType() != null ? res.transactionType() : "---");
        lblReceiptStatus.setText(status);
        lblReceiptTime.setText(res.transactionTime() != null ? res.transactionTime() : "Just now");
        lblReceiptRisk.setText((res.riskAssessment() != null ? res.riskAssessment() : "N/A") + (res.fraudProbability() != null ? " (Score: " + String.format(Locale.US, "%.2f", res.fraudProbability()) + ")" : ""));
        lblReceiptReason.setText(res.detectionReason() != null ? res.detectionReason() : "None");

        if (res.newBalance() != null) {
            lblReceiptBalance.setText(DashboardFrame.formatCurrency(res.newBalance()));
        } else {
            lblReceiptBalance.setText("Unchanged");
        }

        resultBannerCard.repaint();
        cardLayout.show(containerPanel, VIEW_RESULT);
    }

    public void resetFormAndShow() {
        txtAmount.setText("");
        if (txtReceiverAccount != null) {
            txtReceiverAccount.setText("");
        }
        lblValidationError.setText(" ");
        lblProcessingNotice.setText(" ");
        cmbType.setSelectedIndex(0);
        updateLimitNotice();
        updateReceiverFieldVisibility();
        cardLayout.show(containerPanel, VIEW_FORM);
    }

    // =========================================================================
    // GETTERS & NESTED CLASSES (Testing API)
    // =========================================================================

    public JComboBox<TransactionTypeItem> getCmbType() {
        return cmbType;
    }

    public JTextField getTxtAmount() {
        return txtAmount;
    }

    public JLabel getLblValidationError() {
        return lblValidationError;
    }

    public JButton getBtnSubmit() {
        return btnSubmit;
    }

    public JLabel getLblResultTitle() {
        return lblResultTitle;
    }

    public JLabel getLblReceiptStatus() {
        return lblReceiptStatus;
    }

    public JLabel getLblReceiptAmount() {
        return lblReceiptAmount;
    }

    public JLabel getLblReceiptId() {
        return lblReceiptId;
    }

    public JLabel getLblReceiptRisk() {
        return lblReceiptRisk;
    }

    public JLabel getLblReceiptReason() {
        return lblReceiptReason;
    }

    public JLabel getLblReceiptBalance() {
        return lblReceiptBalance;
    }

    public JTextField getTxtReceiverAccount() {
        return txtReceiverAccount;
    }

    public JPanel getReceiverAccountContainer() {
        return receiverAccountContainer;
    }

    public JLabel getLblResultSubtitle() {
        return lblResultSubtitle;
    }

    public static class TransactionTypeItem {
        public final TransactionType type;
        public final String title;
        public final String description;
        public final String limitText;

        public TransactionTypeItem(TransactionType type, String title, String description, String limitText) {
            this.type = type;
            this.title = title;
            this.description = description;
            this.limitText = limitText;
        }

        @Override
        public String toString() {
            return title + " (" + limitText + ")";
        }
    }

    private static class TransactionTypeCellRenderer extends DefaultListCellRenderer {
        @Override
        public Component getListCellRendererComponent(
                JList<?> list, Object value, int index, boolean isSelected, boolean cellHasFocus) {
            JLabel lbl = (JLabel) super.getListCellRendererComponent(list, value, index, isSelected, cellHasFocus);
            if (value instanceof TransactionTypeItem item) {
                lbl.setText(item.title + " — " + item.limitText + " (" + item.description + ")");
            }
            lbl.setFont(new Font("Segoe UI", Font.PLAIN, 12));
            lbl.setBorder(BorderFactory.createEmptyBorder(6, 10, 6, 10));
            if (isSelected) {
                lbl.setBackground(new Color(61, 82, 64));
                lbl.setForeground(Color.WHITE);
            } else {
                lbl.setBackground(COLOR_INPUT_BG);
                lbl.setForeground(COLOR_TEXT_MAIN);
            }
            return lbl;
        }
    }
}
