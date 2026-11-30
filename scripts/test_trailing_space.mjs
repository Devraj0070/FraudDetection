import fs from 'fs';

let dash = fs.readFileSync('src/main/java/com/frauddetection/frauddetection/gui/DashboardPanel.java', 'utf8');

dash = dash.replace(
  'lblHeroSub = new JLabel("Live behavioral telemetry & triage queue.");',
  'lblHeroSub = new JLabel("Live behavioral telemetry & triage queue.   ");'
);

dash = dash.replace(
  'lblHeroSub = new JLabel("Autonomous AI protecting account transfers.");',
  'lblHeroSub = new JLabel("Autonomous AI protecting account transfers.   ");'
);

dash = dash.replace(
  'JLabel lblSub = new JLabel("Real-time volume and activity");',
  'JLabel lblSub = new JLabel("Real-time volume and activity   ");'
);

dash = dash.replace(
  'JLabel lblSub = new JLabel("Awaiting manual review");',
  'JLabel lblSub = new JLabel("Awaiting manual review   ");'
);

fs.writeFileSync('src/main/java/com/frauddetection/frauddetection/gui/DashboardPanel.java', dash, 'utf8');

let auth = fs.readFileSync('src/main/java/com/frauddetection/frauddetection/gui/AuthFrame.java', 'utf8');

auth = auth.replace(
  'JLabel lblSub = new JLabel("Autonomous Transaction Defense");',
  'JLabel lblSub = new JLabel("Autonomous Transaction Defense   ");'
);

auth = auth.replace(
  'JLabel lblSwitch = new JLabel("New to SafePay? Sign up");',
  'JLabel lblSwitch = new JLabel("New to SafePay? Sign up   ");'
);

auth = auth.replace(
  'JLabel lblSwitch = new JLabel("Already registered? Sign in");',
  'JLabel lblSwitch = new JLabel("Already registered? Sign in   ");'
);

fs.writeFileSync('src/main/java/com/frauddetection/frauddetection/gui/AuthFrame.java', auth, 'utf8');
console.log('? Appended trailing spaces.');
