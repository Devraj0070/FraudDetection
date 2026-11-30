import fs from 'fs';

console.log("Applying UI refinements to Swing components...");

// =========================================================================
// 1. REFINE DashboardPanel.java
// =========================================================================
let dash = fs.readFileSync('src/main/java/com/frauddetection/frauddetection/gui/DashboardPanel.java', 'utf8');

// Replace FoldedRibbonLogoBadge with SafePayShieldBadge
dash = dash.replace(
  /new FoldedRibbonLogoBadge\(28, 24\)/g,
  'new SafePayShieldBadge(26, 26)'
);

const oldRibbonPattern = /private static class FoldedRibbonLogoBadge extends JComponent \{[\s\S]*?protected void paintComponent\(Graphics g\) \{[\s\S]*?g2\.dispose\(\);\s*\}\s*\}/;

const newShieldClass = `private static class SafePayShieldBadge extends JComponent {
        private final int w;
        private final int h;

        public SafePayShieldBadge(int w, int h) {
            this.w = w;
            this.h = h;
            setPreferredSize(new Dimension(w, h));
            setOpaque(false);
        }

        @Override
        protected void paintComponent(Graphics g) {
            Graphics2D g2 = (Graphics2D) g.create();
            g2.setRenderingHint(RenderingHints.KEY_ANTIALIASING, RenderingHints.VALUE_ANTIALIAS_ON);

            GeneralPath shield = new GeneralPath();
            shield.moveTo(w / 2.0, 2);
            shield.lineTo(w - 3.0, 6);
            shield.quadTo(w - 3.0, h * 0.65, w / 2.0, h - 2.0);
            shield.quadTo(3.0, h * 0.65, 3.0, 6);
            shield.closePath();

            g2.setColor(new Color(198, 243, 107, 35));
            g2.fill(shield);

            g2.setColor(DashboardFrame.COLOR_LIME_PRIMARY);
            g2.setStroke(new BasicStroke(1.8f, BasicStroke.CAP_ROUND, BasicStroke.JOIN_ROUND));
            g2.draw(shield);

            GeneralPath check = new GeneralPath();
            check.moveTo(w * 0.32, h * 0.50);
            check.lineTo(w * 0.46, h * 0.64);
            check.lineTo(w * 0.70, h * 0.36);
            g2.setStroke(new BasicStroke(1.6f, BasicStroke.CAP_ROUND, BasicStroke.JOIN_ROUND));
            g2.draw(check);

            g2.dispose();
        }
    }`;

if (oldRibbonPattern.test(dash)) {
  dash = dash.replace(oldRibbonPattern, newShieldClass);
}

// Hero Subtitles - ensure no truncation
dash = dash.replace(
  'lblHeroSub = new JLabel("Real-time behavioral telemetry, velocity scoring, and pending escrow triage.");',
  'lblHeroSub = new JLabel("Real-time behavioral telemetry, velocity scoring, and pending triage.");'
);
dash = dash.replace(
  'lblHeroSub = new JLabel("Pre-authorization AI models inspect and protect your transfers in real time.");',
  'lblHeroSub = new JLabel("Pre-authorization AI models inspect and protect transfers in real-time.");'
);
dash = dash.replace(
  'hero.setBorder(BorderFactory.createEmptyBorder(14, 22, 14, 190));',
  'hero.setBorder(BorderFactory.createEmptyBorder(14, 20, 14, 175));'
);
dash = dash.replace(
  'hero.setPreferredSize(new Dimension(0, 115));',
  'hero.setPreferredSize(new Dimension(0, 118));'
);

// Fix createActivityChartCard title & pills collision
dash = dash.replace(
  'JLabel lblSub = new JLabel("Real-time volume and transaction velocity");',
  'JLabel lblSub = new JLabel("Real-time volume and velocity \\u2022 AI Monitored");'
);

dash = dash.replace(
  /JLabel lblInfo = new JLabel\("AI Monitored.*?"\);\s*lblInfo\.setFont.*?\s*lblInfo\.setForeground.*?\s*rightPillBlock\.add\(lblInfo\);\s*rightPillBlock\.add\(Box\.createHorizontalStrut\(6\)\);/s,
  ''
);

dash = dash.replace(
  'String[] tfLabels = {"24 Hours", "1 Week", "1 Month", "6 Month", "1 Year"};',
  'String[] tfLabels = {"24H", "7D", "30D", "1Y"};'
);

// RealTransactionCellRenderer - replace unreadable white circle with dark obsidian card badge
dash = dash.replace(
  /g2\.setColor\(fCol\);\s*g2\.fillOval\(0, 3, 20, 20\);\s*g2\.setColor\(Color\.WHITE\);\s*g2\.setFont\(new Font\("Segoe UI", Font\.BOLD, 10\)\);\s*int sw = g2\.getFontMetrics\(\)\.stringWidth\(fBadge\);\s*g2\.drawString\(fBadge, \(20 - sw\) \/ 2, 17\);/,
  `g2.setColor(new Color(25, 31, 26));
                    g2.fillRoundRect(0, 3, 22, 22, 6, 6);
                    g2.setColor(new Color(41, 49, 42));
                    g2.drawRoundRect(0, 3, 21, 21, 6, 6);
                    g2.setColor(fCol);
                    g2.setFont(new Font("Segoe UI", Font.BOLD, 10));
                    int sw = g2.getFontMetrics().stringWidth(fBadge);
                    g2.drawString(fBadge, (22 - sw) / 2, 18);`
);

// Fix createPaymentRow - use dark text for light/lime colors
dash = dash.replace(
  /g2\.setColor\(col\);\s*g2\.fillOval\(0, 2, 22, 22\);\s*g2\.setColor\(Color\.WHITE\);\s*g2\.setFont\(new Font\("Segoe UI", Font\.BOLD, 9\)\);\s*int sw = g2\.getFontMetrics\(\)\.stringWidth\(initial\);\s*g2\.drawString\(initial, \(22 - sw\) \/ 2, 16\);/,
  `g2.setColor(col);
                g2.fillOval(0, 2, 22, 22);
                boolean isDarkBg = col.equals(DashboardFrame.COLOR_STATUS_BLOCKED);
                g2.setColor(isDarkBg ? Color.WHITE : new Color(9, 11, 10));
                g2.setFont(new Font("Segoe UI", Font.BOLD, 10));
                int sw = g2.getFontMetrics().stringWidth(initial);
                g2.drawString(initial, (22 - sw) / 2, 17);`
);

// Fix Status bar text and database active indicator
dash = dash.replace(
  'setStatusMessage("SafePay Dashboard Ready � Connected to " + apiClient.getBaseUrl());',
  'setStatusMessage("SafePay Dashboard Ready \\u2022 Connected to REST Backend");'
);
dash = dash.replace(
  'setStatusMessage("Fetching real-time account data from backend...");',
  'setStatusMessage("SafePay Core Connected \\u2022 Live Telemetry Active");'
);
dash = dash.replace(
  /lblDbStatus = new JLabel\(".*?Database Active"\);/,
  'lblDbStatus = new JLabel("\\u25CF  Database Active");'
);

// Admin mode pending review subtitle
dash = dash.replace(
  'JLabel lblS = new JLabel("Transactions awaiting manual fraud investigation.");',
  'JLabel lblS = new JLabel("Awaiting manual fraud investigation.");'
);

// Clean unicode arrows and bullets
dash = dash.replace(/→/g, '\\u2192');
dash = dash.replace(/₹/g, '\\u20B9');
dash = dash.replace(/•/g, '\\u2022');
dash = dash.replace(/� /g, '\\u25CF');

fs.writeFileSync('src/main/java/com/frauddetection/frauddetection/gui/DashboardPanel.java', dash, 'utf8');
console.log('? DashboardPanel.java refined.');

// =========================================================================
// 2. REFINE AdminMonitoringPanel.java
// =========================================================================
let admin = fs.readFileSync('src/main/java/com/frauddetection/frauddetection/gui/AdminMonitoringPanel.java', 'utf8');

// Widen Anomaly Type column from 170 to 240px to eliminate IRREGULAR_AMOUNT_DEVIATION clipping
admin = admin.replace(
  'alertsTable.getColumnModel().getColumn(1).setPreferredWidth(170); // Anomaly Type',
  'alertsTable.getColumnModel().getColumn(1).setPreferredWidth(240); // Anomaly Type (No truncation)\n        alertsTable.getColumnModel().getColumn(1).setMinWidth(210);'
);

// Shorten hint to prevent truncation at 'de'
admin = admin.replace(
  'JLabel lblHint = new JLabel("Double-click any alert row to view investigation and transaction details");',
  'JLabel lblHint = new JLabel("Double-click alert row to inspect investigation details");'
);

// Search input placeholder
admin = admin.replace(
  /txtSearch = new JTextField\(\);\s*txtSearch\.setFont\(new Font\("Segoe UI", Font\.PLAIN, 11\)\);\s*txtSearch\.setBackground\(COLOR_INPUT_BG\);/,
  `txtSearch = new JTextField(15) {
            @Override
            protected void paintComponent(Graphics g) {
                super.paintComponent(g);
                if (getText().isEmpty() && !isFocusOwner()) {
                    Graphics2D g2 = (Graphics2D) g.create();
                    g2.setRenderingHint(RenderingHints.KEY_TEXT_ANTIALIASING, RenderingHints.VALUE_TEXT_ANTIALIAS_ON);
                    g2.setColor(new Color(154, 164, 154));
                    g2.setFont(getFont());
                    g2.drawString("Filter by ID, Anomaly...", 8, 20);
                    g2.dispose();
                }
            }
        };
        txtSearch.setFont(new Font("Segoe UI", Font.PLAIN, 11));
        txtSearch.setForeground(COLOR_TEXT_MAIN);
        txtSearch.setCaretColor(COLOR_TEXT_MAIN);
        txtSearch.setBackground(COLOR_INPUT_BG);`
);

// Apply DarkScrollBarUI to table scrollbars
admin = admin.replace(
  'JScrollPane alertsScroll = new JScrollPane(alertsTable);',
  'JScrollPane alertsScroll = new JScrollPane(alertsTable);\n        alertsScroll.getVerticalScrollBar().setUI(new BaseAppFrame.DarkScrollBarUI());'
);
admin = admin.replace(
  'JScrollPane pendingScroll = new JScrollPane(pendingTable);',
  'JScrollPane pendingScroll = new JScrollPane(pendingTable);\n        pendingScroll.getVerticalScrollBar().setUI(new BaseAppFrame.DarkScrollBarUI());'
);

admin = admin.replace(/→/g, '\\u2192');
admin = admin.replace(/₹/g, '\\u20B9');
admin = admin.replace(/•/g, '\\u2022');

fs.writeFileSync('src/main/java/com/frauddetection/frauddetection/gui/AdminMonitoringPanel.java', admin, 'utf8');
console.log('? AdminMonitoringPanel.java refined.');

// =========================================================================
// 3. REFINE TransactionHistoryPanel.java
// =========================================================================
let hist = fs.readFileSync('src/main/java/com/frauddetection/frauddetection/gui/TransactionHistoryPanel.java', 'utf8');

// Apply DarkScrollBarUI to outer scrollPane and inner tableScroll
hist = hist.replace(
  'scrollPane.getVerticalScrollBar().setUnitIncrement(16);',
  'scrollPane.getVerticalScrollBar().setUnitIncrement(16);\n        scrollPane.getVerticalScrollBar().setUI(new BaseAppFrame.DarkScrollBarUI());'
);
hist = hist.replace(
  'JScrollPane tableScroll = new JScrollPane(transactionTable);',
  'JScrollPane tableScroll = new JScrollPane(transactionTable);\n        tableScroll.getVerticalScrollBar().setUI(new BaseAppFrame.DarkScrollBarUI());'
);

// Fix Apply Filters button: high contrast dark text on neon lime
hist = hist.replace(
  /btnApplyFilters = new JButton\("Apply Filters"\) \{[\s\S]*?int sh = g2\.getFontMetrics\(\)\.getAscent\(\);\s*g2\.drawString\(getText\(\), \(getWidth\(\) - sw\) \/ 2, \(getHeight\(\) \+ sh\) \/ 2 - 2\);\s*g2\.dispose\(\);\s*\}\s*\};/,
  `btnApplyFilters = new JButton("Apply Filters") {
            @Override
            protected void paintComponent(Graphics g) {
                Graphics2D g2 = (Graphics2D) g.create();
                g2.setRenderingHint(RenderingHints.KEY_ANTIALIASING, RenderingHints.VALUE_ANTIALIAS_ON);
                boolean hover = getModel().isRollover();
                g2.setColor(hover ? DashboardFrame.COLOR_LIME_HOVER : DashboardFrame.COLOR_LIME_PRIMARY);
                g2.fillRoundRect(0, 0, getWidth(), getHeight(), 16, 16);
                g2.setColor(new Color(9, 11, 10));
                g2.setFont(getFont());
                int sw = g2.getFontMetrics().stringWidth(getText());
                int sh = g2.getFontMetrics().getAscent();
                g2.drawString(getText(), (getWidth() - sw) / 2, (getHeight() + sh) / 2 - 2);
                g2.dispose();
            }
        };`
);

// Shorten subtitle to avoid truncation
hist = hist.replace(
  'JLabel lblHint = new JLabel("Double-click any transaction or select to inspect AI assessment details");',
  'JLabel lblHint = new JLabel("Double-click transaction to inspect AI risk assessment");'
);

hist = hist.replace(/→/g, '\\u2192');
hist = hist.replace(/₹/g, '\\u20B9');
hist = hist.replace(/•/g, '\\u2022');

fs.writeFileSync('src/main/java/com/frauddetection/frauddetection/gui/TransactionHistoryPanel.java', hist, 'utf8');
console.log('? TransactionHistoryPanel.java refined.');

// =========================================================================
// 4. REFINE TransactionPanel.java
// =========================================================================
let txn = fs.readFileSync('src/main/java/com/frauddetection/frauddetection/gui/TransactionPanel.java', 'utf8');

// Widen right sidebar from 340 to 365 to prevent any text clipping
txn = txn.replace(
  'container.setPreferredSize(new Dimension(340, 0));',
  'container.setPreferredSize(new Dimension(365, 0));'
);

// Policy limit notice clean wording
txn = txn.replace(
  'lblLimitNotice.setText("Policy limit for " + item.type.name() + " is " + item.limitText + ".");',
  'lblLimitNotice.setText("Policy limit: Max " + item.limitText.replace("Max ", "").trim() + " per " + item.title + " operation.");'
);

// Replace broken UTF-8 bullets and symbols
txn = txn.replace(/₹/g, '\\u20B9');
txn = txn.replace(/•/g, '\\u2022');
txn = txn.replace(/→/g, '\\u2192');

// Clean bullets in AI Security Card
txn = txn.replace(
  'secCard.add(createBulletPoint("Instant atomic balance deduction on APPROVED"));',
  'secCard.add(createBulletPoint("Instant atomic balance debit on APPROVED"));'
);

fs.writeFileSync('src/main/java/com/frauddetection/frauddetection/gui/TransactionPanel.java', txn, 'utf8');
console.log('? TransactionPanel.java refined.');

// =========================================================================
// 5. REFINE AuthFrame.java
// =========================================================================
let auth = fs.readFileSync('src/main/java/com/frauddetection/frauddetection/gui/AuthFrame.java', 'utf8');

// Subtitle
auth = auth.replace(
  'JLabel lblSub = new JLabel("Autonomous Pre-Authorization Transaction Defense");',
  'JLabel lblSub = new JLabel("Autonomous Pre-Authorization Defense");'
);

// Switch links
auth = auth.replace(
  'JLabel lblSwitch = new JLabel("Don\'t have an account? Open SafePay Account");',
  'JLabel lblSwitch = new JLabel("Don\'t have an account? Register");'
);

// Eye toggle button: clean text without brackets
auth = auth.replace(
  'JButton btn = new JButton("[Show]") {',
  'JButton btn = new JButton("Show") {'
);
auth = auth.replace(
  'btn.setText("[Hide]");',
  'btn.setText("Hide");'
);
auth = auth.replace(
  'btn.setText("[Show]");',
  'btn.setText("Show");'
);
auth = auth.replace(
  "target.setEchoChar('•');",
  "target.setEchoChar('\\u2022');"
);
auth = auth.replace(
  "target.setEchoChar('�');",
  "target.setEchoChar('\\u2022');"
);

// Security bullets
auth = auth.replace(/•/g, '\\u2022');
auth = auth.replace(/→/g, '\\u2192');
auth = auth.replace(/₹/g, '\\u20B9');

fs.writeFileSync('src/main/java/com/frauddetection/frauddetection/gui/AuthFrame.java', auth, 'utf8');
console.log('? AuthFrame.java refined.');

console.log("All Swing refinements applied successfully!");
