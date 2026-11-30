import { spawn } from 'child_process';
import { writeFileSync, mkdirSync, existsSync } from 'fs';

const edgePath = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const edgeProc = spawn(edgePath, [
  '--headless=new',
  '--remote-debugging-port=9235',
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
  for (let i = 0; i < 30; i++) {
    try {
      const res = await fetch('http://127.0.0.1:9235/json/list');
      const tabs = await res.json();
      const pageTab = tabs.find(t => t.type === 'page' && t.webSocketDebuggerUrl);
      if (pageTab) {
        return pageTab.webSocketDebuggerUrl;
      }
    } catch {}
    await sleep(400);
  }
  throw new Error('Could not connect to Edge DevTools on port 9235');
}

class CdpSession {
  constructor(ws) {
    this.ws = ws;
    this.id = 1;
    this.callbacks = new Map();
    this.consoleLogs = [];
    ws.onmessage = (event) => {
      const data = JSON.parse(event.data);
      if (data.method === 'Runtime.consoleAPICalled') {
        const text = data.params.args.map(a => a.value || a.description || '').join(' ');
        this.consoleLogs.push({ type: data.params.type, text });
      }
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

  async setViewport(width, height, isMobile = false, scale = 1) {
    await this.send('Emulation.setDeviceMetricsOverride', {
      width,
      height,
      deviceScaleFactor: scale,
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

  async screenshot(path, clip = null) {
    const params = { format: 'png' };
    if (clip) params.clip = clip;
    const { data } = await this.send('Page.captureScreenshot', params);
    writeFileSync(path, Buffer.from(data, 'base64'));
    console.log(`Saved screenshot: ${path}`);
  }

  async fullPageScreenshot(path, width) {
    const layout = await this.send('Page.getLayoutMetrics');
    const contentSize = layout.contentSize;
    const height = Math.ceil(contentSize.height);

    await this.send('Emulation.setDeviceMetricsOverride', {
      width,
      height,
      deviceScaleFactor: 1,
      mobile: false
    });
    await sleep(600);

    const { data } = await this.send('Page.captureScreenshot', {
      format: 'png',
      captureBeyondViewport: true
    });
    writeFileSync(path, Buffer.from(data, 'base64'));
    console.log(`Saved Full-Page Screenshot: ${path} (${width}x${height})`);
  }
}

async function run() {
  if (!existsSync('screenshots/final')) {
    mkdirSync('screenshots/final', { recursive: true });
  }

  try {
    const wsUrl = await getWsUrl();
    const ws = new WebSocket(wsUrl);
    await new Promise(r => ws.onopen = r);
    const cdp = new CdpSession(ws);

    await cdp.send('Page.enable');
    await cdp.send('Runtime.enable');

    console.log('--- 1. DESKTOP VIEWPORT (1440x900) ---');
    await cdp.setViewport(1440, 900, false);
    await cdp.navigate('http://localhost:3000/', 2500);
    for (let i = 0; i < 20; i++) {
      const res = await cdp.evaluate('!!document.querySelector("canvas")');
      if (res.result?.value) {
        console.log('Canvas confirmed in DOM');
        await sleep(1500);
        break;
      }
      await sleep(400);
    }

    // ACT 01 Hero Screenshot
    await cdp.screenshot('screenshots/final/desktop_1440x900_act01_hero.png');

    // ACT 02 Ingestion
    await cdp.evaluate(`document.getElementById('ingestion')?.scrollIntoView({ behavior: 'instant' });`);
    await sleep(800);
    await cdp.screenshot('screenshots/final/desktop_1440x900_act02_ingestion.png');

    // ACT 03 Engine
    await cdp.evaluate(`document.getElementById('engine')?.scrollIntoView({ behavior: 'instant' });`);
    await sleep(800);
    await cdp.screenshot('screenshots/final/desktop_1440x900_act03_engine.png');

    // ACT 04 Sandbox
    await cdp.evaluate(`document.getElementById('demo')?.scrollIntoView({ behavior: 'instant' });`);
    await sleep(800);
    await cdp.screenshot('screenshots/final/desktop_1440x900_act04_sandbox.png');

    // ACT 05 OS
    await cdp.evaluate(`document.getElementById('os')?.scrollIntoView({ behavior: 'instant' });`);
    await sleep(800);
    await cdp.screenshot('screenshots/final/desktop_1440x900_act05_os.png');

    // Reset to top and capture Full-Page Desktop
    await cdp.evaluate(`window.scrollTo(0, 0);`);
    await sleep(600);
    console.log('--- 2. DESKTOP FULL PAGE ---');
    await cdp.fullPageScreenshot('screenshots/final/desktop_fullpage.png', 1440);

    // TABLET VIEWPORT (768x1024)
    console.log('--- 3. TABLET VIEWPORT (768x1024) ---');
    await cdp.setViewport(768, 1024, false);
    await cdp.navigate('http://localhost:3000/', 2500);
    await cdp.screenshot('screenshots/final/tablet_768x1024_hero.png');

    // MOBILE VIEWPORT (390x844)
    console.log('--- 4. MOBILE VIEWPORT (390x844) ---');
    await cdp.setViewport(390, 844, true, 2);
    await cdp.navigate('http://localhost:3000/', 2500);
    await cdp.screenshot('screenshots/final/mobile_390x844_hero.png');

    // Reset to top and capture Full-Page Mobile
    console.log('--- 5. MOBILE FULL PAGE ---');
    await cdp.fullPageScreenshot('screenshots/final/mobile_fullpage.png', 390);

    console.log('\n--- 6. CONSOLE LOGS & ERRORS CHECK ---');
    const errors = cdp.consoleLogs.filter(l => l.type === 'error');
    console.log(`Console error count: ${errors.length}`);
    if (errors.length > 0) {
      console.log('Errors:', errors);
    } else {
      console.log('Clean execution: 0 console errors!');
    }

    ws.close();
  } catch (err) {
    console.error('QA Execution Error:', err);
  } finally {
    edgeProc.kill();
  }
}

run();
