import { readFileSync, writeFileSync } from 'fs';

let code = readFileSync('src/main/java/com/frauddetection/frauddetection/gui/TransactionPanel.java', 'utf8');

code = code.replace(
  'JLabel lbl = new JLabel(label);',
  'JLabel lbl = new JLabel(label + "  ");'
);

code = code.replace(/^\uFEFF/, '');
writeFileSync('src/main/java/com/frauddetection/frauddetection/gui/TransactionPanel.java', code, 'utf8');
console.log('Added padding to receipt row');
