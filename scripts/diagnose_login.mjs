import { spawn } from 'child_process';

const edgePath = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const edgeProc = spawn(edgePath, [
  '--headless=new',
  '--remote-debugging-port=9222',
  '--disable-gpu',
  '--no-sandbox',
  '--disable-extensions',
  'about:blank'
]);

async function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function run() {
  await sleep(1500);
  try {
    const res = await fetch('http://127.0.0.1:9222/json/list');
    const tabs = await res.json();
    const pageTab = tabs.find(t => t.type === 'page' && t.webSocketDebuggerUrl);
    const ws = new WebSocket(pageTab.webSocketDebuggerUrl);
    await new Promise(r => ws.onopen = r);

    let id = 1;
    function send(method, params = {}) {
      return new Promise((resolve) => {
        const reqId = id++;
        const handler = (evt) => {
          const msg = JSON.parse(evt.data);
          if (msg.id === reqId) {
            ws.removeEventListener('message', handler);
            resolve(msg.result);
          }
        };
        ws.addEventListener('message', handler);
        ws.send(JSON.stringify({ id: reqId, method, params }));
      });
    }

    ws.addEventListener('message', (evt) => {
      const msg = JSON.parse(evt.data);
      if (msg.method === 'Runtime.consoleAPICalled') {
        console.log('BROWSER CONSOLE:', msg.params.type, msg.params.args.map(a => a.value || a.description).join(' '));
      }
      if (msg.method === 'Network.responseReceived') {
        console.log('NETWORK:', msg.params.response.url, msg.params.response.status);
      }
    });

    await send('Runtime.enable');
    await send('Page.enable');
    await send('Network.enable');

    console.log('Navigating to login...');
    await send('Page.navigate', { url: 'http://localhost:3000/login' });
    
    // Wait for full hydration
    console.log('Waiting 5s for hydration...');
    await sleep(5000);

    console.log('Clicking Customer demo button...');
    const clickRes = await send('Runtime.evaluate', {
      expression: `(() => {
        const buttons = Array.from(document.querySelectorAll('button'));
        const customerBtn = buttons.find(b => b.textContent && b.textContent.includes('Customer'));
        if (customerBtn) {
          customerBtn.click();
        }
        const userInp = document.querySelector('input[type="text"]');
        const passInp = document.querySelector('input[type="password"]');
        return {
          foundBtn: !!customerBtn,
          userVal: userInp ? userInp.value : null,
          passVal: passInp ? passInp.value : null
        };
      })()`,
      returnByValue: true
    });
    console.log('Inputs after click:', clickRes.result.value);

    await sleep(500);
    console.log('Submitting form...');
    await send('Runtime.evaluate', {
      expression: `(() => {
        const submitBtn = document.querySelector('button[type="submit"]');
        if (submitBtn) submitBtn.click();
      })()`
    });

    for (let i = 0; i < 6; i++) {
      await sleep(1000);
      const cur = await send('Runtime.evaluate', {
        expression: '({ url: window.location.href, text: document.body.innerText.slice(0, 100) })',
        returnByValue: true
      });
      console.log(`Sec ${i+1}:`, cur.result.value);
    }

    ws.close();
  } catch (e) {
    console.error(e);
  } finally {
    edgeProc.kill();
  }
}

run();
