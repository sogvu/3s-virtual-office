/* The pages together with the real server code (worker/worker.mjs on a database in memory), so the interface is tested against the rules that will run.
   `site.net` breaks the network on purpose: 'cut' = the request never reaches the server, 'lost' = the server saved it but the answer is lost. */
import { office } from '../office.mjs';
import { worker } from '../office.mjs';
export async function opsSite(serve, people = []) {
  const O = office({ max: 60 }), site = { O, net: null, calls: [], delay: 0 };
  const srv = await serve({ api: async (req, res) => {
    const chunks = []; for await (const c of req) chunks.push(c); const raw = Buffer.concat(chunks), body = raw.toString(), path = req.url.split('?')[0], mode = site.net && site.net(path, body); site.calls.push({ path, at: Date.now(), body });
    if (site.delay) await new Promise(r => setTimeout(r, site.delay)); if (mode === 'cut') return req.socket.destroy(); if (mode === 'busy') { res.writeHead(500, { 'content-type': 'application/json' }); return res.end('{"ok":false,"error":"server"}'); }
    const h = new Headers(); for (const [k, v] of Object.entries(req.headers)) if (typeof v === 'string') h.set(k, v); const r = await worker.fetch(new Request(srv.url + req.url, { method: req.method, headers: h, body: req.method === 'POST' ? raw : undefined }), O.env, O.ctx);
    if (mode === 'lost') return req.socket.destroy(); const o = {}; r.headers.forEach((v, k) => { o[k] = v; }); res.writeHead(r.status, o); res.end(await r.text());
  } });
  site.url = O.origin = srv.url; if (people.length) { await O.first(); await O.add(...people.filter(p => p !== 'hc-0')); } return site;
}
/* a browser window in which `who` is already signed in (its own storage, like another computer) */
export async function signedIn(browser, site, who, hash = '', o = {}) {
  const p = await browser.page({ ctx: await browser.context(), init: "if(location.protocol!=='about:')localStorage.setItem('3s-work-space','ops')", ...o }), [name, value] = site.O.as(who).split('=');
  await p.send('Network.setCookie', { name, value, url: site.url, path: '/', secure: true, httpOnly: true, sameSite: 'Strict' }); await p.goto(site.url + '/du-an.html' + hash); await p.until("window.W3SOps&&W3SOps.mode==='on'&&document.querySelector('#view').children.length>0"); return p;
}
export const passkeys = async p => { await p.send('WebAuthn.enable'); await p.send('WebAuthn.addVirtualAuthenticator', { options: { protocol: 'ctap2', transport: 'internal', hasResidentKey: true, hasUserVerification: true, isUserVerified: true, automaticPresenceSimulation: true } }); };
