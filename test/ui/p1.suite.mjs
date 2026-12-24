/* Released files only (what `npm run pack` puts together), in a subfolder without any server, as on GitHub Pages; and a visitor who already has the version before.
   The address is demo.localhost: a secure place for the service worker, but not "localhost", where it re-reads every file. */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { older, pack } from '../../scripts/pack.mjs';

export default async function ({ browser, serve, step, wait, shots }) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), '3s-pack-')), made = pack(tmp), live = fs.mkdtempSync(path.join(os.tmpdir(), '3s-old-')), old = older(live).V;
  const ready = p => p.until("navigator.serviceWorker.controller&&navigator.serviceWorker.controller.state==='activated'", 25000), caches = p => p.eval('caches.keys()'), host = s => s.url.replace('localhost', 'demo.localhost');
  try {
    await step('GitHub Pages: a subfolder with no server behind it. 3D office, 3S Work and the trial space open; then also without a network', async () => {
      const missing = [], site = await serve({ base: '/3s-virtual-office', dir: tmp, api: (q, r) => { missing.push(q.url); r.writeHead(404); r.end(); } }), url = host(site), p = await browser.page({ ctx: await browser.context(), w: 1366, h: 768 });
      await p.goto(url + '/'); await p.until('window.__office&&window.workCard', 25000); await ready(p); assert.deepEqual(await caches(p), [made.V]); await p.shot(path.join(shots, 'p1-pages-3d.jpg'));
      const files = await p.eval(`caches.open('${made.V}').then(c=>c.keys()).then(l=>l.map(r=>r.url))`); assert.ok(files.filter(u => u.includes('demo.localhost')).every(u => u.startsWith(url + '/')), 'every address stays inside the subfolder');
      await p.goto(url + '/du-an.html'); await p.until("window.W3S&&W3S.S.projects.length>0&&document.querySelector('#view').textContent.length>200"); assert.equal(await p.eval("[...document.images].filter(i=>i.complete&&!i.naturalWidth).length"), 0); assert.deepEqual(p.errors.filter(e => !/404/.test(e)), []);
      await p.eval("W3SStore.setSpace('trial')"); await p.goto(url + '/du-an.html?lai=1#/today'); await p.until("W3SStore.cur&&W3SStore.cur.space==='trial'&&document.querySelector('#view').textContent.length>100"); assert.equal(await p.eval("localStorage.getItem('3s-work-space')"), 'trial'); assert.deepEqual(p.errors.filter(e => !/404/.test(e)), []);
      site.close(); await p.goto(url + '/du-an.html'); await p.until("window.W3S&&document.querySelector('#view').textContent.length>100"); await p.goto(url + '/index.html'); await p.until('window.__office&&window.workCard', 25000); await p.close();
    }, 80000);
    await step(`a visitor with ${old} gets ${made.V} at the next visit: own changes stay, no file of the old version is used, the old copy is removed`, async () => {
      let dir = live; const site = await serve({ dir: () => dir, api: (q, r) => { r.writeHead(404); r.end(); } }), url = host(site), p = await browser.page({ ctx: await browser.context(), w: 1366, h: 768 });
      await p.goto(url + '/index.html'); await p.until('!!window.__office', 25000); await ready(p); assert.deepEqual(await caches(p), [old]); await p.goto(url + '/du-an.html'); await p.until('window.W3S&&W3S.S.projects.length>0');
      const was = await p.eval("(()=>{const p=W3S.S.projects.find(x=>x.status!=='done');p.topic='Dự án của riêng tôi';W3S.save();return{id:p.id,n:W3S.S.projects.length,t:W3S.S.tasks.length}})()"); dir = tmp;
      await p.goto(url + '/du-an.html'); await p.until("window.W3SStore&&W3S.S.projects.length>0", 20000); assert.equal(await p.eval(`W3S.P(${JSON.stringify(was.id)}).topic`), 'Dự án của riêng tôi'); assert.ok(await p.eval('W3S.S.projects.length') >= 60);
      assert.deepEqual(await p.eval("[...document.scripts].map(s=>s.src).filter(s=>s.includes('demo.localhost')&&!s.endsWith('?v=" + made.V.slice(11) + "'))"), []); await p.goto(url + '/index.html'); await p.until('window.__office&&window.workCard', 25000);
      for (let i = 0; i < 60 && (await caches(p)).join() !== made.V; i++) await wait(250); assert.deepEqual(await caches(p), [made.V]); assert.deepEqual(p.errors.filter(e => !/404/.test(e)), []); await p.close(); site.close();
    }, 80000);
  } finally { for (const d of [tmp, live]) fs.rmSync(d, { recursive: true, force: true }); }
}
