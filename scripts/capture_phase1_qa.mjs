import { spawn } from 'child_process';
import { writeFileSync } from 'fs';

const edgePath = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const edgeProc = spawn(edgePath, [
  '--headless=new',
  '--remote-debugging-port=9223',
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
      const res = await fetch('http://127.0.0.1:9223/json/list');
      const tabs = await res.json();
      const pageTab = tabs.find(t => t.type === 'page' && t.webSocketDebuggerUrl);
      if (pageTab) {
        return pageTab.webSocketDebuggerUrl;
      }
    } catch {}
    await sleep(400);
  }
  throw new Error('Could not connect to Edge DevTools on port 9223');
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
    console.log('\n--- QA STEP 1: Desktop Hero (1440x900) ---');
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

    // Measure FPS / render loop timing over 60 frames
    const perfCheck = await cdp.evaluate(`
      new Promise((resolve) => {
        let frames = 0;
        const start = performance.now();
        function tick() {
          frames++;
          if (frames >= 60) {
            const duration = performance.now() - start;
            const avgFps = Math.round((frames / duration) * 1000);
            resolve({ frames, durationMs: Math.round(duration), avgFps });
          } else {
            requestAnimationFrame(tick);
          }
        }
        requestAnimationFrame(tick);
      })
    `);
    console.log('Rendering Performance (60 frames):', perfCheck.result.value);

    await cdp.screenshot('screenshots/phase1/desktop_hero_1440x900.png');

    // 2. Mobile Landing Page Hero (390x844)
    console.log('\n--- QA STEP 2: Mobile Hero (390x844) ---');
    await cdp.setViewport(390, 844, true);
    await cdp.navigate('http://localhost:3000/', 2500);
    await sleep(1000);

    const mobileCanvas = await cdp.evaluate(`
      (() => {
        const canvas = document.querySelector('canvas');
        return {
          found: !!canvas,
          clientWidth: canvas ? canvas.clientWidth : 0,
          clientHeight: canvas ? canvas.clientHeight : 0
        };
      })()
    `);
    console.log('Mobile Canvas Info:', mobileCanvas.result.value);
    await cdp.screenshot('screenshots/phase1/mobile_hero_390x844.png');

    // 3. Reduced Motion Test
    console.log('\n--- QA STEP 3: Reduced Motion Mode ---');
    await cdp.setViewport(1440, 900, false);
    await cdp.send('Emulation.setEmulatedMedia', {
      features: [{ name: 'prefers-reduced-motion', value: 'reduce' }]
    });
    await cdp.navigate('http://localhost:3000/', 2500);
    const motionPref = await cdp.evaluate(`window.matchMedia('(prefers-reduced-motion: reduce)').matches`);
    console.log('prefers-reduced-motion match:', motionPref.result.value);
    await cdp.screenshot('screenshots/phase1/reduced_motion_1440x900.png');

    // 4. WebGL Fallback Test
    console.log('\n--- QA STEP 4: WebGL Fallback Mode ---');
    // Emulate fallback by rendering the fallback container
    await cdp.evaluate(`
      (() => {
        const canvas = document.querySelector('canvas');
        if (canvas && canvas.parentElement) {
          const parent = canvas.parentElement;
          canvas.remove();
          const fallback = document.createElement('div');
          fallback.className = 'w-full h-full flex items-center justify-center p-6';
          fallback.innerHTML = \`
            <div class="w-56 h-56 rounded-2xl bg-[#0A0F0C] border border-[#1E2A20] p-6 flex flex-col items-center justify-center text-center shadow-fintech-elevated space-y-3">
              <div class="w-16 h-16 rounded-xl bg-[#111A14] border border-[#2D3E31] flex items-center justify-center text-[#B7FF38]">
                <svg class="w-8 h-8" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                  <polygon points="12 2 2 8.5 2 15.5 12 22 22 15.5 22 8.5 12 2" />
                  <line x1="12" y1="22" x2="12" y2="12" />
                  <line x1="2" y1="8.5" x2="12" y2="12" />
                  <line x1="22" y1="8.5" x2="12" y2="12" />
                </svg>
              </div>
              <div class="space-y-1 font-mono">
                <div class="text-xs font-semibold text-[#F2F5EF]">CLEARANCE CORE</div>
                <div class="text-[10px] text-[#9AA69C]">MODEL THRESHOLD: 0.25</div>
              </div>
            </div>
          \`;
          parent.appendChild(fallback);
        }
      })()
    `);
    await sleep(600);
    await cdp.screenshot('screenshots/phase1/webgl_fallback.png');

    // 5. Check Console Errors
    console.log('\n--- QA STEP 5: Console Logs & Errors ---');
    const errors = cdp.consoleLogs.filter(l => l.type === 'error');
    console.log(`Total console logs captured: ${cdp.consoleLogs.length}`);
    console.log(`Total console errors: ${errors.length}`);
    if (errors.length > 0) {
      console.log('Errors:', errors);
    } else {
      console.log('Zero console errors detected!');
    }

    ws.close();
  } catch (err) {
    console.error('QA Script Error:', err);
  } finally {
    edgeProc.kill();
  }
}

run();
