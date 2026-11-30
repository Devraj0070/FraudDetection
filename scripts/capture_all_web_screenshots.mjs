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

  async setViewport(width, height, isMobile = false) {
    await this.send('Emulation.setDeviceMetricsOverride', {
      width,
      height,
      deviceScaleFactor: isMobile ? 2 : 1,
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

    // =========================================================================
    // 1. DESKTOP VIEWPORT (1440 x 900)
    // =========================================================================
    await cdp.setViewport(1440, 900, false);

    console.log('[Desktop] Capturing Landing Page...');
    await cdp.navigate('http://localhost:3000/', 2500);
    await cdp.screenshot('screenshots/final/web_landing_page.png');

    console.log('[Desktop] Capturing Register Page...');
    await cdp.navigate('http://localhost:3000/register', 2500);
    await cdp.screenshot('screenshots/final/web_register.png');

    console.log('[Desktop] Capturing Login Page...');
    await cdp.navigate('http://localhost:3000/login', 2500);
    await cdp.screenshot('screenshots/final/web_login.png');

    // Customer Login
    console.log('Logging in as Customer...');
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

    console.log('[Desktop] Capturing Customer Dashboard...');
    await cdp.navigate('http://localhost:3000/dashboard', 3000);
    await cdp.screenshot('screenshots/final/web_customer_dashboard.png');

    console.log('[Desktop] Capturing Customer Transfer Page...');
    await cdp.navigate('http://localhost:3000/transfer', 2500);
    await cdp.screenshot('screenshots/final/web_customer_transfer.png');

    console.log('[Desktop] Capturing Customer Transactions Page...');
    await cdp.navigate('http://localhost:3000/transactions', 2500);
    await cdp.screenshot('screenshots/final/web_customer_transactions.png');

    // =========================================================================
    // 2. MOBILE VIEWPORT (390 x 844 iPhone 14 / Modern Standard)
    // =========================================================================
    await cdp.setViewport(390, 844, true);

    console.log('[Mobile] Capturing Customer Dashboard...');
    await cdp.navigate('http://localhost:3000/dashboard', 3000);
    await cdp.screenshot('screenshots/final/web_customer_dashboard_mobile.png');

    console.log('[Mobile] Capturing Customer Transfer Page...');
    await cdp.navigate('http://localhost:3000/transfer', 2500);
    await cdp.screenshot('screenshots/final/web_customer_transfer_mobile.png');

    console.log('[Mobile] Capturing Customer Transactions Page...');
    await cdp.navigate('http://localhost:3000/transactions', 2500);
    await cdp.screenshot('screenshots/final/web_customer_transactions_mobile.png');

    console.log('[Mobile] Capturing Landing Page...');
    await cdp.navigate('http://localhost:3000/', 2500);
    await cdp.screenshot('screenshots/final/web_landing_page_mobile.png');

    console.log('[Mobile] Capturing Login Page...');
    await cdp.navigate('http://localhost:3000/login', 2500);
    await cdp.screenshot('screenshots/final/web_login_mobile.png');

    // =========================================================================
    // 3. ADMIN OPERATIONS (Desktop & Mobile)
    // =========================================================================
    await cdp.setViewport(1440, 900, false);
    console.log('Logging in as Administrator...');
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

    console.log('[Desktop] Capturing Admin Operations Console...');
    await cdp.navigate('http://localhost:3000/admin', 3000);
    await cdp.screenshot('screenshots/final/web_admin_dashboard.png');

    // Mobile Admin
    await cdp.setViewport(390, 844, true);
    console.log('[Mobile] Capturing Admin Operations Console...');
    await cdp.navigate('http://localhost:3000/admin', 3000);
    await cdp.screenshot('screenshots/final/web_admin_dashboard_mobile.png');

    console.log('All web screenshots captured successfully!');
    ws.close();
  } catch (err) {
    console.error('Error during capture:', err);
  } finally {
    edgeProc.kill();
  }
}

run();
