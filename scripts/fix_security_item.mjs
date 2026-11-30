import fs from 'fs';

let auth = fs.readFileSync('src/main/java/com/frauddetection/frauddetection/gui/AuthFrame.java', 'utf8');

auth = auth.replace(
  'content.add(createSecurityItem("256-Bit TLS 1.3 Transport", "End-to-end encrypted session"));',
  'content.add(createSecurityItem("256-Bit TLS 1.3 Transport", "TLS 1.3 encrypted enclave"));'
);

auth = auth.replace(
  'content.add(createSecurityItem("Pre-Auth ML Classifier", "Zero deduction on fraud alert"));',
  'content.add(createSecurityItem("Pre-Auth ML Classifier", "Pre-auth zero liability"));'
);

auth = auth.replace(
  'content.add(createSecurityItem("ACID Atomic Guarantees", "Dual-account atomic locks"));',
  'content.add(createSecurityItem("ACID Atomic Guarantees", "Dual-account ACID locks"));'
);

auth = auth.replace(
  'JLabel lblD = new JLabel("    " + desc);',
  'JLabel lblD = new JLabel(desc);\n            lblD.setBorder(BorderFactory.createEmptyBorder(0, 14, 0, 0));'
);

fs.writeFileSync('src/main/java/com/frauddetection/frauddetection/gui/AuthFrame.java', auth, 'utf8');
console.log('? Security items updated.');
