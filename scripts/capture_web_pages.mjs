import { spawn } from 'child_process';
import { writeFileSync, mkdirSync } from 'fs';

mkdirSync('screenshots/initial', { recursive: true });

const edgePath = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const edgeProc = spawn(edgePath, [
  '--headless=new',
  '--remote-debugging-port=9222',
  '--disable-gpu',
  '--no-sandbox',
  '--disable-extensions',
  '--window-size=1440,900',
  'about:blank'
]);

async function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function getWsUrl() {
  for (let i = 0; i < 20; i++) {
    try {
      const res = await fetch('http://127.0.0.1:9222/json/list');
      const tabs = await res.json();
      const pageTab = tabs.find(t => t.type === 'page' && t.webSocketDebuggerUrl);
      if (pageTab) {
        return pageTab.webSocketDebuggerUrl;
      }
    } catch {}
    await sleep(500);
  }
  throw new Error('Could not connect to Edge DevTools');
}

class CdpSession {
  constructor(ws) {
    this.ws = ws;
    this.id = 1;
    this.callbacks = new Map();
    ws.onmessage = (event) => {
      const data = JSON.parse(event.data);
      if (data.id && this.callbacks.has(data.id)) {
        const { resolve, reject } = this.callbacks.get(data.id);
        this.callbacks.delete(data.id);
        if (data.error) reject(new Error(JSON.stringify(data.error)));
        else resolve(data.result);
      }
    };
  }

  send(method, params = {}) {
    const id = this.id++;
    return new Promise((resolve, reject) => {
      this.callbacks.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }

  async navigate(url, waitMs = 2500) {
    await this.send('Page.navigate', { url });
    await sleep(waitMs);
  }

  async evaluate(expression) {
    return await this.send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
  }

  async screenshot(path) {
    const { data } = await this.send('Page.captureScreenshot', { format: 'png' });
    writeFileSync(path, Buffer.from(data, 'base64'));
    console.log(`Saved screenshot: ${path}`);
  }
}

async function run() {
  try {
    const wsUrl = await getWsUrl();
    const ws = new WebSocket(wsUrl);
    await new Promise(r => ws.onopen = r);
    const cdp = new CdpSession(ws);

    await cdp.send('Page.enable');
    await cdp.send('DOM.enable');

    console.log('Navigating to register...');
    await cdp.navigate('http://localhost:3000/register');
    console.log('Filling registration form...');
    const regResult = await cdp.evaluate(`
      (async () => {
        const inputs = Array.from(document.querySelectorAll('input'));
        const usernameInput = inputs[0];
        const emailInput = inputs[1];
        const passInput = inputs[2];
        const confirmInput = inputs[3];

        const setVal = (el, val) => {
          const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
          setter.call(el, val);
          el.dispatchEvent(new Event('input', { bubbles: true }));
        };

        const u = 'alex_rivera';
        setVal(usernameInput, u);
        setVal(emailInput, 'alex@safepay.com');
        setVal(passInput, 'password123');
        setVal(confirmInput, 'password123');

        const submitBtn = document.querySelector('button[type="submit"]');
        submitBtn.click();
        return { submitted: true };
      })()
    `);
    console.log('Reg submit result:', regResult);
    await sleep(3500);

    // Check where we are:
    console.log('Capturing Customer Dashboard...');
    await cdp.navigate('http://localhost:3000/dashboard', 3000);
    await cdp.screenshot('screenshots/initial/web_customer_dashboard.png');

    console.log('Capturing Customer Transfer Page...');
    await cdp.navigate('http://localhost:3000/transfer', 2500);
    await cdp.screenshot('screenshots/initial/web_customer_transfer.png');

    console.log('Capturing Customer Transactions Page...');
    await cdp.navigate('http://localhost:3000/transactions', 2500);
    await cdp.screenshot('screenshots/initial/web_customer_transactions.png');

    ws.close();
  } catch (err) {
    console.error('Error during capture:', err);
  } finally {
    edgeProc.kill();
  }
}

run();