import fs from 'fs';

console.log("Applying root cause label dimension fix...");

// 1. AuthFrame.java
let auth = fs.readFileSync('src/main/java/com/frauddetection/frauddetection/gui/AuthFrame.java', 'utf8');

auth = auth.replace(
  'JLabel lblSub = new JLabel("<html>Autonomous Pre-Authorization Defense</html>");',
  'JLabel lblSub = new JLabel("Autonomous Pre-Authorization Defense");\n            lblSub.setPreferredSize(new Dimension(340, 20));'
);

auth = auth.replace(
  'JLabel lblT = new JLabel("<html><b>\\u2022  " + title + "</b></html>");',
  'JLabel lblT = new JLabel("\\u2022  " + title);\n            lblT.setPreferredSize(new Dimension(320, 18));'
);

auth = auth.replace(
  'JLabel lblD = new JLabel("<html>&nbsp;&nbsp;&nbsp;&nbsp;" + desc + "</html>");',
  'JLabel lblD = new JLabel("    " + desc);\n            lblD.setPreferredSize(new Dimension(320, 18));'
);

auth = auth.replace(
  'JLabel lblSwitch = new JLabel("<html>Don\'t have an account? <u>Register</u></html>");',
  'JLabel lblSwitch = new JLabel("Don\'t have an account? Register");\n        lblSwitch.setPreferredSize(new Dimension(240, 22));'
);

auth = auth.replace(
  'JLabel lblSwitch = new JLabel("<html>Already registered? <u>Sign in</u></html>");',
  'JLabel lblSwitch = new JLabel("Already registered? Sign in");\n        lblSwitch.setPreferredSize(new Dimension(240, 22));'
);

fs.writeFileSync('src/main/java/com/frauddetection/frauddetection/gui/AuthFrame.java', auth, 'utf8');
console.log('? AuthFrame.java dimensions fixed.');

// 2. DashboardPanel.java
let dash = fs.readFileSync('src/main/java/com/frauddetection/frauddetection/gui/DashboardPanel.java', 'utf8');

dash = dash.replace(
  'lblHeroSub = new JLabel("<html>Real-time behavioral telemetry and triage queue.</html>");',
  'lblHeroSub = new JLabel("Real-time behavioral telemetry and triage queue.");\n            lblHeroSub.setPreferredSize(new Dimension(420, 22));'
);

dash = dash.replace(
  'lblHeroSub = new JLabel("<html>Autonomous AI models protecting all account transfers.</html>");',
  'lblHeroSub = new JLabel("Autonomous AI models protecting all account transfers.");\n            lblHeroSub.setPreferredSize(new Dimension(420, 22));'
);

dash = dash.replace(
  'JLabel lblSub = new JLabel("Real-time transaction volume & trend");',
  'JLabel lblSub = new JLabel("Real-time transaction volume & trend");\n        lblSub.setPreferredSize(new Dimension(320, 20));'
);

dash = dash.replace(
  'JLabel lblSub = new JLabel("Awaiting manual fraud review");',
  'JLabel lblSub = new JLabel("Awaiting manual fraud review");\n        lblSub.setPreferredSize(new Dimension(260, 20));'
);

fs.writeFileSync('src/main/java/com/frauddetection/frauddetection/gui/DashboardPanel.java', dash, 'utf8');
console.log('? DashboardPanel.java dimensions fixed.');

// 3. AdminMonitoringPanel.java
let admin = fs.readFileSync('src/main/java/com/frauddetection/frauddetection/gui/AdminMonitoringPanel.java', 'utf8');

admin = admin.replace(
  'JLabel lblHint = new JLabel("Double-click row for details");',
  'JLabel lblHint = new JLabel("Double-click row for details");\n        lblHint.setPreferredSize(new Dimension(250, 20));'
);

fs.writeFileSync('src/main/java/com/frauddetection/frauddetection/gui/AdminMonitoringPanel.java', admin, 'utf8');
console.log('? AdminMonitoringPanel.java dimensions fixed.');

// 4. TransactionHistoryPanel.java
let hist = fs.readFileSync('src/main/java/com/frauddetection/frauddetection/gui/TransactionHistoryPanel.java', 'utf8');

hist = hist.replace(
  'JLabel lblHint = new JLabel("Double-click transaction for details");',
  'JLabel lblHint = new JLabel("Double-click transaction for details");\n        lblHint.setPreferredSize(new Dimension(260, 20));'
);

fs.writeFileSync('src/main/java/com/frauddetection/frauddetection/gui/TransactionHistoryPanel.java', hist, 'utf8');
console.log('? TransactionHistoryPanel.java dimensions fixed.');

// 5. TransactionPanel.java
let txn = fs.readFileSync('src/main/java/com/frauddetection/frauddetection/gui/TransactionPanel.java', 'utf8');

txn = txn.replace(
  'lblLimitsTitle.setForeground(COLOR_TEXT_MAIN);',
  'lblLimitsTitle.setForeground(COLOR_TEXT_MAIN);\n        lblLimitsTitle.setPreferredSize(new Dimension(280, 20));'
);

txn = txn.replace(
  'lblLimitNotice.setText("Policy limit: " + item.limitText + " per operation.");',
  'lblLimitNotice.setText("Policy limit: " + item.limitText + " per operation.");\n            lblLimitNotice.setPreferredSize(new Dimension(320, 20));'
);

fs.writeFileSync('src/main/java/com/frauddetection/frauddetection/gui/TransactionPanel.java', txn, 'utf8');
console.log('? TransactionPanel.java dimensions fixed.');

console.log("Root cause dimension fixes complete.");
