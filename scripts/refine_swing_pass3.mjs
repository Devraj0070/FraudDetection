import fs from 'fs';

console.log("Applying pass 3 refinements...");

// =========================================================================
// 1. DashboardPanel.java
// =========================================================================
let dash = fs.readFileSync('src/main/java/com/frauddetection/frauddetection/gui/DashboardPanel.java', 'utf8');

// Use CENTER for titleBlock in ActivityChartCard so it gets all remaining space
dash = dash.replace(
  'headerRow.add(titleBlock, BorderLayout.WEST);',
  'headerRow.add(titleBlock, BorderLayout.CENTER);'
);

// Hero subtitles with html protection
dash = dash.replace(
  'lblHeroSub = new JLabel("Real-time behavioral telemetry and pending triage.");',
  'lblHeroSub = new JLabel("<html>Real-time behavioral telemetry and triage queue.</html>");'
);
dash = dash.replace(
  'lblHeroSub = new JLabel("Autonomous AI models protect all account transfers.");',
  'lblHeroSub = new JLabel("<html>Autonomous AI models protecting all account transfers.</html>");'
);

// Right sidebar Pending Reviews card subtitle
dash = dash.replace(
  'JLabel lblS = new JLabel("Transactions awaiting manual fraud investigation.");',
  'JLabel lblS = new JLabel("Awaiting manual fraud review");'
);
dash = dash.replace(
  'JLabel lblS = new JLabel("Awaiting manual fraud investigation.");',
  'JLabel lblS = new JLabel("Awaiting manual fraud review");'
);

// Right column customer quick payments empty label
dash = dash.replace(
  'JLabel lblEmptyQuick = new JLabel("No payment activity recorded yet");',
  'JLabel lblEmptyQuick = new JLabel("No recent activity recorded");'
);

fs.writeFileSync('src/main/java/com/frauddetection/frauddetection/gui/DashboardPanel.java', dash, 'utf8');
console.log('? DashboardPanel.java updated.');

// =========================================================================
// 2. AdminMonitoringPanel.java
// =========================================================================
let admin = fs.readFileSync('src/main/java/com/frauddetection/frauddetection/gui/AdminMonitoringPanel.java', 'utf8');

admin = admin.replace(
  'JLabel lblHint = new JLabel("Double-click row to inspect details");',
  'JLabel lblHint = new JLabel("Double-click row for details");'
);

fs.writeFileSync('src/main/java/com/frauddetection/frauddetection/gui/AdminMonitoringPanel.java', admin, 'utf8');
console.log('? AdminMonitoringPanel.java updated.');

// =========================================================================
// 3. TransactionPanel.java
// =========================================================================
let txn = fs.readFileSync('src/main/java/com/frauddetection/frauddetection/gui/TransactionPanel.java', 'utf8');

txn = txn.replace(
  'JLabel lblLimitsTitle = new JLabel("Transaction Policy Limits");',
  'JLabel lblLimitsTitle = new JLabel("Transaction Limits");'
);

txn = txn.replace(
  'limitsCard.setBorder(BorderFactory.createEmptyBorder(18, 20, 18, 20));',
  'limitsCard.setBorder(BorderFactory.createEmptyBorder(16, 16, 16, 16));'
);

fs.writeFileSync('src/main/java/com/frauddetection/frauddetection/gui/TransactionPanel.java', txn, 'utf8');
console.log('? TransactionPanel.java updated.');

// =========================================================================
// 4. AuthFrame.java
// =========================================================================
let auth = fs.readFileSync('src/main/java/com/frauddetection/frauddetection/gui/AuthFrame.java', 'utf8');

auth = auth.replace(
  'JLabel lblSub = new JLabel("Autonomous Pre-Authorization Defense System");',
  'JLabel lblSub = new JLabel("<html>Autonomous Pre-Authorization Defense</html>");'
);

auth = auth.replace(
  'JLabel lblT = new JLabel("\\u2022  " + title);',
  'JLabel lblT = new JLabel("<html><b>\\u2022  " + title + "</b></html>");'
);

auth = auth.replace(
  'JLabel lblD = new JLabel("    " + desc);',
  'JLabel lblD = new JLabel("<html>&nbsp;&nbsp;&nbsp;&nbsp;" + desc + "</html>");'
);

// Register card switch link
auth = auth.replace(
  'JLabel lblSwitch = new JLabel("Already registered? Sign in to your account");',
  'JLabel lblSwitch = new JLabel("Already registered? Sign in");'
);

fs.writeFileSync('src/main/java/com/frauddetection/frauddetection/gui/AuthFrame.java', auth, 'utf8');
console.log('? AuthFrame.java updated.');

console.log("Pass 3 refinements complete.");
