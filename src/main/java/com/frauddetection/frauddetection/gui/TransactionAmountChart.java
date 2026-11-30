package com.frauddetection.frauddetection.gui;

import java.awt.BasicStroke;
import java.awt.Color;
import java.awt.Dimension;
import java.awt.Font;
import java.awt.GradientPaint;
import java.awt.Graphics;
import java.awt.Graphics2D;
import java.awt.RenderingHints;
import java.awt.event.MouseAdapter;
import java.awt.event.MouseEvent;
import java.awt.geom.GeneralPath;
import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import javax.swing.JComponent;
import javax.swing.Timer;

import com.frauddetection.frauddetection.dto.TransactionSummaryDto;

/**
 * Custom Java 2D vector chart rendering recent transaction activity with
 * a smooth spline trend curve, Neon Lime area gradient fill, glowing highlight markers,
 * and dark tooltip card matching the SafePay Obsidian design system.
 */
public class TransactionAmountChart extends JComponent {

    private final List<TransactionSummaryDto> transactions = new ArrayList<>();

    // Status & Accent Colors
    public static final Color COLOR_APPROVED = new Color(16, 185, 129);   // #10B981 Emerald
    public static final Color COLOR_BLOCKED = new Color(239, 68, 68);     // #EF4444 Crimson
    public static final Color COLOR_DECLINED = new Color(245, 158, 11);   // #F59E0B Amber
    public static final Color COLOR_PENDING = new Color(245, 158, 11);

    public static final Color COLOR_LIME_PRIMARY = new Color(232, 220, 196); // #C6F36B Neon Lime
    public static final Color COLOR_EMERALD_TREND = COLOR_LIME_PRIMARY;
    public static final Color COLOR_LIME_DIM = new Color(139, 92, 246, 34);
    public static final Color COLOR_PURPLE_PRIMARY = DashboardFrame.COLOR_PURPLE_PRIMARY;
    public static final Color COLOR_PURPLE_LIGHT = new Color(139, 92, 246, 56);

    public static final Color COLOR_GRID_LINE = new Color(28, 35, 29);     // #1C231D Grid Line
    public static final Color COLOR_TEXT_LABEL = new Color(169, 170, 157); // #9AA49A
    public static final Color COLOR_TOOLTIP_BG = new Color(17, 21, 18, 245); // #111512 Glass

    private static final Font FONT_AXIS = new Font("Consolas", Font.PLAIN, 10);
    private static final Font FONT_TOOLTIP_VAL = new Font("Consolas", Font.BOLD, 12);
    private static final Font FONT_TOOLTIP_LABEL = new Font("Segoe UI", Font.PLAIN, 10);
    private static final Font FONT_EMPTY = new Font("Segoe UI", Font.BOLD, 12);

    // Hover tooltip state
    private int hoveredPointIndex = -1;
    private final List<PointInfo> pointCoordinates = new ArrayList<>();

    // Draw-in animation progress (0.0 -> 1.0)
    private double animProgress = 1.0;
    private Timer animTimer;

    public TransactionAmountChart() {
        setPreferredSize(new Dimension(540, 205));
        setMinimumSize(new Dimension(380, 160));
        setOpaque(false);

        initHoverListener();
    }

    private void initHoverListener() {
        MouseAdapter adapter = new MouseAdapter() {
            @Override
            public void mouseMoved(MouseEvent e) {
                int oldIndex = hoveredPointIndex;
                hoveredPointIndex = -1;

                int mx = e.getX();
                int my = e.getY();

                for (int i = 0; i < pointCoordinates.size(); i++) {
                    PointInfo pt = pointCoordinates.get(i);
                    double dist = Math.hypot(mx - pt.x, my - pt.y);
                    if (dist <= 18.0) {
                        hoveredPointIndex = i;
                        break;
                    }
                }

                if (oldIndex != hoveredPointIndex) {
                    repaint();
                }
            }

            @Override
            public void mouseExited(MouseEvent e) {
                if (hoveredPointIndex != -1) {
                    hoveredPointIndex = -1;
                    repaint();
                }
            }
        };
        addMouseListener(adapter);
        addMouseMotionListener(adapter);
    }

    public void setTransactions(List<TransactionSummaryDto> list) {
        this.transactions.clear();
        if (list != null) {
            List<TransactionSummaryDto> copy = new ArrayList<>(list);
            Collections.reverse(copy);
            this.transactions.addAll(copy);
        }

        if (isShowing()) {
            animProgress = 0.1;
            if (animTimer != null && animTimer.isRunning()) {
                animTimer.stop();
            }
            animTimer = new Timer(16, e -> {
                animProgress += 0.08;
                if (animProgress >= 1.0) {
                    animProgress = 1.0;
                    animTimer.stop();
                }
                repaint();
            });
            animTimer.start();
        } else {
            animProgress = 1.0;
        }
    }

    @Override
    public void removeNotify() {
        super.removeNotify();
        if (animTimer != null && animTimer.isRunning()) {
            animTimer.stop();
        }
    }

    @Override
    protected void paintComponent(Graphics g) {
        super.paintComponent(g);
        Graphics2D g2 = (Graphics2D) g.create();
        g2.setRenderingHint(RenderingHints.KEY_ANTIALIASING, RenderingHints.VALUE_ANTIALIAS_ON);
        g2.setRenderingHint(RenderingHints.KEY_TEXT_ANTIALIASING, RenderingHints.VALUE_TEXT_ANTIALIAS_LCD_HRGB);

        int w = getWidth();
        int h = getHeight();

        // Dark card background
        g2.setColor(new Color(23, 47, 34));
        g2.fillRoundRect(0, 0, w, h, 8, 8);
        g2.setColor(new Color(61, 82, 64));
        g2.drawRoundRect(0, 0, w - 1, h - 1, 8, 8);

        if (transactions.isEmpty()) {
            paintEmptyState(g2, w, h);
            g2.dispose();
            return;
        }

        double maxVal = 1000.0;
        for (TransactionSummaryDto tx : transactions) {
            if (tx.amount() != null && tx.amount().doubleValue() > maxVal) {
                maxVal = tx.amount().doubleValue();
            }
        }
        maxVal = Math.ceil(maxVal * 1.25);

        int padLeft = 70;
        int padRight = 30;
        int padTop = 30;
        int padBottom = 32;

        int chartW = w - padLeft - padRight;
        int chartH = h - padTop - padBottom;

        if (chartW <= 0 || chartH <= 0) {
            g2.dispose();
            return;
        }

        // 1. Draw Subtle Dark Grid Lines & Y-Axis Labels
        drawGridAndAxes(g2, padLeft, padRight, padTop, padBottom, chartW, chartH, maxVal);

        // 2. Compute Data Points
        pointCoordinates.clear();
        int n = transactions.size();
        double stepX = n > 1 ? (double) chartW / (n - 1) : chartW / 2.0;

        for (int i = 0; i < n; i++) {
            TransactionSummaryDto tx = transactions.get(i);
            double val = tx.amount() != null ? tx.amount().doubleValue() : 0.0;
            double px = n > 1 ? padLeft + i * stepX : padLeft + chartW / 2.0;
            double normalizedY = (val / maxVal);
            double py = (padTop + chartH) - (normalizedY * chartH * animProgress);
            pointCoordinates.add(new PointInfo(px, py, tx));
        }

        // 3. Draw Spline Area Gradient
        drawSplineArea(g2, pointCoordinates, padTop + chartH);

        // 4. Draw Neon Lime Spline Stroke
        drawSplineLine(g2, pointCoordinates);

        // 5. Draw Point Markers
        drawPointMarkers(g2, pointCoordinates);

        // 6. Draw Hover Tooltip if active
        if (hoveredPointIndex >= 0 && hoveredPointIndex < pointCoordinates.size()) {
            drawTooltip(g2, pointCoordinates.get(hoveredPointIndex), w, h);
        }

        g2.dispose();
    }

    private void drawGridAndAxes(Graphics2D g2, int padLeft, int padRight, int padTop, int padBottom,
                                 int chartW, int chartH, double maxVal) {
        g2.setFont(FONT_AXIS);
        g2.setStroke(new BasicStroke(1.0f));

        int gridLines = 4;
        for (int i = 0; i <= gridLines; i++) {
            int y = padTop + (int) ((double) i / gridLines * chartH);
            g2.setColor(COLOR_GRID_LINE);
            g2.drawLine(padLeft, y, padLeft + chartW, y);

            double labelVal = maxVal * (1.0 - (double) i / gridLines);
            g2.setColor(COLOR_TEXT_LABEL);
            String label = "\u20B9 " + String.format("%,.0f", labelVal);
            g2.drawString(label, 8, y + 4);
        }
    }

    private void drawSplineArea(Graphics2D g2, List<PointInfo> pts, int baselineY) {
        if (pts.size() < 2) return;

        GeneralPath path = new GeneralPath();
        path.moveTo(pts.get(0).x, pts.get(0).y);

        for (int i = 0; i < pts.size() - 1; i++) {
            PointInfo p0 = i > 0 ? pts.get(i - 1) : pts.get(i);
            PointInfo p1 = pts.get(i);
            PointInfo p2 = pts.get(i + 1);
            PointInfo p3 = i < pts.size() - 2 ? pts.get(i + 2) : p2;

            double cp1x = p1.x + (p2.x - p0.x) / 6.0;
            double cp1y = p1.y + (p2.y - p0.y) / 6.0;
            double cp2x = p2.x - (p3.x - p1.x) / 6.0;
            double cp2y = p2.y - (p3.y - p1.y) / 6.0;

            path.curveTo(cp1x, cp1y, cp2x, cp2y, p2.x, p2.y);
        }

        path.lineTo(pts.get(pts.size() - 1).x, baselineY);
        path.lineTo(pts.get(0).x, baselineY);
        path.closePath();

        GradientPaint gp = new GradientPaint(
                0, (float) pts.get(0).y, new Color(139, 92, 246, 48),
                0, baselineY, new Color(139, 92, 246, 0)
        );
        g2.setPaint(gp);
        g2.fill(path);
    }

    private void drawSplineLine(Graphics2D g2, List<PointInfo> pts) {
        if (pts.size() < 2) return;

        GeneralPath path = new GeneralPath();
        path.moveTo(pts.get(0).x, pts.get(0).y);

        for (int i = 0; i < pts.size() - 1; i++) {
            PointInfo p0 = i > 0 ? pts.get(i - 1) : pts.get(i);
            PointInfo p1 = pts.get(i);
            PointInfo p2 = pts.get(i + 1);
            PointInfo p3 = i < pts.size() - 2 ? pts.get(i + 2) : p2;

            double cp1x = p1.x + (p2.x - p0.x) / 6.0;
            double cp1y = p1.y + (p2.y - p0.y) / 6.0;
            double cp2x = p2.x - (p3.x - p1.x) / 6.0;
            double cp2y = p2.y - (p3.y - p1.y) / 6.0;

            path.curveTo(cp1x, cp1y, cp2x, cp2y, p2.x, p2.y);
        }

        // Soft outer glow stroke
        g2.setColor(new Color(139, 92, 246, 40));
        g2.setStroke(new BasicStroke(4.0f, BasicStroke.CAP_ROUND, BasicStroke.JOIN_ROUND));
        g2.draw(path);

        // Core Neon Lime stroke
        g2.setColor(COLOR_LIME_PRIMARY);
        g2.setStroke(new BasicStroke(2.0f, BasicStroke.CAP_ROUND, BasicStroke.JOIN_ROUND));
        g2.draw(path);
    }

    private void drawPointMarkers(Graphics2D g2, List<PointInfo> pts) {
        for (int i = 0; i < pts.size(); i++) {
            PointInfo pt = pts.get(i);
            boolean isHovered = (i == hoveredPointIndex);

            int r = isHovered ? 6 : 4;
            g2.setColor(new Color(18, 41, 29));
            g2.fillOval((int) (pt.x - r), (int) (pt.y - r), r * 2, r * 2);

            g2.setColor(COLOR_LIME_PRIMARY);
            g2.setStroke(new BasicStroke(isHovered ? 2.5f : 1.5f));
            g2.drawOval((int) (pt.x - r), (int) (pt.y - r), r * 2, r * 2);
        }
    }

    private void drawTooltip(Graphics2D g2, PointInfo pt, int w, int h) {
        String amt = "\u20B9 " + String.format("%,.2f", pt.tx.amount() != null ? pt.tx.amount().doubleValue() : 0.0);
        String type = pt.tx.transactionType() != null ? pt.tx.transactionType() : "TRANSACTION";
        String status = pt.tx.status() != null ? pt.tx.status() : "APPROVED";

        int boxW = 145;
        int boxH = 50;
        int boxX = (int) pt.x - boxW / 2;
        int boxY = (int) pt.y - boxH - 12;

        if (boxX < 8) boxX = 8;
        if (boxX + boxW > w - 8) boxX = w - boxW - 8;
        if (boxY < 8) boxY = (int) pt.y + 12;

        g2.setColor(COLOR_TOOLTIP_BG);
        g2.fillRoundRect(boxX, boxY, boxW, boxH, 6, 6);
        g2.setColor(new Color(61, 82, 64));
        g2.drawRoundRect(boxX, boxY, boxW - 1, boxH - 1, 6, 6);

        g2.setFont(FONT_TOOLTIP_VAL);
        g2.setColor(new Color(245, 240, 230));
        g2.drawString(amt, boxX + 10, boxY + 18);

        g2.setFont(FONT_TOOLTIP_LABEL);
        g2.setColor(COLOR_TEXT_LABEL);
        g2.drawString(type + " \u2022 " + status, boxX + 10, boxY + 36);
    }

    private void paintEmptyState(Graphics2D g2, int w, int h) {
        g2.setFont(FONT_EMPTY);
        g2.setColor(COLOR_TEXT_LABEL);
        String msg = "No transaction velocity history recorded.";
        int sw = g2.getFontMetrics().stringWidth(msg);
        g2.drawString(msg, (w - sw) / 2, h / 2 + 5);
    }

    private static class PointInfo {
        final double x, y;
        final TransactionSummaryDto tx;
        PointInfo(double x, double y, TransactionSummaryDto tx) {
            this.x = x;
            this.y = y;
            this.tx = tx;
        }
    }
}
