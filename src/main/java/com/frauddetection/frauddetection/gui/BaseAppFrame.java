package com.frauddetection.frauddetection.gui;

import java.awt.BorderLayout;
import java.awt.Color;
import java.awt.Dimension;
import java.awt.FlowLayout;
import java.awt.Font;
import java.awt.Graphics;
import java.awt.Graphics2D;
import java.awt.Rectangle;
import java.awt.RenderingHints;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import javax.swing.BorderFactory;
import javax.swing.JButton;
import javax.swing.JComponent;
import javax.swing.JFrame;
import javax.swing.JLabel;
import javax.swing.JOptionPane;
import javax.swing.JPanel;
import javax.swing.Timer;
import javax.swing.plaf.basic.BasicScrollBarUI;

/**
 * Abstract base JFrame establishing the SafePay unified fintech design system:
 * - Deep forest canvas and layered forest surfaces
 * - Sand beige actions and warm off-white text
 * - Electric purple used as a restrained accent
 * - Semantic Indicators: Emerald (#10B981), Amber (#F59E0B), Crimson (#EF4444)
 */
public abstract class BaseAppFrame extends JFrame {

    // SafePay Unified Design Tokens
    public static final Color COLOR_BG_DARK = new Color(18, 41, 29);            // #12291D Deep Forest
    public static final Color COLOR_BG_SURFACE = new Color(23, 47, 34);          // #172F22 Forest surface
    public static final Color COLOR_CARD_BG = new Color(31, 61, 43);             // #1F3D2B Forest Green
    public static final Color COLOR_CARD_BORDER = new Color(61, 82, 64);         // Muted forest border
    public static final Color COLOR_BORDER_STRONG = new Color(91, 113, 91);      // Focused outline
    public static final Color COLOR_NEON_LIME = new Color(232, 220, 196);        // #E8DCC4 Sand Beige
    public static final Color COLOR_MUTED_LIME = new Color(216, 200, 168);       // Muted Sand
    public static final Color COLOR_TEXT_PRIMARY = new Color(245, 240, 230);     // #F5F0E6 Warm Off-White
    public static final Color COLOR_TEXT_MUTED = new Color(169, 170, 157);       // #A9AA9D Muted Text

    // Semantic status indicators independent of brand accent
    public static final Color COLOR_STATUS_GREEN = new Color(16, 185, 129);    // #10B981 Emerald
    public static final Color COLOR_STATUS_AMBER = new Color(245, 158, 11);    // #F59E0B Amber
    public static final Color COLOR_STATUS_ROSE = new Color(239, 68, 68);      // #EF4444 Crimson
    public static final Color COLOR_STATUS_RED = COLOR_STATUS_ROSE;
    public static final Color COLOR_STATUS_SKY = new Color(56, 189, 248);
    public static final Color COLOR_ACCENT_BLUE = new Color(139, 92, 246); // #8B5CF6 Electric Purple

    // Standardized Fonts
    public static final Font FONT_TITLE = new Font("Segoe UI", Font.BOLD, 16);
    public static final Font FONT_HEADER = FONT_TITLE;
    public static final Font FONT_SUBTITLE = new Font("Segoe UI", Font.PLAIN, 12);
    public static final Font FONT_REGULAR = new Font("Segoe UI", Font.PLAIN, 12);
    public static final Font FONT_BOLD = new Font("Segoe UI", Font.BOLD, 12);
    public static final Font FONT_SMALL = new Font("Segoe UI", Font.PLAIN, 11);
    public static final Font FONT_MONO = new Font("Consolas", Font.PLAIN, 12);
    public static final Font FONT_MONO_BOLD = new Font("Consolas", Font.BOLD, 12);

    private final JLabel statusTextLabel = new JLabel("SafePay Security Shield Ready");
    private final JLabel dbStatusLabel = new JLabel("JDBC: Checking...");
    private final JLabel clockLabel = new JLabel();

    public BaseAppFrame(String title) {
        super(title);
        setDefaultCloseOperation(JFrame.DISPOSE_ON_CLOSE);
        setBackground(COLOR_BG_DARK);
        getContentPane().setBackground(COLOR_BG_DARK);
    }

    /**
     * Initializes and returns the standardized application status bar.
     */
    protected JPanel createStatusBar() {
        JPanel statusBar = new JPanel(new BorderLayout());
        statusBar.setBackground(COLOR_BG_SURFACE);
        statusBar.setBorder(BorderFactory.createCompoundBorder(
                BorderFactory.createMatteBorder(1, 0, 0, 0, COLOR_CARD_BORDER),
                BorderFactory.createEmptyBorder(6, 16, 6, 16)
        ));

        statusTextLabel.setForeground(COLOR_TEXT_MUTED);
        statusTextLabel.setFont(FONT_REGULAR);
        statusBar.add(statusTextLabel, BorderLayout.WEST);

        JPanel rightPanel = new JPanel(new FlowLayout(FlowLayout.RIGHT, 18, 0));
        rightPanel.setOpaque(false);

        dbStatusLabel.setForeground(COLOR_STATUS_GREEN);
        dbStatusLabel.setFont(FONT_BOLD);
        rightPanel.add(dbStatusLabel);

        clockLabel.setForeground(COLOR_TEXT_MUTED);
        clockLabel.setFont(FONT_MONO);
        rightPanel.add(clockLabel);

        DateTimeFormatter timeFormatter = DateTimeFormatter.ofPattern("HH:mm:ss");
        Timer timer = new Timer(1000, e -> clockLabel.setText(LocalDateTime.now().format(timeFormatter)));
        timer.setInitialDelay(0);
        timer.start();

        statusBar.add(rightPanel, BorderLayout.EAST);
        return statusBar;
    }

    public void setStatusMessage(String message) {
        statusTextLabel.setText(message);
    }

    public void setDatabaseStatus(boolean connected, String details) {
        if (connected) {
            dbStatusLabel.setText("[OK] JDBC: Connected (" + details + ")");
            dbStatusLabel.setForeground(COLOR_STATUS_GREEN);
        } else {
            dbStatusLabel.setText("[OFFLINE] JDBC: Disconnected (" + details + ")");
            dbStatusLabel.setForeground(COLOR_STATUS_AMBER);
        }
    }

    public void showInfo(String message, String title) {
        JOptionPane.showMessageDialog(this, message, title, JOptionPane.INFORMATION_MESSAGE);
    }

    public void showWarning(String message, String title) {
        JOptionPane.showMessageDialog(this, message, title, JOptionPane.WARNING_MESSAGE);
    }

    public void showError(String message, String title) {
        JOptionPane.showMessageDialog(this, message, title, JOptionPane.ERROR_MESSAGE);
    }

    /**
     * Modern dark scrollbar UI matching SafePay obsidian styling.
     */
    public static class DarkScrollBarUI extends BasicScrollBarUI {
        @Override
        protected void configureScrollBarColors() {
            this.thumbColor = COLOR_CARD_BORDER;
            this.trackColor = COLOR_BG_SURFACE;
        }

        @Override
        protected JButton createDecreaseButton(int orientation) {
            return createZeroButton();
        }

        @Override
        protected JButton createIncreaseButton(int orientation) {
            return createZeroButton();
        }

        private JButton createZeroButton() {
            JButton b = new JButton();
            b.setPreferredSize(new Dimension(0, 0));
            b.setMinimumSize(new Dimension(0, 0));
            b.setMaximumSize(new Dimension(0, 0));
            return b;
        }

        @Override
        protected void paintThumb(Graphics g, JComponent c, Rectangle thumbBounds) {
            if (thumbBounds.isEmpty() || !scrollbar.isEnabled()) {
                return;
            }
            Graphics2D g2 = (Graphics2D) g.create();
            g2.setRenderingHint(RenderingHints.KEY_ANTIALIASING, RenderingHints.VALUE_ANTIALIAS_ON);
            g2.setColor(isThumbRollover() ? COLOR_BORDER_STRONG : COLOR_CARD_BORDER);
            g2.fillRoundRect(thumbBounds.x + 2, thumbBounds.y + 2, thumbBounds.width - 4, thumbBounds.height - 4, 4, 4);
            g2.dispose();
        }

        @Override
        protected void paintTrack(Graphics g, JComponent c, Rectangle trackBounds) {
            Graphics2D g2 = (Graphics2D) g.create();
            g2.setColor(COLOR_BG_SURFACE);
            g2.fillRect(trackBounds.x, trackBounds.y, trackBounds.width, trackBounds.height);
            g2.dispose();
        }
    }
}
