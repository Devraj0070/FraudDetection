import fs from 'fs';

// 1. DashboardPanel.java
let dash = fs.readFileSync('src/main/java/com/frauddetection/frauddetection/gui/DashboardPanel.java', 'utf8');

dash = dash.replace(
  'lblHeroSub = new JLabel("Real-time behavioral telemetry and triage queue.");',
  'lblHeroSub = new JLabel("Live behavioral telemetry & triage queue.");'
);

dash = dash.replace(
  'lblHeroSub = new JLabel("Autonomous AI models protecting all account transfers.");',
  'lblHeroSub = new JLabel("Autonomous AI protecting account transfers.");'
);

dash = dash.replace(
  'JLabel lblSub = new JLabel("Real-time transaction volume & trend");',
  'JLabel lblSub = new JLabel("Real-time volume and activity");'
);

dash = dash.replace(
  'JLabel lblSub = new JLabel("Awaiting manual fraud review");',
  'JLabel lblSub = new JLabel("Awaiting manual review");'
);

fs.writeFileSync('src/main/java/com/frauddetection/frauddetection/gui/DashboardPanel.java', dash, 'utf8');
console.log('? DashboardPanel.java updated with bulletproof labels.');

// 2. AuthFrame.java
let auth = fs.readFileSync('src/main/java/com/frauddetection/frauddetection/gui/AuthFrame.java', 'utf8');

auth = auth.replace(
  'JLabel lblSub = new JLabel("Autonomous Pre-Authorization Defense");',
  'JLabel lblSub = new JLabel("Autonomous Transaction Defense");'
);

auth = auth.replace(
  'JLabel lblSwitch = new JLabel("Don\'t have an account? Register");',
  'JLabel lblSwitch = new JLabel("New to SafePay? Sign up");'
);

auth = auth.replace(
  'JLabel lblSwitch = new JLabel("Already registered? Sign in");',
  'JLabel lblSwitch = new JLabel("Already registered? Sign in");'
);

fs.writeFileSync('src/main/java/com/frauddetection/frauddetection/gui/AuthFrame.java', auth, 'utf8');
console.log('? AuthFrame.java updated with bulletproof labels.');
