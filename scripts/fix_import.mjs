import fs from 'fs';
let auth = fs.readFileSync('src/main/java/com/frauddetection/frauddetection/gui/AuthFrame.java', 'utf8');
if (!auth.includes('import java.awt.Component;')) {
  auth = auth.replace('import java.awt.Color;', 'import java.awt.Color;\nimport java.awt.Component;');
  fs.writeFileSync('src/main/java/com/frauddetection/frauddetection/gui/AuthFrame.java', auth, 'utf8');
  console.log('Added Component import to AuthFrame.java');
}
