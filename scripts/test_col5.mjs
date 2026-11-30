import { spawn } from 'child_process';

const edgePath = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const edgeProc = spawn(edgePath, [
  '--headless=new',
  '--remote-debugging-port=9226',
  '--no-sandbox',
  'about:blank'
]);

async function sleep(ms) {
  return new Promise(r => setTimeout(r, ms));
}

async function run() {
  await sleep(1500);
  try {
    const res = await fetch('http://127.0.0.1:9226/json/list');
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

    await sleep(4000);

    const evalId = 9999;
    const domCheck = new Promise(resolve => {
      const handler = (msg) => {
        const data = JSON.parse(msg.data);
        if (data.id === evalId) {
          ws.removeEventListener('message', handler);
          resolve(data.result);
        }
      };
      ws.addEventListener('message', handler);
    });

    ws.send(JSON.stringify({
      id: evalId,
      method: 'Runtime.evaluate',
      params: {
        expression: `({
          col5Html: document.querySelector('.lg\\\\:col-span-5')?.innerHTML?.substring(0, 500),
          scripts: Array.from(document.querySelectorAll('script[src]')).map(s => s.src)
        })`,
        returnByValue: true
      }
    }));

    const result = await domCheck;
    console.log('Result:', JSON.stringify(result.result.value, null, 2));
    ws.close();
  } catch (e) {
    console.error(e);
  } finally {
    edgeProc.kill();
  }
}

run();
