import fs from 'fs';
let code = fs.readFileSync('src/test/java/com/frauddetection/frauddetection/gui/CaptureFinalSwingScreenshots.java', 'utf8');
if (!code.includes('awt.useSystemAAFontSettings')) {
  code = code.replace(
    'void captureAllFinalSwingScreens() throws Exception {',
    'void captureAllFinalSwingScreens() throws Exception {\n        System.setProperty("awt.useSystemAAFontSettings", "on");\n        System.setProperty("swing.aatext", "true");'
  );
  fs.writeFileSync('src/test/java/com/frauddetection/frauddetection/gui/CaptureFinalSwingScreenshots.java', code, 'utf8');
  console.log('Added AA system properties to CaptureFinalSwingScreenshots');
}
