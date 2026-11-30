import fs from 'fs';

console.log("Applying pass 2 refinements to Swing UI...");

// =========================================================================
// 1. TransactionPanel.java - Alignment and wrapping
// =========================================================================
let txn = fs.readFileSync('src/main/java/com/frauddetection/frauddetection/gui/TransactionPanel.java', 'utf8');

// Fix updateLimitNotice
txn = txn.replace(
  /lblLimitNotice\.setText\("Policy limit: Max .*?"\);/,
  'lblLimitNotice.setText("Policy limit: " + item.limitText + " per operation.");'
);

// Fix createBulletPoint to use BorderLayout and explicit alignment
const oldBulletFunc = `    private JPanel createBulletPoint(String text) {
        JPanel row = new JPanel(new FlowLayout(FlowLayout.LEFT, 8, 0));
        row.setOpaque(false);

        JLabel dot = new JLabel("\\u2022");
        dot.setFont(new Font("Segoe UI", Font.BOLD, 14));
        dot.setForeground(COLOR_STATUS_APPROVED);
        row.add(dot);

        JLabel lbl = new JLabel(text);
        lbl.setFont(new Font("Segoe UI", Font.PLAIN, 11));
        lbl.setForeground(COLOR_TEXT_SUBTLE);
        row.add(lbl);
        return row;
    }`;

const newBulletFunc = `    private JPanel createBulletPoint(String text) {
        JPanel row = new JPanel(new BorderLayout(8, 0));
        row.setOpaque(false);
        row.setAlignmentX(Component.LEFT_ALIGNMENT);
        row.setMaximumSize(new Dimension(Integer.MAX_VALUE, 26));

        JLabel dot = new JLabel("\\u2022");
        dot.setFont(new Font("Segoe UI", Font.BOLD, 14));
        dot.setForeground(COLOR_STATUS_APPROVED);
        row.add(dot, BorderLayout.WEST);

        JLabel lbl = new JLabel(text);
        lbl.setFont(new Font("Segoe UI", Font.PLAIN, 11));
        lbl.setForeground(COLOR_TEXT_SUBTLE);
        row.add(lbl, BorderLayout.CENTER);
        return row;
    }`;

if (txn.includes('JPanel row = new JPanel(new FlowLayout(FlowLayout.LEFT, 8, 0));')) {
  txn = txn.replace(oldBulletFunc, newBulletFunc);
}

// Add alignments to limitsCard, secCard, titles, rows
txn = txn.replace(
  'limitsCard.setLayout(new BoxLayout(limitsCard, BoxLayout.Y_AXIS));',
  'limitsCard.setLayout(new BoxLayout(limitsCard, BoxLayout.Y_AXIS));\n        limitsCard.setAlignmentX(Component.LEFT_ALIGNMENT);'
);
txn = txn.replace(
  'secCard.setLayout(new BoxLayout(secCard, BoxLayout.Y_AXIS));',
  'secCard.setLayout(new BoxLayout(secCard, BoxLayout.Y_AXIS));\n        secCard.setAlignmentX(Component.LEFT_ALIGNMENT);'
);
txn = txn.replace(
  'lblLimitsTitle.setForeground(COLOR_TEXT_MAIN);',
  'lblLimitsTitle.setForeground(COLOR_TEXT_MAIN);\n        lblLimitsTitle.setAlignmentX(Component.LEFT_ALIGNMENT);'
);
txn = txn.replace(
  'lblSecTitle.setForeground(COLOR_TEXT_MAIN);',
  'lblSecTitle.setForeground(COLOR_TEXT_MAIN);\n        lblSecTitle.setAlignmentX(Component.LEFT_ALIGNMENT);'
);
txn = txn.replace(
  'container.setLayout(new BoxLayout(container, BoxLayout.Y_AXIS));',
  'container.setLayout(new BoxLayout(container, BoxLayout.Y_AXIS));\n        container.setAlignmentX(Component.LEFT_ALIGNMENT);'
);
txn = txn.replace(
  'row.add(lblVal, BorderLayout.EAST);',
  'row.add(lblVal, BorderLayout.EAST);\n        row.setAlignmentX(Component.LEFT_ALIGNMENT);\n        row.setMaximumSize(new Dimension(Integer.MAX_VALUE, 36));'
);

fs.writeFileSync('src/main/java/com/frauddetection/frauddetection/gui/TransactionPanel.java', txn, 'utf8');
console.log('? TransactionPanel.java alignment fixed.');

// =========================================================================
// 2. AuthFrame.java - Alignment and centering
// =========================================================================
let auth = fs.readFileSync('src/main/java/com/frauddetection/frauddetection/gui/AuthFrame.java', 'utf8');

// Subtitle
auth = auth.replace(
  'JLabel lblSub = new JLabel("Autonomous Pre-Authorization Defense");',
  'JLabel lblSub = new JLabel("Autonomous Pre-Authorization Defense System");'
);

// Fix switch link centering via wrapper panel
auth = auth.replace(
  /JLabel lblSwitch = new JLabel\("Don't have an account\? Register"\);[\s\S]*?form\.add\(lblSwitch\);/,
  `JLabel lblSwitch = new JLabel("Don't have an account? Register");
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

        JPanel switchWrapper = new JPanel(new FlowLayout(FlowLayout.CENTER, 0, 0));
        switchWrapper.setOpaque(false);
        switchWrapper.setMaximumSize(new Dimension(Integer.MAX_VALUE, 24));
        switchWrapper.setAlignmentX(Component.LEFT_ALIGNMENT);
        switchWrapper.add(lblSwitch);
        form.add(switchWrapper);`
);

// Fix security items in BrandPane
auth = auth.replace(
  /private JPanel createSecurityItem\(String title, String desc\) \{[\s\S]*?return p;\s*\}/,
  `private JPanel createSecurityItem(String title, String desc) {
            JPanel p = new JPanel();
            p.setLayout(new BoxLayout(p, BoxLayout.Y_AXIS));
            p.setOpaque(false);
            p.setAlignmentX(Component.LEFT_ALIGNMENT);
            p.setMaximumSize(new Dimension(Integer.MAX_VALUE, 44));

            JLabel lblT = new JLabel("\\u2022  " + title);
            lblT.setFont(new Font("Segoe UI", Font.BOLD, 12));
            lblT.setForeground(Color.WHITE);
            lblT.setAlignmentX(Component.LEFT_ALIGNMENT);

            JLabel lblD = new JLabel("    " + desc);
            lblD.setFont(new Font("Segoe UI", Font.PLAIN, 11));
            lblD.setForeground(COLOR_TEXT_MUTED);
            lblD.setAlignmentX(Component.LEFT_ALIGNMENT);

            p.add(lblT);
            p.add(Box.createVerticalStrut(2));
            p.add(lblD);
            return p;
        }`
);

// BrandPane components left aligned
auth = auth.replace(
  'lblBrand.setForeground(Color.WHITE);',
  'lblBrand.setForeground(Color.WHITE);\n            lblBrand.setAlignmentX(Component.LEFT_ALIGNMENT);'
);
auth = auth.replace(
  'lblSub.setForeground(COLOR_TEXT_MUTED);',
  'lblSub.setForeground(COLOR_TEXT_MUTED);\n            lblSub.setAlignmentX(Component.LEFT_ALIGNMENT);'
);

fs.writeFileSync('src/main/java/com/frauddetection/frauddetection/gui/AuthFrame.java', auth, 'utf8');
console.log('? AuthFrame.java alignment fixed.');

// =========================================================================
// 3. AdminMonitoringPanel.java - Table columns & Filter button
// =========================================================================
let admin = fs.readFileSync('src/main/java/com/frauddetection/frauddetection/gui/AdminMonitoringPanel.java', 'utf8');

// Column widths: make Txn Status 120px and Txn ID 60px
admin = admin.replace(
  'alertsTable.getColumnModel().getColumn(5).setPreferredWidth(70);  // Txn ID',
  'alertsTable.getColumnModel().getColumn(5).setPreferredWidth(60);  // Txn ID'
);
admin = admin.replace(
  'alertsTable.getColumnModel().getColumn(7).setPreferredWidth(90);  // Txn Status',
  'alertsTable.getColumnModel().getColumn(7).setPreferredWidth(125); // Txn Status (No truncation)'
);

// Subtitle
admin = admin.replace(
  'JLabel lblHint = new JLabel("Double-click alert row to inspect investigation details");',
  'JLabel lblHint = new JLabel("Double-click row to inspect details");'
);

// Filter button contrast: dark text on neon lime
admin = admin.replace(
  /btnApplyFilters = new JButton\("Filter"\) \{[\s\S]*?int sh = g2\.getFontMetrics\(\)\.getAscent\(\);\s*g2\.drawString\(getText\(\), \(getWidth\(\) - sw\) \/ 2, \(getHeight\(\) \+ sh\) \/ 2 - 2\);\s*g2\.dispose\(\);\s*\}\s*\};/,
  `btnApplyFilters = new JButton("Filter") {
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

fs.writeFileSync('src/main/java/com/frauddetection/frauddetection/gui/AdminMonitoringPanel.java', admin, 'utf8');
console.log('? AdminMonitoringPanel.java table & button fixed.');

// =========================================================================
// 4. TransactionHistoryPanel.java - Subtitle
// =========================================================================
let hist = fs.readFileSync('src/main/java/com/frauddetection/frauddetection/gui/TransactionHistoryPanel.java', 'utf8');

hist = hist.replace(
  'JLabel lblHint = new JLabel("Double-click transaction to inspect AI risk assessment");',
  'JLabel lblHint = new JLabel("Double-click transaction for details");'
);

fs.writeFileSync('src/main/java/com/frauddetection/frauddetection/gui/TransactionHistoryPanel.java', hist, 'utf8');
console.log('? TransactionHistoryPanel.java subtitle fixed.');

// =========================================================================
// 5. DashboardPanel.java - Hero subtitle and activity subtitle
// =========================================================================
let dash = fs.readFileSync('src/main/java/com/frauddetection/frauddetection/gui/DashboardPanel.java', 'utf8');

dash = dash.replace(
  'lblHeroSub = new JLabel("Pre-authorization AI models inspect and protect transfers in real-time.");',
  'lblHeroSub = new JLabel("Autonomous AI models protect all account transfers.");'
);
dash = dash.replace(
  'lblHeroSub = new JLabel("Real-time behavioral telemetry, velocity scoring, and pending triage.");',
  'lblHeroSub = new JLabel("Real-time behavioral telemetry and pending triage.");'
);

dash = dash.replace(
  /JLabel lblSub = new JLabel\("Real-time volume and velocity.*?"\);/,
  'JLabel lblSub = new JLabel("Real-time transaction volume & velocity");'
);

fs.writeFileSync('src/main/java/com/frauddetection/frauddetection/gui/DashboardPanel.java', dash, 'utf8');
console.log('? DashboardPanel.java subtitles fixed.');

console.log("All pass 2 refinements written successfully!");
