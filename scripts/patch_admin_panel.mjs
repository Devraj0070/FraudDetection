import { readFileSync, writeFileSync } from 'fs';

let code = readFileSync('src/main/java/com/frauddetection/frauddetection/gui/AdminMonitoringPanel.java', 'utf8');

code = code.replace(
  'JLabel lblHint = new JLabel("Double-click row to review");',
  'JLabel lblHint = new JLabel("Double-click row for details  ");\n        lblHint.setBorder(BorderFactory.createEmptyBorder(0, 0, 0, 16));'
);

code = code.replace(/^\uFEFF/, '');
writeFileSync('src/main/java/com/frauddetection/frauddetection/gui/AdminMonitoringPanel.java', code, 'utf8');
console.log('Replaced line 773 successfully');
