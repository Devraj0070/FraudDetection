import { spawn } from 'child_process';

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
  if (d.method === 'Network.responseReceived') {
    console.log('Network response:', d.params.response.url, d.params.response.status);
  }
  if (d.method === 'Runtime.consoleAPICalled') {
    console.log('Console:', d.params.type, d.params.args.map(a => a.value));
  }
  if (d.id && callbacks.has(d.id)) { callbacks.get(d.id)(d.result); callbacks.delete(d.id); }
};
const send = (m, p = {}) => new Promise(r => { const i = id++; callbacks.set(i, r); ws.send(JSON.stringify({ id: i, method: m, params: p })); });

await send('Page.enable');
await send('Network.enable');
await send('Runtime.enable');

await send('Page.navigate', { url: 'http://localhost:3000/login' });
await new Promise(r => setTimeout(r, 2000));
await send('Runtime.evaluate', {
  expression: `
    const setVal = (el, val) => {
      const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
      setter.call(el, val);
      el.dispatchEvent(new Event('input', { bubbles: true }));
      el.dispatchEvent(new Event('change', { bubbles: true }));
    };
    setVal(document.querySelector('input[type="text"]'), 'user');
    setVal(document.querySelector('input[type="password"]'), 'user123');
  `
});
await new Promise(r => setTimeout(r, 500));

await send('Runtime.evaluate', {
  expression: `document.querySelector('button[type="submit"]')?.click()`
});
await new Promise(r => setTimeout(r, 3500));
const pageInfo = await send('Runtime.evaluate', {
  expression: `({
    url: window.location.href,
    err: document.querySelector('.bg-crimson\\/10')?.innerText,
    formText: document.querySelector('form')?.innerText
  })`,
  returnByValue: true
});
console.log('Page info:\n', pageInfo.result.value);
ws.close();
edge.kill();