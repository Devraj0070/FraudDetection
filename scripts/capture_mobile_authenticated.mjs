import { spawn } from 'child_process';
import { writeFileSync } from 'fs';

const edgePath = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const edgeProc = spawn(edgePath, [
  '--headless=new',
  '--remote-debugging-port=9222',
  '--disable-gpu',
  '--no-sandbox',
  '--disable-extensions',
  '--window-size=390,844',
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

  async setViewport(width, height, isMobile = true) {
    await this.send('Emulation.setDeviceMetricsOverride', {
      width,
      height,
      deviceScaleFactor: 2,
      mobile: isMobile
    });
    await sleep(400);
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
    await cdp.setViewport(390, 844, true);

    // 1. Mobile Login as Customer
    console.log('Mobile Customer Login...');
    await cdp.navigate('http://localhost:3000/login', 2500);
    await cdp.evaluate(`
      (() => {
        const buttons = Array.from(document.querySelectorAll('button'));
        const customerBtn = buttons.find(b => b.textContent && b.textContent.includes('Customer'));
        if (customerBtn) customerBtn.click();
      })()
    `);
    await sleep(600);
    await cdp.evaluate(`
      (() => {
        const submitBtn = document.querySelector('button[type="submit"]');
        if (submitBtn) submitBtn.click();
      })()
    `);
    await sleep(3500);

    // 2. Mobile Customer Dashboard
    console.log('Capturing Mobile Customer Dashboard...');
    await cdp.navigate('http://localhost:3000/dashboard', 3000);
    await cdp.screenshot('screenshots/final/web_customer_dashboard_mobile.png');

    // 3. Mobile Customer Transfer
    console.log('Capturing Mobile Customer Transfer...');
    await cdp.navigate('http://localhost:3000/transfer', 2500);
    await cdp.screenshot('screenshots/final/web_customer_transfer_mobile.png');

    // 4. Mobile Customer Transactions
    console.log('Capturing Mobile Customer Transactions...');
    await cdp.navigate('http://localhost:3000/transactions', 2500);
    await cdp.screenshot('screenshots/final/web_customer_transactions_mobile.png');

    // 5. Mobile Admin Login
    console.log('Mobile Admin Login...');
    await cdp.navigate('http://localhost:3000/login', 2500);
    await cdp.evaluate(`
      (() => {
        const buttons = Array.from(document.querySelectorAll('button'));
        const adminBtn = buttons.find(b => b.textContent && b.textContent.includes('Administrator'));
        if (adminBtn) adminBtn.click();
      })()
    `);
    await sleep(600);
    await cdp.evaluate(`
      (() => {
        const submitBtn = document.querySelector('button[type="submit"]');
        if (submitBtn) submitBtn.click();
      })()
    `);
    await sleep(3500);

    // 6. Mobile Admin Operations
    console.log('Capturing Mobile Admin Operations...');
    await cdp.navigate('http://localhost:3000/admin', 3000);
    await cdp.screenshot('screenshots/final/web_admin_dashboard_mobile.png');

    console.log('All authenticated mobile screenshots captured!');
    ws.close();
  } catch (err) {
    console.error('Error during capture:', err);
  } finally {
    edgeProc.kill();
  }
}

run();
