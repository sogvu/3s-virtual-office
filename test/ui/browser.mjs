/* Small headless-Chrome driver for the interface tests. No library: Chrome's own debugging protocol over WebSocket.
   serve() hands out the project files on a free port; `api` may answer /api/* so no real server is ever contacted.
   `dir` may be a function: a new release is put up while a visitor is there. `patch` changes one file on its way out, e.g. to give the service worker a pretend subscription; null = that file is not there. */
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';

export const root = path.resolve(import.meta.dirname, '../../public');
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml' };
export const wait = ms => new Promise(r => setTimeout(r, ms));

export function serve({ base = '', api = null, dir = root, port = 0, patch = {} } = {}) {
  const srv = http.createServer(async (req, res) => {
    let p = decodeURIComponent(req.url.split('?')[0]);
    if (p.startsWith('/api/')) { if (api) return api(req, res); res.writeHead(404); return res.end('not found'); }
    if (base) { if (!p.startsWith(base + '/')) { res.writeHead(404); return res.end(); } p = p.slice(base.length); }
    if (p === '/') p = '/index.html';
    const at = typeof dir === 'function' ? dir() : dir; const f = path.join(at, p);
    if (!f.startsWith(at) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end(); }
    const other = patch[p] ? patch[p](fs.readFileSync(f, 'utf8')) : undefined; if (other === null) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream', 'cache-control': 'no-store' }); if (other !== undefined) return res.end(other); fs.createReadStream(f).pipe(res);
  });
  return new Promise(r => srv.listen(port, '127.0.0.1', () => r({ url: `http://localhost:${srv.address().port}${base}`, close: () => { srv.closeAllConnections(); srv.close(); } })));
}

async function connect(wsUrl) {
  const ws = new WebSocket(wsUrl); await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
  let id = 0; const pend = new Map(), hs = {};
  ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id && pend.has(m.id)) { const [a, b] = pend.get(m.id); pend.delete(m.id); m.error ? b(new Error(m.error.message)) : a(m.result); } else (hs[m.method] || []).forEach(f => f(m.params)); };
  return { send: (method, params = {}) => new Promise((a, b) => { const i = ++id; pend.set(i, [a, b]); ws.send(JSON.stringify({ id: i, method, params })); }), on: (m, f) => (hs[m] = hs[m] || []).push(f), close: () => ws.close() };
}

export async function chrome() {
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), '3s-ui-'));
  const proc = spawn(CHROME, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--no-first-run', '--no-default-browser-check', '--hide-scrollbars', '--mute-audio', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows', '--use-angle=metal', '--ignore-gpu-blocklist', 'about:blank'], { stdio: 'ignore' });
  const portFile = path.join(profile, 'DevToolsActivePort'); let port = 0;
  for (let i = 0; i < 120 && !port; i++) { await wait(100); try { port = +fs.readFileSync(portFile, 'utf8').split('\n')[0]; } catch {} }
  if (!port) { proc.kill(); throw new Error('Chrome did not start'); }
  const api = async (p, method = 'GET') => (await fetch(`http://127.0.0.1:${port}${p}`, { method })).json();
  const browserWs = await connect((await api('/json/version')).webSocketDebuggerUrl);
  return {
    port,
    /* every page opened with its own `ctx` has separate storage, like a different computer */
    async context() { return (await browserWs.send('Target.createBrowserContext')).browserContextId; },
    async page({ w = 1366, h = 768, dsf = 1, mobile = false, dark = false, ctx, init = '', fonts = !!process.env.SHOTS } = {}) {
      const { targetId } = await browserWs.send('Target.createTarget', { url: 'about:blank', ...(ctx ? { browserContextId: ctx } : {}) });
      const c = await connect(`ws://127.0.0.1:${port}/devtools/page/${targetId}`);
      const errors = [], failed = [];
      c.on('Runtime.exceptionThrown', e => errors.push((e.exceptionDetails.exception?.description || e.exceptionDetails.text).slice(0, 400)));
      c.on('Runtime.consoleAPICalled', e => { if (e.type === 'error') errors.push('console: ' + e.args.map(a => a.value ?? a.description).join(' ').slice(0, 400)); });
      c.on('Network.responseReceived', e => { if (e.response.status >= 400) failed.push(e.response.status + ' ' + e.response.url); });
      await Promise.all([c.send('Page.enable'), c.send('Runtime.enable'), c.send('Network.enable')]);
      if (!fonts) await c.send('Network.setBlockedURLs', { urls: ['*fonts.googleapis.com*', '*fonts.gstatic.com*'] }); /* waiting for web fonts makes behaviour tests slow and uneven; layout sweeps and screenshots do load them */
      if (init) await c.send('Page.addScriptToEvaluateOnNewDocument', { source: init });
      const size = (w, h, mob = mobile) => c.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: dsf, mobile: mob });
      await size(w, h); if (mobile) await c.send('Emulation.setTouchEmulationEnabled', { enabled: true });
      if (dark) await c.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'dark' }] });
      const ev = async x => { let k; const r = await Promise.race([c.send('Runtime.evaluate', { expression: x, awaitPromise: true, returnByValue: true, userGesture: true }), new Promise((_, no) => { k = setTimeout(() => no(new Error('no answer from the page: ' + x.slice(0, 120))), 20000); })]).finally(() => clearTimeout(k)); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text); return r.result.value; };
      const keyInfo = { Enter: [13, '\r'], Escape: [27], Tab: [9], ArrowDown: [40], ArrowUp: [38], ' ': [32, ' '] };
      const page = {
        ...c, errors, failed, size, eval: ev, targetId,
        async goto(url) { let ok; const l = new Promise(r => ok = r); c.on('Page.loadEventFired', () => ok()); await c.send('Page.navigate', { url }); await Promise.race([l, wait(20000)]); await wait(150); },
        async until(expr, ms = 8000) { const t = Date.now(); for (;;) { let v; try { v = await ev(expr); } catch {} if (v) return v; if (Date.now() - t > ms) throw new Error('timeout: ' + expr); await wait(60); } },
        async click(sel) { const r = await ev(`(()=>{const e=document.querySelector(${JSON.stringify(sel)});if(!e)return null;e.scrollIntoView({block:'nearest',inline:'nearest'});const b=e.getBoundingClientRect();return [b.x+b.width/2,b.y+b.height/2]})()`); if (!r) throw new Error('no element: ' + sel);
          for (const type of ['mouseMoved', 'mousePressed', 'mouseReleased']) await c.send('Input.dispatchMouseEvent', { type, x: r[0], y: r[1], button: type === 'mouseMoved' ? 'none' : 'left', clickCount: 1 }); await wait(80); },
        async key(k, mod = 0) { const [code, text] = keyInfo[k] || [k.toUpperCase().charCodeAt(0), mod ? undefined : k]; const p = { key: k, code: k.length === 1 ? 'Key' + k.toUpperCase() : k, windowsVirtualKeyCode: code, modifiers: mod, ...(text ? { text } : {}) }; await c.send('Input.dispatchKeyEvent', { type: 'keyDown', ...p }); await c.send('Input.dispatchKeyEvent', { type: 'keyUp', ...p }); await wait(50); },
        async type(sel, text) { await ev(`(()=>{const e=document.querySelector(${JSON.stringify(sel)});e.focus();if(e.select)e.select()})()`); await c.send('Input.insertText', { text }); await wait(50); },
        async shot(file, full) { const s = await c.send('Page.captureScreenshot', { format: 'jpeg', quality: 86, ...(full ? { captureBeyondViewport: true } : {}) }); fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, Buffer.from(s.data, 'base64')); },
        overflow: () => ev(`(()=>{const d=document.documentElement;return Math.max(d.scrollWidth,document.body.scrollWidth)-Math.min(innerWidth,d.clientWidth)})()`),
        close: () => browserWs.send('Target.closeTarget', { targetId }).catch(() => {})
      };
      return page;
    },
    async close() { try { await browserWs.send('Browser.close'); } catch {} await wait(200); proc.kill(); fs.rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); }
  };
}
