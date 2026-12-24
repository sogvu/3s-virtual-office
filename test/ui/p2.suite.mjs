/* The minute after a release: the new page is out, but the server that answers still hands out some files of the version before, or does not know a new file yet.
   It happens on every host that spreads files over many servers. Nobody may keep a mixture of two versions, and nobody may be shut out because of it.
   demo.localhost for the same reason as in p1. */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { older, pack } from '../../scripts/pack.mjs';

export default async function ({ browser, serve, step, wait, shots }) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), '3s-late-')), made = pack(tmp), live = fs.mkdtempSync(path.join(os.tmpdir(), '3s-was-')), old = older(live).V, before = f => fs.readFileSync(path.join(live, f), 'utf8'), host = s => s.url.replace('localhost', 'demo.localhost');
  const LATE = ['work-ui.js', 'work-flow.js', 'office-art.js'], GONE = 'work-posts.js';
  const site = async (o = {}) => { const x = { dir: o.dir || tmp, late: true }, patch = Object.fromEntries(LATE.map(f => ['/' + f, s => x.late && x.dir === tmp ? before(f) + '\n/* left over */' : s])); patch['/' + GONE] = s => x.late && x.dir === tmp ? null : s; if (o.sw) patch['/sw.js'] = o.sw; x.srv = await serve({ dir: () => x.dir, patch, api: (q, r) => { r.writeHead(404); r.end(); } }); x.url = host(x.srv); return x; };
  /* what this browser has kept, file by file, against what was released */
  const kept = async p => { const l = await p.eval(`caches.open('${made.V}').then(async c=>Promise.all((await c.keys()).filter(r=>/\\/(work|office)-[a-z]+\\.js/.test(r.url)).map(async r=>[r.url.split('/').pop().split('?')[0],await (await c.match(r)).text()])))`); return { n: l.length, wrong: l.filter(([f, t]) => t !== fs.readFileSync(path.join(tmp, f), 'utf8')).map(x => x[0]) }; };
  const active = p => p.eval("navigator.serviceWorker.getRegistration().then(r=>r&&r.active&&r.active.state==='activated')"), names = p => p.eval("caches.keys().then(k=>k.filter(x=>x.startsWith('3s-office')).join())"), works = p => p.until("window.W3S&&document.querySelector('.nav[data-r=posts]')&&document.querySelector('#view').textContent.length>200&&!document.querySelector('#fresh')", 30000);
  const scripts = 17;
  try {
    await Promise.all([
      step('somebody who comes for the first time in that minute: the page waits, opens again by itself when everything is there, and only right files are kept', async () => {
        const s = await site(), p = await browser.page({ ctx: await browser.context(), w: 390, h: 844, mobile: true }); await p.goto(s.url + '/du-an.html#/posts'); await p.until("document.querySelector('#fresh')"); assert.match(await p.eval("document.querySelector('#fresh').innerText"), /bản mới/); await p.shot(path.join(shots, 'p2-cho.jpg')); await p.goto(s.url + '/index.html'); await p.until("document.querySelector('#fresh')"); await wait(3000); assert.deepEqual((await kept(p)).wrong, []); assert.ok(!await active(p)); s.late = false; await p.until("window.__office&&window.workCard&&!document.querySelector('#fresh')", 30000);
        await p.goto(s.url + '/du-an.html#/posts'); await works(p); for (let i = 0; i < 100 && !await active(p); i++) await wait(200); const k = await kept(p); assert.deepEqual(k, { n: scripts, wrong: [] }); s.srv.close(); await p.goto(s.url + '/du-an.html'); await works(p); await p.close();
      }, 60000),
      step(`somebody with ${old}: keeps it whole until ${made.V} is whole, then has the new one`, async () => {
        const s = await site({ dir: live }), p = await browser.page({ ctx: await browser.context(), w: 1366, h: 768 }); await p.goto(s.url + '/index.html'); await p.until('!!window.__office', 25000); await p.goto(s.url + '/du-an.html'); for (let i = 0; i < 100 && !await active(p); i++) await wait(200); assert.equal(await names(p), old); s.dir = tmp;
        await p.goto(s.url + '/du-an.html?lai=1#/posts'); await p.until("document.querySelector('#fresh')"); await wait(3000); assert.ok((await names(p)).includes(old), 'the old version is not thrown away yet'); assert.deepEqual((await kept(p)).wrong, []); s.late = false; await works(p); assert.equal(await p.eval('location.hash'), '#/posts'); for (let i = 0; i < 100 && await names(p) !== made.V; i++) await wait(200); assert.equal(await names(p), made.V); assert.deepEqual(await kept(p), { n: scripts, wrong: [] }); await p.goto(s.url + '/index.html'); await p.until("window.__office&&window.workCard&&!document.querySelector('#fresh')", 25000); await p.close(); s.srv.close();
      }, 80000)
    ]);
    await step('the right files never come: the person is let in after the last try and asked once, not at every visit; the version before stays installed and opens without a network', async () => {
      const s = await site({ dir: live, sw: t => t.replace('TRIES = 10', 'TRIES = 2') }), p = await browser.page({ ctx: await browser.context(), w: 1366, h: 768 }); await p.goto(s.url + '/index.html'); await p.until('!!window.__office', 25000); for (let i = 0; i < 100 && !await active(p); i++) await wait(200); await p.eval("sessionStorage.setItem('3s-fresh','8')"); s.dir = tmp;
      await p.goto(s.url + '/du-an.html'); await p.until("/Đang tải nốt/.test((document.querySelector('#fresh')||{}).innerText||'')"); await p.until("/chưa tải đủ/.test((document.querySelector('#fresh')||{}).innerText||'')", 25000); assert.ok(await p.eval("document.querySelector('#fresh').getBoundingClientRect().height<120")); await p.shot(path.join(shots, 'p2-chua-du.jpg')); await p.eval("document.querySelector('#fresh [data-f=\"\"]').click()"); assert.equal(await p.eval("!!document.querySelector('#fresh')"), false);
      await p.goto(s.url + '/du-an.html'); await p.until('window.W3S&&W3S.S'); await wait(500); assert.equal(await p.eval("!!document.querySelector('#fresh')"), false, 'not asked again'); await wait(3000); assert.ok(await active(p)); assert.deepEqual((await kept(p)).wrong, []); s.srv.close(); await p.goto(s.url + '/du-an.html'); await p.until("window.W3S&&document.querySelector('#view').textContent.length>200"); assert.equal(await p.eval('W3S.BUILD'), +old.slice(11)); await p.close();
    }, 60000);
  } finally { for (const d of [tmp, live]) fs.rmSync(d, { recursive: true, force: true }); }
}
