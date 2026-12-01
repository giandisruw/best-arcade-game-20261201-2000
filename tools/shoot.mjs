// Screenshot + playtest driver for GLOAM (Node 22 stdlib only).
// Usage:
//   node tools/shoot.mjs <baseUrl> <shots.json> <outDir> [port]
//   node tools/shoot.mjs --playtest <baseUrl> [port]
// Talks to a headless Chromium already listening on the CDP port.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function connect(port) {
  const list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
  const page = list.find((t) => t.type === 'page');
  if (!page) throw new Error('no page target');
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  let id = 0;
  const pending = new Map();
  const events = [];
  ws.onmessage = (ev) => {
    const msg = JSON.parse(ev.data);
    if (msg.id !== undefined && pending.has(msg.id)) {
      const { resolve, reject } = pending.get(msg.id);
      pending.delete(msg.id);
      msg.error ? reject(new Error(JSON.stringify(msg.error))) : resolve(msg.result);
    } else if (msg.method) {
      events.push(msg);
    }
  };
  await new Promise((res, rej) => {
    ws.onopen = res;
    ws.onerror = rej;
  });
  const send = (method, params = {}) =>
    new Promise((resolve, reject) => {
      const mid = ++id;
      pending.set(mid, { resolve, reject });
      ws.send(JSON.stringify({ id: mid, method, params }));
    });
  return { ws, send, events };
}

async function evalJs(send, expression) {
  const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
  if (r.exceptionDetails) throw new Error('eval failed: ' + JSON.stringify(r.exceptionDetails).slice(0, 500));
  return r.result?.value;
}

async function shoot(base, shotsFile, outDir, port) {
  const shots = JSON.parse(readFileSync(shotsFile, 'utf8'));
  mkdirSync(outDir, { recursive: true });
  const { ws, send, events } = await connect(port);
  await send('Page.enable');
  await send('Runtime.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
  const errors = [];
  const origPush = events.push.bind(events);
  // Collect console errors / exceptions as they arrive.
  const seen = new Set();
  const pollErrors = () => {
    for (const ev of events) {
      if (seen.has(ev)) continue;
      seen.add(ev);
      if (ev.method === 'Runtime.exceptionThrown') errors.push('EXCEPTION: ' + JSON.stringify(ev.params.exceptionDetails).slice(0, 400));
      if (ev.method === 'Runtime.consoleAPICalled' && ev.params.type === 'error') errors.push('CONSOLE.ERROR: ' + JSON.stringify(ev.params.args).slice(0, 400));
      if (ev.method === 'Network.loadingFailed') errors.push('NETFAIL: ' + ev.params.errorText);
    }
  };
  for (const shot of shots) {
    const url = base + shot.query + '&_t=' + Date.now();
    await send('Page.navigate', { url });
    // Wait for the staged scene to paint.
    let ready = false;
    for (let i = 0; i < 60; i += 1) {
      await sleep(250);
      pollErrors();
      try {
        ready = await evalJs(send, 'window.__shotReady === true');
      } catch { /* page still loading */ }
      if (ready) break;
    }
    if (!ready) throw new Error(`shot ${shot.name} never became ready`);
    const img = await send('Page.captureScreenshot', { format: 'jpeg', quality: 82 });
    writeFileSync(`${outDir}/${shot.name}`, Buffer.from(img.data, 'base64'));
    const info = await evalJs(send, `(()=>{const s=window.__gloam?null:null; return document.title})()`);
    console.log(`wrote ${outDir}/${shot.name}`);
  }
  pollErrors();
  console.log(errors.length ? `CONSOLE/NW ERRORS:\n${errors.join('\n')}` : 'no console/network errors during shots');
  ws.close();
  process.exit(0);
}

async function playtest(base, port) {
  const { ws, send, events } = await connect(port);
  await send('Page.enable');
  await send('Runtime.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
  const errors = [];
  const seen = new Set();
  const pollErrors = () => {
    for (const ev of events) {
      if (seen.has(ev)) continue;
      seen.add(ev);
      if (ev.method === 'Runtime.exceptionThrown') errors.push('EXCEPTION: ' + JSON.stringify(ev.params.exceptionDetails).slice(0, 400));
      if (ev.method === 'Runtime.consoleAPICalled' && ev.params.type === 'error') errors.push('CONSOLE.ERROR: ' + JSON.stringify(ev.params.args).slice(0, 400));
    }
  };
  const key = async (type, k, code, keyCode) => {
    await send('Input.dispatchKeyEvent', { type, key: k, code, windowsVirtualKeyCode: keyCode, nativeVirtualKeyCode: keyCode });
  };
  const state = () => evalJs(send, `(()=>{const g=window.__gloam; if(!g) return 'no-hook'; const s=g.state(); return JSON.stringify({screen:g.screen(), score:s.score, lives:s.lives, wave:s.wave, combo:s.combo, energy:Math.round(s.energy), wisps:s.wisps.length, spores:s.spores.length, x:Math.round(s.player.x), y:Math.round(s.player.y)})})()`);
  await send('Page.navigate', { url: base + '?seed=42&_t=' + Date.now() });
  await sleep(1500);
  pollErrors();
  console.log('title:', await state());
  // Start the game with Space.
  await key('keyDown', ' ', 'Space', 32);
  await key('keyUp', ' ', 'Space', 32);
  await sleep(500);
  console.log('after start:', await state());
  // Fly around and pulse for 25 seconds of game time.
  const keys = [
    ['d', 'KeyD', 68], ['w', 'KeyW', 87], ['a', 'KeyA', 65], ['s', 'KeyS', 83],
  ];
  let ki = 0;
  for (let t = 0; t < 25; t += 1) {
    const [k, code, kc] = keys[ki % keys.length];
    ki += 1;
    await key('keyDown', k, code, kc);
    await sleep(700);
    await key('keyUp', k, code, kc);
    // Pulse every few seconds.
    await key('keyDown', ' ', 'Space', 32);
    await key('keyUp', ' ', 'Space', 32);
    await sleep(300);
    pollErrors();
  }
  console.log('after 25s play:', await state());
  // Keep playing until game over (or 150s cap) with a dumb wander + pulse.
  let over = false;
  for (let t = 0; t < 150 && !over; t += 1) {
    const [k, code, kc] = keys[ki % keys.length];
    ki += 1;
    await key('keyDown', k, code, kc);
    await sleep(600);
    await key('keyUp', k, code, kc);
    await key('keyDown', ' ', 'Space', 32);
    await key('keyUp', ' ', 'Space', 32);
    await sleep(400);
    const s = await state();
    console.log(`t+${t}s:`, s);
    over = JSON.parse(s).screen === 'over';
    pollErrors();
  }
  console.log('final:', await state());
  // Restart from game over.
  await key('keyDown', ' ', 'Space', 32);
  await key('keyUp', ' ', 'Space', 32);
  await sleep(600);
  console.log('after restart:', await state());
  pollErrors();
  console.log(errors.length ? `CONSOLE ERRORS:\n${errors.join('\n')}` : 'no console errors during playtest');
  ws.close();
  process.exit(0);
}

const args = process.argv.slice(2);
if (args[0] === '--playtest') {
  await playtest(args[1], Number(args[2] ?? 9223));
} else {
  await shoot(args[0], args[1], args[2], Number(args[3] ?? 9223));
}
