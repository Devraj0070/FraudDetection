import { spawn } from 'child_process';

const edgePath = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const edgeProc = spawn(edgePath, [
  '--headless=new',
  '--remote-debugging-port=9228',
  '--use-gl=angle',
  '--use-angle=d3d11',
  '--enable-webgl',
  '--disable-gpu-watchdog',
  '--no-sandbox',
  'about:blank'
]);

async function sleep(ms) {
  return new Promise(r => setTimeout(r, ms));
}

async function run() {
  await sleep(1500);
  try {
    const res = await fetch('http://127.0.0.1:9228/json/list');
    const tabs = await res.json();
    const tab = tabs.find(t => t.type === 'page');
    const ws = new WebSocket(tab.webSocketDebuggerUrl);
    await new Promise(r => ws.onopen = r);

    const send = (method, params = {}) => {
      ws.send(JSON.stringify({ id: Math.floor(Math.random() * 100000), method, params }));
    };

    send('Page.enable');
    send('Runtime.enable');
    send('Page.navigate', { url: 'http://localhost:3000/' });

    console.log('Navigated, polling for canvas...');
    let found = false;
    for (let i = 0; i < 20; i++) {
      await sleep(500);
      const evalId = 1000 + i;
      const check = new Promise(resolve => {
        const handler = (msg) => {
          const data = JSON.parse(msg.data);
          if (data.id === evalId) {
            ws.removeEventListener('message', handler);
            resolve(data.result?.result?.value);
          }
        };
        ws.addEventListener('message', handler);
      });
      ws.send(JSON.stringify({
        id: evalId,
        method: 'Runtime.evaluate',
        params: {
          expression: `({
            hasCanvas: !!document.querySelector('canvas'),
            canvasW: document.querySelector('canvas')?.clientWidth,
            h1Opacity: window.getComputedStyle(document.querySelector('h1')?.parentElement || document.body).opacity
          })`,
          returnByValue: true
        }
      }));
      const state = await check;
      console.log(`Poll ${i + 1}:`, state);
      if (state?.hasCanvas) {
        found = true;
        break;
      }
    }

    console.log('Final Found Canvas:', found);
    ws.close();
  } catch (e) {
    console.error(e);
  } finally {
    edgeProc.kill();
  }
}

run();
