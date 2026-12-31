const fs = require('fs');
const path = require('path');

function copyRecursiveSync(src, dest) {
  const stats = fs.statSync(src);
  if (stats.isDirectory()) {
    if (!fs.existsSync(dest)) {
      fs.mkdirSync(dest, { recursive: true });
    }
    fs.readdirSync(src).forEach((childItemName) => {
      copyRecursiveSync(
        path.join(src, childItemName),
        path.join(dest, childItemName)
      );
    });
  } else {
    fs.copyFileSync(src, dest);
    console.log(`Copied ${src} -> ${dest}`);
  }
}

const srcDir = path.join('C:', 'Users', 'RaVen_MasTerS0', 'Pictures', 'My design', 'safepay-colors', 'frontend');
const destDir = path.join(__dirname, 'frontend');

copyRecursiveSync(srcDir, destDir);
console.log('All files copied successfully!');
