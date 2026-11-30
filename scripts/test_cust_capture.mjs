import { spawn } from 'child_process';
import { writeFileSync } from 'fs';

const edge = spawn('C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe', [
  '--headless=new', '--remote-debugging-port=9222', '--disable-gpu', '--no-sandbox', '--disable-extensions', 'about:blank'
]);
await new Promise(r => setTimeout(r, 1500));
const tabs = await (await fetch('http://127.0.0.1:9222/json/list')).json();
const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl);
await new Promise(r => ws.onopen = r);
let id = 1;
const callbacks = new Map();
ws.onmessage = e => {
  const d = JSON.parse(e.data);
  if (d.id && callbacks.has(d.id)) { callbacks.get(d.id)(d.result); callbacks.delete(d.id); }
};
const send = (m, p = {}) => new Promise(r => { const i = id++; callbacks.set(i, r); ws.send(JSON.stringify({ id: i, method: m, params: p })); });

await send('Page.enable');
await send('Page.navigate', { url: 'http://localhost:3000/login' });
await new Promise(r => setTimeout(r, 2000));

console.log('Performing login via in-page fetch...');
const loginRes = await send('Runtime.evaluate', {
  expression: `
    (async () => {
      const csrfRes = await fetch('/api/auth/csrf');
      const csrf = await csrfRes.json();
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-XSRF-TOKEN': csrf.token
        },
        body: JSON.stringify({ username: 'user', password: 'user123' })
      });
      return await res.json();
    })()
  `,
  awaitPromise: true,
  returnByValue: true
});
console.log('Login result:', loginRes.result?.value);

console.log('Navigating to dashboard...');
await send('Page.navigate', { url: 'http://localhost:3000/dashboard' });
await new Promise(r => setTimeout(r, 3500));

const { data: dData } = await send('Page.captureScreenshot', { format: 'png' });
writeFileSync('screenshots/initial/web_customer_dashboard.png', Buffer.from(dData, 'base64'));
console.log('Customer dashboard captured!');

console.log('Navigating to transfer...');
await send('Page.navigate', { url: 'http://localhost:3000/transfer' });
await new Promise(r => setTimeout(r, 3000));
const { data: tData } = await send('Page.captureScreenshot', { format: 'png' });
writeFileSync('screenshots/initial/web_customer_transfer.png', Buffer.from(tData, 'base64'));
console.log('Transfer page captured!');

console.log('Navigating to transactions...');
await send('Page.navigate', { url: 'http://localhost:3000/transactions' });
await new Promise(r => setTimeout(r, 3000));
const { data: txData } = await send('Page.captureScreenshot', { format: 'png' });
writeFileSync('screenshots/initial/web_customer_transactions.png', Buffer.from(txData, 'base64'));
console.log('Transactions page captured!');

ws.close();
edge.kill();