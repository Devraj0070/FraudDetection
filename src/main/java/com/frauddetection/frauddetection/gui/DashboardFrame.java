package com.frauddetection.frauddetection.gui;

import java.awt.BasicStroke;
import java.awt.BorderLayout;
import java.awt.Color;
import java.awt.Cursor;
import java.awt.Dimension;
import java.awt.Font;
import java.awt.Graphics;
import java.awt.Graphics2D;
import java.awt.RenderingHints;
import java.math.BigDecimal;
import java.util.Locale;
import javax.swing.BorderFactory;
import javax.swing.JButton;
import javax.swing.JFrame;
import javax.swing.JPanel;
import javax.swing.SwingUtilities;

import com.frauddetection.frauddetection.client.SafePayApiClient;
import com.frauddetection.frauddetection.dto.AuthResponse;
import com.frauddetection.frauddetection.dto.DashboardResponse;

/**
 * Top-level Desktop Window Frame for SafePay — AI-Powered Fraud Detection System.
 * Hosts {@link DashboardPanel} inside a 1260x840 native desktop container.
 *
 * Implements the SafePay forest, sand, and restrained purple design system.
 */
public class DashboardFrame extends JFrame {

    // SafePay Design Tokens
    public static final Color COLOR_OBSIDIAN_BG = new Color(18, 41, 29);        // #12291D Deep Forest
    public static final Color COLOR_SURFACE_DARK = new Color(23, 47, 34);       // #172F22 Forest surface
    public static final Color COLOR_CARD_SURFACE = new Color(31, 61, 43);       // #1F3D2B Forest Green
    public static final Color COLOR_CARD_BORDER = new Color(61, 82, 64);
    public static final Color COLOR_LIME_PRIMARY = new Color(232, 220, 196);   // #E8DCC4 Sand Beige
    public static final Color COLOR_LIME_HOVER = new Color(245, 240, 230);     // #F5F0E6 Warm Off-White
    public static final Color COLOR_TEXT_WHITE = new Color(245, 240, 230);
    public static final Color COLOR_TEXT_MUTED = new Color(169, 170, 157);     // #A9AA9D Muted Text

    // Compatibility Token Aliases
    public static final Color COLOR_CANVAS_START = COLOR_OBSIDIAN_BG;
    public static final Color COLOR_CANVAS_END = COLOR_SURFACE_DARK;
    public static final Color COLOR_PURPLE_PRIMARY = new Color(139, 92, 246);
    public static final Color COLOR_PURPLE_DEEP = new Color(73, 49, 111);
    public static final Color COLOR_PURPLE_TEXT = new Color(183, 161, 232);
    public static final Color COLOR_PURPLE_PILL = new Color(139, 92, 246, 28);
    public static final Color COLOR_PURPLE_DARK = new Color(23, 47, 34);
    public static final Color COLOR_PURPLE_ACCENT = COLOR_PURPLE_PRIMARY;
    public static final Color COLOR_MAGENTA = COLOR_PURPLE_PRIMARY;

    public static final Color COLOR_WORKSPACE_BG = COLOR_SURFACE_DARK;
    public static final Color COLOR_HERO_BG = COLOR_CARD_SURFACE;
    public static final Color COLOR_CARD_WHITE = COLOR_CARD_SURFACE;
    public static final Color COLOR_CARD_OUTLINE = COLOR_CARD_BORDER;
    public static final Color COLOR_BORDER_SUBTLE = COLOR_CARD_BORDER;

    public static final Color COLOR_TEXT_MAIN = COLOR_TEXT_WHITE;
    public static final Color COLOR_TEXT_SUBTLE = COLOR_TEXT_MUTED;

    public static final Color COLOR_STATUS_APPROVED = new Color(16, 185, 129);   // #10B981 (Emerald)
    public static final Color COLOR_STATUS_BLOCKED = new Color(239, 68, 68);     // #EF4444 (Crimson)
    public static final Color COLOR_STATUS_DECLINED = new Color(245, 158, 11);   // #F59E0B (Amber)

    public static final String CARD_DASHBOARD = "CARD_DASHBOARD";
    public static final String CARD_TRANSACTION = "CARD_TRANSACTION";
    public static final String CARD_HISTORY = "CARD_HISTORY";
    public static final String CARD_ALERTS = "CARD_ALERTS";
    public static final String CARD_PROFILE = "CARD_PROFILE";

    private final DashboardPanel dashboardPanel;

    public DashboardFrame(SafePayApiClient apiClient, AuthResponse currentUser) {
        super("SafePay — AI-Powered Fraud Detection System");

        this.dashboardPanel = new DashboardPanel(apiClient, currentUser, () -> {
            dispose();
            SwingUtilities.invokeLater(() -> {
                AuthFrame authFrame = new AuthFrame(apiClient, auth -> {
                    DashboardFrame df = new DashboardFrame(apiClient, auth);
                    df.setVisible(true);
                });
                authFrame.setVisible(true);
            });
        });

        setContentPane(dashboardPanel);
        setSize(1260, 840);
        setMinimumSize(new Dimension(1020, 680));
        setLocationRelativeTo(null);
        setDefaultCloseOperation(JFrame.EXIT_ON_CLOSE);
    }

    public DashboardFrame() {
        this(new SafePayApiClient(), null);
    }

    public DashboardPanel getDashboardPanel() {
        return dashboardPanel;
    }

    public boolean isAdmin() {
        return dashboardPanel.isAdmin();
    }

    public TransactionHistoryPanel getHistoryPanel() {
        return dashboardPanel.getHistoryPanel();
    }

    public AdminMonitoringPanel getAdminMonitoringPanel() {
        return dashboardPanel.getAdminMonitoringPanel();
    }

    public TransactionPanel getTransactionPanel() {
        return dashboardPanel.getTransactionPanel();
    }

    public void navigateToHistory() {
        dashboardPanel.navigateToHistory();
    }

    public void navigateToAlerts() {
        dashboardPanel.navigateToAlerts();
    }

    public void navigateToPendingReviews() {
        dashboardPanel.navigateToPendingReviews();
    }

    public void navigateToTransaction() {
        dashboardPanel.navigateToTransaction();
    }

    public void navigateToDashboard() {
        dashboardPanel.navigateToDashboard();
    }

    public void refreshDashboardData() {
        dashboardPanel.refreshDashboardData();
    }

    public void updateDashboardUi(DashboardResponse data) {
        dashboardPanel.updateDashboardUi(data);
    }

    public void setTimeframe(String timeframe) {
        dashboardPanel.setTimeframe(timeframe);
    }

    public void setStatusMessage(String message) {
        dashboardPanel.setStatusMessage(message);
    }

    public void setDatabaseStatus(boolean connected, String detail) {
        dashboardPanel.setDatabaseStatus(connected, detail);
    }

    public void performLogout() {
        dashboardPanel.performLogout();
    }

    // =========================================================================
    // STATIC UI UTILITY METHODS
    // =========================================================================

    public static JPanel createStyledCardPanel() {
        JPanel card = new JPanel() {
            @Override
            protected void paintComponent(Graphics g) {
                super.paintComponent(g);
                Graphics2D g2 = (Graphics2D) g.create();
                g2.setRenderingHint(RenderingHints.KEY_ANTIALIASING, RenderingHints.VALUE_ANTIALIAS_ON);
                int w = getWidth();
                int h = getHeight();

                g2.setColor(COLOR_CARD_SURFACE);
                g2.fillRoundRect(0, 0, w, h, 8, 8);

                g2.setColor(COLOR_CARD_BORDER);
                g2.setStroke(new BasicStroke(1.0f));
                g2.drawRoundRect(0, 0, w - 1, h - 1, 8, 8);
                g2.dispose();
            }
        };
        card.setOpaque(false);
        card.setBorder(BorderFactory.createEmptyBorder(12, 14, 12, 14));
        return card;
    }

    public static JButton createGradientPillButton(String text, int w, int h) {
        JButton btn = new JButton(text) {
            @Override
            protected void paintComponent(Graphics g) {
                Graphics2D g2 = (Graphics2D) g.create();
                g2.setRenderingHint(RenderingHints.KEY_ANTIALIASING, RenderingHints.VALUE_ANTIALIAS_ON);

                boolean hover = getModel().isRollover();
                g2.setColor(hover ? COLOR_LIME_HOVER : COLOR_LIME_PRIMARY);
                g2.fillRoundRect(0, 0, getWidth(), getHeight(), 6, 6);

                g2.dispose();
                super.paintComponent(g);
            }
        };
        btn.setFont(new Font("Segoe UI", Font.BOLD, 11));
        btn.setForeground(new Color(18, 41, 29));
        btn.setPreferredSize(new Dimension(w, h));
        btn.setContentAreaFilled(false);
        btn.setBorderPainted(false);
        btn.setFocusPainted(false);
        btn.setCursor(Cursor.getPredefinedCursor(Cursor.HAND_CURSOR));
        return btn;
    }

    public static String formatCurrency(BigDecimal amount) {
        if (amount == null) return "\u20B9 0.00";
        return String.format(Locale.US, "\u20B9 %,.2f", amount);
    }
}
