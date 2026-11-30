import { spawn } from 'child_process';
import { writeFileSync, mkdirSync } from 'fs';

mkdirSync('screenshots/final', { recursive: true });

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
  for (let i = 0; i < 25; i++) {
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

    // 1. Landing Page
    console.log('Capturing Landing Page...');
    await cdp.navigate('http://localhost:3000/', 2500);
    await cdp.screenshot('screenshots/final/web_landing_page.png');

    // 2. Register Page
    console.log('Capturing Register Page...');
    await cdp.navigate('http://localhost:3000/register', 2500);
    await cdp.screenshot('screenshots/final/web_register.png');

    // 3. Login Page
    console.log('Capturing Login Page...');
    await cdp.navigate('http://localhost:3000/login', 2500);
    await cdp.screenshot('screenshots/final/web_login.png');

    // 4. Perform Customer Login
    console.log('Clicking Customer Demo access pill...');
    await cdp.evaluate(`
      (() => {
        const buttons = Array.from(document.querySelectorAll('button'));
        const customerBtn = buttons.find(b => b.textContent && b.textContent.includes('Customer'));
        if (customerBtn) customerBtn.click();
      })()
    `);
    await sleep(800);

    console.log('Submitting Customer Login form...');
    await cdp.evaluate(`
      (() => {
        const submitBtn = document.querySelector('button[type="submit"]');
        if (submitBtn) submitBtn.click();
      })()
    `);
    await sleep(3500);

    // 5. Customer Dashboard
    console.log('Capturing Customer Dashboard...');
    await cdp.navigate('http://localhost:3000/dashboard', 3000);
    await cdp.screenshot('screenshots/final/web_customer_dashboard.png');

    // 6. Customer Transfer
    console.log('Capturing Customer Transfer Page...');
    await cdp.navigate('http://localhost:3000/transfer', 2500);
    await cdp.screenshot('screenshots/final/web_customer_transfer.png');

    // 7. Customer Transactions History
    console.log('Capturing Customer Transactions Page...');
    await cdp.navigate('http://localhost:3000/transactions', 2500);
    await cdp.screenshot('screenshots/final/web_customer_transactions.png');

    // 8. Admin Login
    console.log('Navigating to login for Administrator...');
    await cdp.navigate('http://localhost:3000/login', 2500);
    await cdp.evaluate(`
      (() => {
        const buttons = Array.from(document.querySelectorAll('button'));
        const adminBtn = buttons.find(b => b.textContent && b.textContent.includes('Administrator'));
        if (adminBtn) adminBtn.click();
      })()
    `);
    await sleep(800);

    console.log('Submitting Admin Login form...');
    await cdp.evaluate(`
      (() => {
        const submitBtn = document.querySelector('button[type="submit"]');
        if (submitBtn) submitBtn.click();
      })()
    `);
    await sleep(3500);

    // 9. Admin Surveillance Operations Console
    console.log('Capturing Admin Surveillance Operations Console...');
    await cdp.navigate('http://localhost:3000/admin', 3000);
    await cdp.screenshot('screenshots/final/web_admin_dashboard.png');

    console.log('All web screenshots captured successfully!');
    ws.close();
  } catch (err) {
    console.error('Error during capture:', err);
  } finally {
    edgeProc.kill();
  }
}

run();
