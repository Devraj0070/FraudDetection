import { spawn } from 'child_process';
import { writeFileSync } from 'fs';

const edgePath = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const edgeProc = spawn(edgePath, [
  '--headless=new',
  '--remote-debugging-port=9222',
  '--use-gl=angle',
  '--use-angle=d3d11',
  '--enable-webgl',
  '--disable-gpu-watchdog',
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

  async navigate(url, waitMs = 3000) {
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

  async scrollTo(y, waitMs = 1800) {
    await this.evaluate(`window.scrollTo({ top: ${y}, behavior: 'instant' });`);
    await sleep(waitMs);
  }
}

async function run() {
  try {
    const wsUrl = await getWsUrl();
    const ws = new WebSocket(wsUrl);
    await new Promise(r => ws.onopen = r);
    const cdp = new CdpSession(ws);

    await cdp.send('Page.enable');
    await cdp.send('Runtime.enable');

    // 1. Desktop Landing Page Hero (1440x900)
    console.log('Capturing Desktop Landing Page with 3D Shield (1440x900)...');
    await cdp.setViewport(1440, 900, false);
    await cdp.navigate('http://localhost:3000/', 3500);

    const canvasInfo = await cdp.evaluate(`
      (() => {
        const canvas = document.querySelector('canvas');
        if (!canvas) return { found: false };
        return {
          found: true,
          width: canvas.width,
          height: canvas.height,
          clientWidth: canvas.clientWidth,
          clientHeight: canvas.clientHeight,
          ariaLabel: canvas.getAttribute('aria-label')
        };
      })()
    `);
    console.log('3D Canvas Info:', canvasInfo.result.value);

    await sleep(1500);
    await cdp.screenshot('screenshots/final/web_landing_page.png');

    // 2. Desktop Scrolled to Capabilities & Protection
    console.log('Capturing Desktop Scrolled (1440x900)...');
    await cdp.scrollTo(1900, 2200);
    await cdp.screenshot('screenshots/final/web_landing_page_scrolled.png');

    // 3. Security visual and later camera perspective
    console.log('Capturing the later security perspective...');
    await cdp.scrollTo(2790, 2200);
    await cdp.screenshot('screenshots/final/web_landing_page_security.png');

    // 4. Desktop authentication screens
    await cdp.navigate('http://localhost:3000/login', 4000);
    await cdp.screenshot('screenshots/final/web_login.png');
    await cdp.navigate('http://localhost:3000/register', 4000);
    await cdp.screenshot('screenshots/final/web_register.png');

    // 5. Mobile Landing Page Hero (390x844)
    console.log('Capturing Mobile Landing Page with 3D Shield (390x844)...');
    await cdp.setViewport(390, 844, true);
    await cdp.navigate('http://localhost:3000/', 2500);
    await sleep(1000);
    await cdp.screenshot('screenshots/final/web_landing_page_mobile.png');

    // 6. Mobile Scrolled to Capabilities
    console.log('Capturing Mobile Scrolled (390x844)...');
    await cdp.scrollTo(600, 1800);
    await cdp.screenshot('screenshots/final/web_landing_page_mobile_scrolled.png');

    console.log('All landing page screenshots captured successfully!');
    ws.close();
  } catch (err) {
    console.error('Error:', err);
  } finally {
    edgeProc.kill();
  }
}

run();
