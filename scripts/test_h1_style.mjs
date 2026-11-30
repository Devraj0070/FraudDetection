import { spawn } from 'child_process';

const edgePath = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const edgeProc = spawn(edgePath, [
  '--headless=new',
  '--remote-debugging-port=9230',
  '--no-sandbox',
  'about:blank'
]);

async function sleep(ms) {
  return new Promise(r => setTimeout(r, ms));
}

async function run() {
  await sleep(1500);
  try {
    const res = await fetch('http://127.0.0.1:9230/json/list');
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
          h1ParentStyle: document.querySelector('h1')?.parentElement?.getAttribute('style'),
          h1ParentClass: document.querySelector('h1')?.parentElement?.className,
          h1Outer: document.querySelector('h1')?.outerHTML
        })`,
        returnByValue: true
      }
    }));

    const result = await domCheck;
    console.log('Result:', result.result.value);
    ws.close();
  } catch (e) {
    console.error(e);
  } finally {
    edgeProc.kill();
  }
}

run();
