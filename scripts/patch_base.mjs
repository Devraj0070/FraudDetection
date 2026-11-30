import fs from 'fs';
let code = fs.readFileSync('src/main/java/com/frauddetection/frauddetection/gui/BaseAppFrame.java', 'utf8');
if (!code.includes('COLOR_ACCENT_BLUE')) {
  code = code.replace(
    'public static final Color COLOR_STATUS_SKY = new Color(56, 189, 248);',
    'public static final Color COLOR_STATUS_SKY = new Color(56, 189, 248);\n    public static final Color COLOR_ACCENT_BLUE = COLOR_NEON_LIME;'
  );
}
if (!code.includes('FONT_HEADER')) {
  code = code.replace(
    'public static final Font FONT_TITLE = new Font("Segoe UI", Font.BOLD, 16);',
    'public static final Font FONT_TITLE = new Font("Segoe UI", Font.BOLD, 16);\n    public static final Font FONT_HEADER = FONT_TITLE;'
  );
}
fs.writeFileSync('src/main/java/com/frauddetection/frauddetection/gui/BaseAppFrame.java', code, 'utf8');
console.log('BaseAppFrame patched with compatibility aliases');
