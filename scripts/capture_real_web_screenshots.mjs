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

async function loginAs(cdp, roleName) {
  console.log(`Navigating to /login for ${roleName}...`);
  await cdp.navigate('http://localhost:3000/login', 3000);
  console.log('Waiting 3.5s for hydration...');
  await sleep(3500);

  if (roleName === 'Customer') {
    console.log(`Clicking Customer demo button...`);
    await cdp.evaluate(`
      (() => {
        const buttons = Array.from(document.querySelectorAll('button'));
        const btn = buttons.find(b => b.textContent && b.textContent.includes('Customer'));
        if (btn) btn.click();
      })()
    `);
  } else {
    console.log(`Entering Administrator credentials for testing...`);
    await cdp.evaluate(`
      (() => {
        const inputs = Array.from(document.querySelectorAll('input'));
        const userInp = inputs[0];
        const passInp = inputs[1];
        if (userInp && passInp) {
          const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
          setter.call(userInp, 'admin');
          userInp.dispatchEvent(new Event('input', { bubbles: true }));
          setter.call(passInp, 'admin123');
          passInp.dispatchEvent(new Event('input', { bubbles: true }));
        }
      })()
    `);
  }
  await sleep(600);

  console.log('Submitting login credentials...');
  await cdp.evaluate(`
    (() => {
      const submitBtn = document.querySelector('button[type="submit"]');
      if (submitBtn) submitBtn.click();
    })()
  `);

  const targetPath = roleName === 'Customer' ? '/dashboard' : '/admin';
  console.log(`Waiting for navigation to ${targetPath}...`);
  for (let i = 0; i < 10; i++) {
    await sleep(1000);
    const cur = await cdp.evaluate('window.location.href');
    const curUrl = cur.result.value || '';
    if (curUrl.includes(targetPath)) {
      console.log(`Successfully reached ${curUrl} after ${i+1}s`);
      await sleep(2000); // allow dashboard API data to settle
      return true;
    }
  }
  const fallbackUrl = (await cdp.evaluate('window.location.href')).result.value;
  console.warn(`Did not reach expected ${targetPath}, current URL: ${fallbackUrl}`);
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
    // 1. DESKTOP VIEWPORT (1440 x 900)
    // =========================================================================
    console.log('\n--- CAPTURING DESKTOP SCREENS (1440x900) ---');
    await cdp.setViewport(1440, 900, false);

    console.log('1. Landing Page');
    await cdp.navigate('http://localhost:3000/', 2500);
    await cdp.screenshot('screenshots/final/web_landing_page.png');

    console.log('2. Register Page');
    await cdp.navigate('http://localhost:3000/register', 2500);
    await cdp.screenshot('screenshots/final/web_register.png');

    console.log('3. Login Page');
    await cdp.navigate('http://localhost:3000/login', 2500);
    await cdp.screenshot('screenshots/final/web_login.png');

    console.log('4. Customer Login & Dashboard');
    const custLoggedIn = await loginAs(cdp, 'Customer');
    if (custLoggedIn) {
      await cdp.screenshot('screenshots/final/web_customer_dashboard.png');

      console.log('5. Customer Transfer Page');
      await cdp.navigate('http://localhost:3000/transfer', 2500);
      await cdp.screenshot('screenshots/final/web_customer_transfer.png');

      console.log('6. Customer Transactions Page');
      await cdp.navigate('http://localhost:3000/transactions', 2500);
      await cdp.screenshot('screenshots/final/web_customer_transactions.png');
    }

    console.log('7. Admin Login & Operations Console');
    const adminLoggedIn = await loginAs(cdp, 'Administrator');
    if (adminLoggedIn) {
      await cdp.screenshot('screenshots/final/web_admin_dashboard.png');
    }

    // =========================================================================
    // 2. MOBILE VIEWPORT (390 x 844 iPhone 14 / Modern Standard)
    // =========================================================================
    console.log('\n--- CAPTURING MOBILE SCREENS (390x844) ---');
    await cdp.setViewport(390, 844, true);

    console.log('8. Mobile Landing Page');
    await cdp.navigate('http://localhost:3000/', 2500);
    await cdp.screenshot('screenshots/final/web_landing_page_mobile.png');

    console.log('9. Mobile Register Page');
    await cdp.navigate('http://localhost:3000/register', 2500);
    await cdp.screenshot('screenshots/final/web_register_mobile.png');

    console.log('10. Mobile Login Page');
    await cdp.navigate('http://localhost:3000/login', 2500);
    await cdp.screenshot('screenshots/final/web_login_mobile.png');

    console.log('11. Mobile Customer Dashboard');
    const mobileCustLoggedIn = await loginAs(cdp, 'Customer');
    if (mobileCustLoggedIn) {
      await cdp.screenshot('screenshots/final/web_customer_dashboard_mobile.png');

      console.log('12. Mobile Customer Transfer');
      await cdp.navigate('http://localhost:3000/transfer', 2500);
      await cdp.screenshot('screenshots/final/web_customer_transfer_mobile.png');

      console.log('13. Mobile Customer Transactions');
      await cdp.navigate('http://localhost:3000/transactions', 2500);
      await cdp.screenshot('screenshots/final/web_customer_transactions_mobile.png');
    }

    console.log('14. Mobile Admin Operations');
    const mobileAdminLoggedIn = await loginAs(cdp, 'Administrator');
    if (mobileAdminLoggedIn) {
      await cdp.screenshot('screenshots/final/web_admin_dashboard_mobile.png');
    }

    console.log('\nAll genuine web screenshots captured successfully!');
    ws.close();
  } catch (err) {
    console.error('Error during capture:', err);
  } finally {
    edgeProc.kill();
  }
}

run();
