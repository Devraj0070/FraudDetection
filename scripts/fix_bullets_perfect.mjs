import fs from 'fs';

let auth = fs.readFileSync('src/main/java/com/frauddetection/frauddetection/gui/AuthFrame.java', 'utf8');

auth = auth.replace(
  'content.add(createSecurityItem("Pre-Auth ML Classifier", "Pre-auth zero liability"));',
  'content.add(createSecurityItem("Pre-Auth ML Classifier", "Zero liability shield   "));'
);

auth = auth.replace(
  'content.add(createSecurityItem("ACID Atomic Guarantees", "Dual-account ACID locks"));',
  'content.add(createSecurityItem("ACID Atomic Guarantees", "Atomic state isolation   "));'
);

fs.writeFileSync('src/main/java/com/frauddetection/frauddetection/gui/AuthFrame.java', auth, 'utf8');
console.log('? Bullets perfected.');
