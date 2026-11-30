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
import com.frauddetection.frauddetection.dto.TransactionResponse;
import com.frauddetection.frauddetection.dto.TransactionSummaryDto;

public class CaptureFinalSwingScreenshots {

    @Test
    void captureAllFinalSwingScreens() throws Exception {
        System.setProperty("awt.useSystemAAFontSettings", "on");
        System.setProperty("swing.aatext", "true");
        if (java.awt.GraphicsEnvironment.isHeadless()) {
            return;
        }

        File outDir = new File("screenshots/final");
        outDir.mkdirs();

        SwingUtilities.invokeAndWait(() -> {
            try {
                SafePayApiClient dummyClient = new SafePayApiClient("http://127.0.0.1:8080");
                AuthResponse customerUser = new AuthResponse(
                        true, "Success", "alex_rivera", "alex.rivera@safepay.internal", "ROLE_USER", "ACC-789012"
                );
                AuthResponse adminUser = new AuthResponse(
                        true, "Success", "admin", "admin@safepay.com", "ROLE_ADMIN", "ACC-ADMIN01"
                );

                List<TransactionSummaryDto> mockTxns = new ArrayList<>();
                mockTxns.add(new TransactionSummaryDto(101L, new BigDecimal("1450.00"), "TRANSFER", "APPROVED", "2026-11-28 14:30:00"));
                mockTxns.add(new TransactionSummaryDto(102L, new BigDecimal("89.90"), "PAYMENT", "APPROVED", "2026-11-28 12:15:00"));
                mockTxns.add(new TransactionSummaryDto(103L, new BigDecimal("12500.00"), "CASH_OUT", "PENDING_REVIEW", "2026-11-28 09:10:00"));
                mockTxns.add(new TransactionSummaryDto(104L, new BigDecimal("49500.00"), "TRANSFER", "BLOCKED", "2026-11-27 22:45:00"));

                // =========================================================================
                // 1. STANDARD RESOLUTION (1260 x 840)
                // =========================================================================

                // 1a. AuthFrame (Login)
                AuthFrame authFrame = new AuthFrame(dummyClient, resp -> {});
                authFrame.setSize(1040, 680);
                authFrame.addNotify();
                authFrame.validate();
                saveComponent(authFrame, new File(outDir, "swing_auth_login.png"));

                // 1b. AuthFrame (Register)
                authFrame.showRegisterCard();
                authFrame.validate();
                saveComponent(authFrame, new File(outDir, "swing_auth_register.png"));

                // 2. Customer DashboardFrame (Overview)
                DashboardFrame custFrame = new DashboardFrame(dummyClient, customerUser);
                custFrame.setSize(1260, 840);
                custFrame.addNotify();
                custFrame.validate();

                custFrame.getDashboardPanel().updateDashboardUi(new DashboardResponse(
                        true, "Success", customerUser.username(), customerUser.role(), customerUser.accountNumber(),
                        "TITANIUM_CHECKING", "ACTIVE", new BigDecimal("84250.00"),
                        42, 39, 1, 2, mockTxns
                ));
                custFrame.validate();
                saveComponent(custFrame, new File(outDir, "swing_customer_dashboard.png"));

                // 3a. Customer Transfer Panel
                custFrame.getDashboardPanel().navigateToTransaction();
                custFrame.validate();
                saveComponent(custFrame, new File(outDir, "swing_customer_transfer.png"));

                // 3b. Customer Transfer Result Receipt
                TransactionResponse sampleApproved = new TransactionResponse(
                        true, "Transaction authorized by SafePay AI Engine.", 9042L,
                        new BigDecimal("15000.00"), "TRANSFER", "APPROVED",
                        "2026-11-28 15:30:00", "Normal Behavioral Pattern", "LOW",
                        0.02, new BigDecimal("69250.00")
                );
                custFrame.getTransactionPanel().displayResultScreen(sampleApproved);
                custFrame.validate();
                saveComponent(custFrame, new File(outDir, "swing_customer_transfer_result.png"));
                custFrame.getTransactionPanel().resetFormAndShow();

                // 4. Customer History Panel
                custFrame.getDashboardPanel().navigateToHistory();
                if (custFrame.getHistoryPanel() != null) {
                    custFrame.getHistoryPanel().updateTableData(mockTxns);
                }
                custFrame.validate();
                saveComponent(custFrame, new File(outDir, "swing_customer_history.png"));

                // 5. Admin DashboardFrame (Overview)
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

                // 6a. Admin Fraud Alerts Panel
                adminFrame.getDashboardPanel().navigateToAlerts();
                List<AdminAlertDto> mockAlerts = new ArrayList<>();
                mockAlerts.add(new AdminAlertDto(1L, "HIGH_RISK_COMPLETE_DRAIN", "HIGH", "OPEN", "2026-11-28 14:15:22", 9021L, new BigDecimal("49500.00"), "TRANSFER", "PENDING_REVIEW"));
                mockAlerts.add(new AdminAlertDto(2L, "RAPID_VELOCITY_SPIKE", "MEDIUM", "OPEN", "2026-11-28 13:40:11", 9015L, new BigDecimal("3200.00"), "PAYMENT", "APPROVED"));
                mockAlerts.add(new AdminAlertDto(3L, "IRREGULAR_AMOUNT_DEVIATION", "LOW", "RESOLVED", "2026-11-28 10:12:05", 8990L, new BigDecimal("750.00"), "DEBIT", "APPROVED"));

                if (adminFrame.getAdminMonitoringPanel() != null) {
                    adminFrame.getAdminMonitoringPanel().setAlertsData(mockAlerts);
                    adminFrame.getAdminMonitoringPanel().setPendingData(mockTxns);
                    adminFrame.getAdminMonitoringPanel().showAlertsView();
                }
                adminFrame.validate();
                saveComponent(adminFrame, new File(outDir, "swing_admin_alerts.png"));

                // 6b. Admin Pending Reviews View
                if (adminFrame.getAdminMonitoringPanel() != null) {
                    adminFrame.getAdminMonitoringPanel().showPendingView();
                }
                adminFrame.validate();
                saveComponent(adminFrame, new File(outDir, "swing_admin_pending_reviews.png"));

                // =========================================================================
                // 2. RESPONSIVE SMALL WINDOW (1024 x 700)
                // =========================================================================
                authFrame.setSize(1024, 700);
                authFrame.showLoginCard();
                authFrame.validate();
                saveComponent(authFrame, new File(outDir, "swing_auth_login_small.png"));

                custFrame.setSize(1024, 700);
                custFrame.getDashboardPanel().navigateToDashboard();
                custFrame.validate();
                saveComponent(custFrame, new File(outDir, "swing_customer_dashboard_small.png"));

                custFrame.getDashboardPanel().navigateToTransaction();
                custFrame.validate();
                saveComponent(custFrame, new File(outDir, "swing_customer_transfer_small.png"));

                adminFrame.setSize(1024, 700);
                adminFrame.getDashboardPanel().navigateToDashboard();
                adminFrame.validate();
                saveComponent(adminFrame, new File(outDir, "swing_admin_dashboard_small.png"));

                adminFrame.getDashboardPanel().navigateToAlerts();
                if (adminFrame.getAdminMonitoringPanel() != null) {
                    adminFrame.getAdminMonitoringPanel().showAlertsView();
                }
                adminFrame.validate();
                saveComponent(adminFrame, new File(outDir, "swing_admin_alerts_small.png"));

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
        if (comp instanceof javax.swing.JFrame jf) {
            jf.getContentPane().paint(g2);
        } else {
            comp.paint(g2);
        }
        g2.dispose();
        ImageIO.write(image, "png", file);
    }
}
