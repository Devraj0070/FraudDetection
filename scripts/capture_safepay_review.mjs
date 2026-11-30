import { spawn } from 'child_process';
import { writeFileSync, mkdirSync } from 'fs';

mkdirSync('screenshots/safepay_review', { recursive: true });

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
  for (let i = 0; i < 30; i++) {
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
    await sleep(500);
  }

  async navigate(url, waitMs = 3000) {
    await this.send('Page.navigate', { url });
    await sleep(waitMs);
  }

  async evaluate(expression) {
    return await this.send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
  }

  async scrollTo(y, waitMs = 1200) {
    await this.evaluate(`window.scrollTo({ top: ${y}, behavior: 'smooth' })`);
    await sleep(waitMs);
  }

  async screenshot(path) {
    const { data } = await this.send('Page.captureScreenshot', { format: 'png' });
    writeFileSync(path, Buffer.from(data, 'base64'));
    console.log(`Captured: ${path}`);
  }
}

async function loginAs(cdp, username, password) {
  console.log(`Logging in as ${username}...`);
  await cdp.navigate('http://localhost:3000/login', 3000);
  await sleep(1500);

  await cdp.evaluate(`
    (() => {
      const inputs = Array.from(document.querySelectorAll('input'));
      const userInp = inputs[0];
      const passInp = inputs[1];
      if (userInp && passInp) {
        const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
        setter.call(userInp, '${username}');
        userInp.dispatchEvent(new Event('input', { bubbles: true }));
        setter.call(passInp, '${password}');
        passInp.dispatchEvent(new Event('input', { bubbles: true }));
      }
      const submitBtn = document.querySelector('button[type="submit"]');
      if (submitBtn) submitBtn.click();
    })()
  `);

  const expectedRoute = username === 'admin' ? '/admin' : '/dashboard';
  for (let i = 0; i < 15; i++) {
    await sleep(1000);
    const cur = await cdp.evaluate('window.location.href');
    const url = cur.result.value || '';
    if (url.includes(expectedRoute)) {
      console.log(`Successfully authenticated to ${url}`);
      await sleep(1500);
      return true;
    }
  }
  console.warn(`Did not reach ${expectedRoute}`);
  return false;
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
    // 1. DESKTOP (1440 x 900)
    // =========================================================================
    console.log('\n--- 1. DESKTOP CAPTURE (1440x900) ---');
    await cdp.setViewport(1440, 900, false);

    // Landing Hero
    await cdp.navigate('http://localhost:3000/', 3500);
    await cdp.screenshot('screenshots/safepay_review/01_landing_hero_1440x900.png');

    // Landing Payments section
    await cdp.scrollTo(920, 1500);
    await cdp.screenshot('screenshots/safepay_review/02_landing_payments_1440x900.png');

    // Landing Security section
    await cdp.scrollTo(1850, 1500);
    await cdp.screenshot('screenshots/safepay_review/03_landing_security_1440x900.png');

    // Landing Concierge Help section
    await cdp.scrollTo(2800, 1500);
    await cdp.screenshot('screenshots/safepay_review/04_landing_help_1440x900.png');

    // Login Screen
    await cdp.navigate('http://localhost:3000/login', 3000);
    await cdp.screenshot('screenshots/safepay_review/05_login_1440x900.png');

    // Register Screen
    await cdp.navigate('http://localhost:3000/register', 3000);
    await cdp.screenshot('screenshots/safepay_review/06_register_1440x900.png');

    // Customer Authenticated Dashboard
    const custSuccess = await loginAs(cdp, 'user', 'user123');
    if (custSuccess) {
      await cdp.screenshot('screenshots/safepay_review/07_customer_dashboard_1440x900.png');

      // Transfer Page
      await cdp.navigate('http://localhost:3000/transfer', 3000);
      await cdp.screenshot('screenshots/safepay_review/08_customer_transfer_1440x900.png');

      // Transactions History
      await cdp.navigate('http://localhost:3000/transactions', 3000);
      await cdp.screenshot('screenshots/safepay_review/09_customer_transactions_1440x900.png');
    }

    // Administrator Surveillance Portal
    const adminSuccess = await loginAs(cdp, 'admin', 'admin123');
    if (adminSuccess) {
      await cdp.screenshot('screenshots/safepay_review/10_admin_operations_1440x900.png');
    }

    // =========================================================================
    // 2. TABLET (768 x 1024)
    // =========================================================================
    console.log('\n--- 2. TABLET CAPTURE (768x1024) ---');
    await cdp.setViewport(768, 1024, false);

    await cdp.navigate('http://localhost:3000/', 3500);
    await cdp.screenshot('screenshots/safepay_review/11_landing_tablet_768x1024.png');

    await cdp.navigate('http://localhost:3000/dashboard', 3000);
    await cdp.screenshot('screenshots/safepay_review/12_dashboard_tablet_768x1024.png');

    // =========================================================================
    // 3. MOBILE (390 x 844 Modern Smartphone)
    // =========================================================================
    console.log('\n--- 3. MOBILE CAPTURE (390x844) ---');
    await cdp.setViewport(390, 844, true);

    await cdp.navigate('http://localhost:3000/', 3500);
    await cdp.screenshot('screenshots/safepay_review/13_landing_mobile_390x844.png');

    await cdp.navigate('http://localhost:3000/login', 3000);
    await cdp.screenshot('screenshots/safepay_review/14_login_mobile_390x844.png');

    await cdp.navigate('http://localhost:3000/register', 3000);
    await cdp.screenshot('screenshots/safepay_review/15_register_mobile_390x844.png');

    const mobileCust = await loginAs(cdp, 'user', 'user123');
    if (mobileCust) {
      await cdp.screenshot('screenshots/safepay_review/16_dashboard_mobile_390x844.png');

      await cdp.navigate('http://localhost:3000/transfer', 3500);
      await cdp.screenshot('screenshots/safepay_review/17_transfer_mobile_390x844.png');
    }

    const mobileAdmin = await loginAs(cdp, 'admin', 'admin123');
    if (mobileAdmin) {
      await cdp.screenshot('screenshots/safepay_review/18_admin_mobile_390x844.png');
    }

    console.log('\nVisual QA Capture Complete!');
    ws.close();
  } catch (err) {
    console.error('Error during QA capture:', err);
  } finally {
    edgeProc.kill();
  }
}

run();
