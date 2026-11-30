import { spawn } from 'child_process';
import { writeFileSync, mkdirSync, existsSync } from 'fs';

const edgePath = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const edgeProc = spawn(edgePath, [
  '--headless=new',
  '--remote-debugging-port=9244',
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
      const res = await fetch('http://127.0.0.1:9244/json/list');
      const tabs = await res.json();
      const pageTab = tabs.find(t => t.type === 'page' && t.webSocketDebuggerUrl);
      if (pageTab) {
        return pageTab.webSocketDebuggerUrl;
      }
    } catch {}
    await sleep(400);
  }
  throw new Error('Could not connect to Edge DevTools on port 9244');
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

    console.log('=== 1. DESKTOP VIEWPORT (1440x900) ===');
    await cdp.setViewport(1440, 900, false);
    await cdp.navigate('http://localhost:3000/', 3000);

    // Wait for 3D canvas hydration
    for (let i = 0; i < 20; i++) {
      const res = await cdp.evaluate('!!document.querySelector("canvas")');
      if (res.result?.value) {
        console.log('Canvas confirmed in DOM');
        await sleep(2000);
        break;
      }
      await sleep(400);
    }

    // ACT 01: THE SENTINEL
    console.log('Capturing Act 01...');
    await cdp.screenshot('screenshots/final/desktop_1440x900_act01_hero.png');

    // ACT 02: PARAMETER INGESTION
    console.log('Capturing Act 02...');
    await cdp.evaluate(`document.getElementById('act-02')?.scrollIntoView({ behavior: 'instant' });`);
    await sleep(1200);
    await cdp.screenshot('screenshots/final/desktop_1440x900_act02_ingestion.png');

    // ACT 03: THE DEFENSE ENGINE
    console.log('Capturing Act 03...');
    await cdp.evaluate(`document.getElementById('act-03')?.scrollIntoView({ behavior: 'instant' });`);
    await sleep(1200);
    await cdp.screenshot('screenshots/final/desktop_1440x900_act03_engine.png');

    // ACT 04: INTERACTIVE SIMULATOR
    console.log('Capturing Act 04...');
    await cdp.evaluate(`document.getElementById('act-04')?.scrollIntoView({ behavior: 'instant' });`);
    await sleep(1200);
    await cdp.screenshot('screenshots/final/desktop_1440x900_act04_sandbox.png');

    // ACT 05: OPERATING SYSTEM
    console.log('Capturing Act 05...');
    await cdp.evaluate(`document.getElementById('act-05')?.scrollIntoView({ behavior: 'instant' });`);
    await sleep(1200);
    await cdp.screenshot('screenshots/final/desktop_1440x900_act05_os.png');

    // ACT 06: FINAL CLEARANCE
    console.log('Capturing Act 06...');
    await cdp.evaluate(`document.getElementById('act-06')?.scrollIntoView({ behavior: 'instant' });`);
    await sleep(1200);
    await cdp.screenshot('screenshots/final/desktop_1440x900_act06_clearance.png');

    // FULL PAGE DESKTOP
    console.log('Capturing Desktop Full Page...');
    await cdp.evaluate(`window.scrollTo(0, 0);`);
    await sleep(800);
    await cdp.fullPageScreenshot('screenshots/final/desktop_fullpage.png', 1440);

    // === 2. TABLET VIEWPORT (768x1024) ===
    console.log('\n=== 2. TABLET VIEWPORT (768x1024) ===');
    await cdp.setViewport(768, 1024, false);
    await cdp.navigate('http://localhost:3000/', 2500);
    await sleep(1500);
    await cdp.screenshot('screenshots/final/tablet_768x1024_hero.png');

    // === 3. MOBILE VIEWPORT (390x844) ===
    console.log('\n=== 3. MOBILE VIEWPORT (390x844) ===');
    await cdp.setViewport(390, 844, true, 2);
    await cdp.navigate('http://localhost:3000/', 2500);
    await sleep(1500);
    await cdp.screenshot('screenshots/final/mobile_390x844_hero.png');
    await cdp.fullPageScreenshot('screenshots/final/mobile_fullpage.png', 390);

    // === 4. HARD ACCEPTANCE TEST: HIDE 3D CANVAS ===
    console.log('\n=== 4. HARD ACCEPTANCE TEST: HIDING CANVAS ===');
    await cdp.setViewport(1440, 900, false);
    await cdp.navigate('http://localhost:3000/', 2000);
    await cdp.evaluate(`
      const c = document.querySelector('canvas');
      if (c) c.parentElement.style.display = 'none';
    `);
    await sleep(500);
    await cdp.screenshot('screenshots/final/hard_acceptance_test_no_canvas.png');
    console.log('Saved hard acceptance test screenshot');

    console.log('\n=== 5. CONSOLE LOGS & ERRORS CHECK ===');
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
    process.exit(0);
  }
}

run();
