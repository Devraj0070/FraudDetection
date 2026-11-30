const fs = require('fs');
const { execFileSync } = require('child_process');
const patch = fs.readFileSync(process.argv[2], 'utf8').replace(/\r\n/g, '\n').trim();
const exe = 'C:\\Users\\RaVen_MasTerS0\\AppData\\Roaming\\npm\\node_modules\\@openai\\codex\\node_modules\\@openai\\codex-win32-x64\\vendor\\x86_64-pc-windows-msvc\\bin\\codex.exe';
execFileSync(exe, ['--codex-run-as-apply-patch', patch], { stdio: 'inherit' });
