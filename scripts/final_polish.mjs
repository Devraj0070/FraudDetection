import fs from 'fs';

// 1. DashboardPanel.java line 1168
let dash = fs.readFileSync('src/main/java/com/frauddetection/frauddetection/gui/DashboardPanel.java', 'utf8');

dash = dash.replace(
  'JLabel lblSub = new JLabel("Transactions awaiting manual fraud investigation");',
  'JLabel lblSub = new JLabel("Awaiting manual fraud review");'
);

dash = dash.replace(
  'JLabel lblSub = new JLabel("Real-time transaction volume & velocity");',
  'JLabel lblSub = new JLabel("Real-time transaction volume & trend");'
);

fs.writeFileSync('src/main/java/com/frauddetection/frauddetection/gui/DashboardPanel.java', dash, 'utf8');
console.log('? DashboardPanel.java polished.');

// 2. AuthFrame.java switch labels
let auth = fs.readFileSync('src/main/java/com/frauddetection/frauddetection/gui/AuthFrame.java', 'utf8');

auth = auth.replace(
  'JLabel lblSwitch = new JLabel("Don\'t have an account? Register");',
  'JLabel lblSwitch = new JLabel("<html>Don\'t have an account? <u>Register</u></html>");'
);

auth = auth.replace(
  'JLabel lblSwitch = new JLabel("Already registered? Sign in to your account");',
  'JLabel lblSwitch = new JLabel("<html>Already registered? <u>Sign in</u></html>");'
);

fs.writeFileSync('src/main/java/com/frauddetection/frauddetection/gui/AuthFrame.java', auth, 'utf8');
console.log('? AuthFrame.java polished.');
