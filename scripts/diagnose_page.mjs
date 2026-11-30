import { spawn } from 'child_process';

const edgePath = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const edgeProc = spawn(edgePath, [
  '--headless=new',
  '--remote-debugging-port=9224',
  '--no-sandbox',
  'about:blank'
]);

async function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function run() {
  await sleep(1500);
  try {
    const res = await fetch('http://127.0.0.1:9224/json/list');
    const tabs = await res.json();
    const tab = tabs.find(t => t.type === 'page' && t.webSocketDebuggerUrl);
    if (!tab) throw new Error('No page tab');
    const ws = new WebSocket(tab.webSocketDebuggerUrl);
    await new Promise(r => ws.onopen = r);

    ws.onmessage = (msg) => {
      const data = JSON.parse(msg.data);
      if (data.method === 'Runtime.exceptionThrown') {
        console.error('CLIENT EXCEPTION:', JSON.stringify(data.params.exceptionDetails));
      }
      if (data.method === 'Runtime.consoleAPICalled') {
        console.log('CONSOLE:', data.params.type, data.params.args.map(a => a.value || a.description).join(' '));
      }
    };

    ws.send(JSON.stringify({ id: 1, method: 'Page.enable' }));
    ws.send(JSON.stringify({ id: 2, method: 'Runtime.enable' }));
    ws.send(JSON.stringify({ id: 3, method: 'Page.navigate', params: { url: 'http://localhost:3000/' } }));

    await sleep(4000);
    ws.close();
  } catch (e) {
    console.error(e);
  } finally {
    edgeProc.kill();
  }
}

run();
