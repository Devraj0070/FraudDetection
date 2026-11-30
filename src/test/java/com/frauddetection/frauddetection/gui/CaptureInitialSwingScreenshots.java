package com.frauddetection.frauddetection.gui;

import java.awt.Graphics2D;
import java.awt.RenderingHints;
import java.awt.image.BufferedImage;
import java.io.File;
import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;
import javax.imageio.ImageIO;
import javax.swing.SwingUtilities;

import org.junit.jupiter.api.Test;

import com.frauddetection.frauddetection.client.SafePayApiClient;
import com.frauddetection.frauddetection.dto.AdminAlertDto;
import com.frauddetection.frauddetection.dto.AuthResponse;
import com.frauddetection.frauddetection.dto.DashboardResponse;
import com.frauddetection.frauddetection.dto.TransactionSummaryDto;

public class CaptureInitialSwingScreenshots {

    @Test
    void captureAllSwingScreens() throws Exception {
        if (java.awt.GraphicsEnvironment.isHeadless()) {
            return;
        }

        File outDir = new File("screenshots/initial");
        outDir.mkdirs();

        SwingUtilities.invokeAndWait(() -> {
            try {
                SafePayApiClient dummyClient = new SafePayApiClient("http://127.0.0.1:8081");
                AuthResponse customerUser = new AuthResponse(
                        true, "Success", "alex_rivera", "alex.rivera@safepay.internal", "ROLE_USER", "ACC-789012"
                );
                AuthResponse adminUser = new AuthResponse(
                        true, "Success", "admin", "admin@safepay.com", "ROLE_ADMIN", "ACC-ADMIN01"
                );

                // 1. AuthFrame (Login)
                AuthFrame authFrame = new AuthFrame(dummyClient, resp -> {});
                authFrame.setSize(960, 620);
                authFrame.addNotify();
                authFrame.validate();
                saveComponent(authFrame, new File(outDir, "swing_auth_login.png"));

                // 2. Customer DashboardFrame
                DashboardFrame custFrame = new DashboardFrame(dummyClient, customerUser);
                custFrame.setSize(1260, 840);
                custFrame.addNotify();
                custFrame.validate();

                List<TransactionSummaryDto> mockTxns = new ArrayList<>();
                mockTxns.add(new TransactionSummaryDto(101L, new BigDecimal("1450.00"), "TRANSFER", "APPROVED", "2026-11-27 18:30:00"));
                mockTxns.add(new TransactionSummaryDto(102L, new BigDecimal("89.90"), "PAYMENT", "APPROVED", "2026-11-27 15:45:00"));
                mockTxns.add(new TransactionSummaryDto(103L, new BigDecimal("12500.00"), "CASH_OUT", "PENDING_REVIEW", "2026-11-26 21:10:00"));
                custFrame.getDashboardPanel().updateDashboardUi(new DashboardResponse(
                        true, "Success", customerUser.username(), customerUser.role(), customerUser.accountNumber(),
                        "PREMIUM_CHECKING", "ACTIVE", new BigDecimal("84250.00"),
                        42, 39, 1, 2, mockTxns
                ));
                custFrame.validate();
                saveComponent(custFrame, new File(outDir, "swing_customer_dashboard.png"));

                // 3. Customer Transfer Panel
                custFrame.getDashboardPanel().navigateToTransaction();
                custFrame.validate();
                saveComponent(custFrame, new File(outDir, "swing_customer_transfer.png"));

                // 4. Customer History Panel
                custFrame.getDashboardPanel().navigateToHistory();
                if (custFrame.getHistoryPanel() != null) {
                    custFrame.getHistoryPanel().updateTableData(mockTxns);
                }
                custFrame.validate();
                saveComponent(custFrame, new File(outDir, "swing_customer_history.png"));

                // 5. Admin DashboardFrame
                DashboardFrame adminFrame = new DashboardFrame(dummyClient, adminUser);
                adminFrame.setSize(1260, 840);
                adminFrame.addNotify();
                adminFrame.validate();
                adminFrame.getDashboardPanel().updateDashboardUi(new DashboardResponse(
                        true, "Success", adminUser.username(), adminUser.role(), adminUser.accountNumber(),
                        "ADMIN_SURVEILLANCE", "ACTIVE", BigDecimal.ZERO,
                        14820, 14780, 28, 12, mockTxns
                ));
                adminFrame.validate();
                saveComponent(adminFrame, new File(outDir, "swing_admin_dashboard.png"));

                // 6. Admin Fraud Alerts Panel
                adminFrame.getDashboardPanel().navigateToAlerts();
                if (adminFrame.getAdminMonitoringPanel() != null) {
                    List<AdminAlertDto> mockAlerts = new ArrayList<>();
                    mockAlerts.add(new AdminAlertDto(1L, "HIGH_RISK_COMPLETE_DRAIN", "HIGH", "OPEN", "2026-11-27 19:15:22", 9021L, new BigDecimal("49500.00"), "TRANSFER", "PENDING_REVIEW"));
                    mockAlerts.add(new AdminAlertDto(2L, "RAPID_VELOCITY_SPIKE", "MEDIUM", "OPEN", "2026-11-27 18:40:11", 9015L, new BigDecimal("3200.00"), "PAYMENT", "APPROVED"));
                    adminFrame.getAdminMonitoringPanel().setAlertsData(mockAlerts);
                    adminFrame.getAdminMonitoringPanel().setPendingData(mockTxns);
                    adminFrame.getAdminMonitoringPanel().showAlertsView();
                }
                adminFrame.validate();
                saveComponent(adminFrame, new File(outDir, "swing_admin_alerts.png"));

                authFrame.dispose();
                custFrame.dispose();
                adminFrame.dispose();
            } catch (Exception e) {
                e.printStackTrace();
            }
        });
    }

    private void saveComponent(java.awt.Component comp, File file) throws Exception {
        BufferedImage image = new BufferedImage(comp.getWidth(), comp.getHeight(), BufferedImage.TYPE_INT_ARGB);
        Graphics2D g2 = image.createGraphics();
        g2.setRenderingHint(RenderingHints.KEY_ANTIALIASING, RenderingHints.VALUE_ANTIALIAS_ON);
        g2.setRenderingHint(RenderingHints.KEY_TEXT_ANTIALIASING, RenderingHints.VALUE_TEXT_ANTIALIAS_ON);
        g2.setRenderingHint(RenderingHints.KEY_RENDERING, RenderingHints.VALUE_RENDER_QUALITY);
        if (comp instanceof javax.swing.JFrame jf) { jf.getContentPane().paint(g2); } else { comp.paint(g2); }
        g2.dispose();
        ImageIO.write(image, "png", file);
    }
}