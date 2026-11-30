import fs from 'fs';

let auth = fs.readFileSync('src/main/java/com/frauddetection/frauddetection/gui/AuthFrame.java', 'utf8');

auth = auth.replace(
  'content.add(createSecurityItem("256-Bit TLS 1.3 Transport", "End-to-end encrypted session enclave"));',
  'content.add(createSecurityItem("256-Bit TLS 1.3 Transport", "End-to-end encrypted session"));'
);

auth = auth.replace(
  'content.add(createSecurityItem("Pre-Auth ML Classifier", "Zero balance deduction on suspicious drains"));',
  'content.add(createSecurityItem("Pre-Auth ML Classifier", "Zero deduction on fraud alert"));'
);

auth = auth.replace(
  'content.add(createSecurityItem("ACID Atomic Guarantees", "Dual-account pessimistic write locks"));',
  'content.add(createSecurityItem("ACID Atomic Guarantees", "Dual-account atomic locks"));'
);

fs.writeFileSync('src/main/java/com/frauddetection/frauddetection/gui/AuthFrame.java', auth, 'utf8');
console.log('? AuthFrame.java security bullets updated.');
