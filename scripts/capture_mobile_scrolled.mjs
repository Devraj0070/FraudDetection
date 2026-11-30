import { spawn } from 'child_process';
import { writeFileSync } from 'fs';

const edgePath = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const edgeProc = spawn(edgePath, [
  '--headless=new',
  '--remote-debugging-port=9231',
  '--use-gl=angle',
  '--use-angle=d3d11',
  '--enable-webgl',
  '--no-sandbox',
  'about:blank'
]);

async function sleep(ms) {
  return new Promise(r => setTimeout(r, ms));
}

async function run() {
  await sleep(1500);
  try {
    const res = await fetch('http://127.0.0.1:9231/json/list');
    const tabs = await res.json();
    const tab = tabs.find(t => t.type === 'page');
    const ws = new WebSocket(tab.webSocketDebuggerUrl);
    await new Promise(r => ws.onopen = r);

    let id = 1;
    const send = (method, params = {}) => {
      const msgId = id++;
      return new Promise(resolve => {
        const handler = (msg) => {
          const data = JSON.parse(msg.data);
          if (data.id === msgId) {
            ws.removeEventListener('message', handler);
            resolve(data.result);
          }
        };
        ws.addEventListener('message', handler);
        ws.send(JSON.stringify({ id: msgId, method, params }));
      });
    };

    await send('Page.enable');
    await send('Runtime.enable');
    await send('Emulation.setDeviceMetricsOverride', {
      width: 390,
      height: 844,
      deviceScaleFactor: 2,
      mobile: true
    });

    await send('Page.navigate', { url: 'http://localhost:3000/' });
    await sleep(2500);

    // Scroll to center the 3D core in view
    await send('Runtime.evaluate', { expression: 'window.scrollTo(0, 260);' });
    await sleep(800);

    const { data } = await send('Page.captureScreenshot', { format: 'png' });
    writeFileSync('screenshots/phase1/mobile_hero_scrolled_390x844.png', Buffer.from(data, 'base64'));
    console.log('Saved mobile scrolled screenshot: screenshots/phase1/mobile_hero_scrolled_390x844.png');

    ws.close();
  } catch (e) {
    console.error(e);
  } finally {
    edgeProc.kill();
  }
}

run();
