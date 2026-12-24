/* What is uploaded: every script says which version it belongs to, and the pages and the service worker look at it. The working files stay plain. */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pack } from '../scripts/pack.mjs';
const root = path.resolve(import.meta.dirname, '../public'), read = (d, f) => fs.readFileSync(path.join(d, f), 'utf8');
/* the service worker of `dir` with a pretend browser around it; `files` = what the server hands out, called with the round */
const worker = (dir, files, o = {}) => { const on = {}, kept = new Map(), st = { rounds: 0, kept }, put = async (u, r) => { kept.set(u, await r.text()); }; let asked = new Set();
  const fetcher = async q => { const u = q.url.replace('https://x.test/', '') || './'; if (asked.has(u)) { asked = new Set(); st.rounds++; } asked.add(u); const t = files(u.split('?')[0], st.rounds); return t == null ? new Response('', { status: 404 }) : new Response(t); };
  new Function('self', 'location', 'caches', 'fetch', 'Request', 'setTimeout', read(dir, 'sw.js'))({ addEventListener: (n, f) => { on[n] = f; }, skipWaiting: () => { st.started = true; }, registration: { scope: 'https://x.test/' } }, { hostname: 'x.test', origin: 'https://x.test' }, { open: async () => ({ put }) }, fetcher, class { constructor(u) { this.url = new URL(u, 'https://x.test/').href; } }, f => f());
  st.install = () => new Promise((ok, no) => on.install({ waitUntil: p => p.then(ok, no) })); return st; };

test('packed files carry their version, the working files do not', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), '3s-stamp-')); try {
    const { V } = pack(dir), v = V.slice(11), js = fs.readdirSync(dir).filter(f => /^(work|office)-.*\.js$/.test(f)); assert.ok(js.length >= 17);
    for (const f of js) { const t = read(dir, f); assert.ok(t.endsWith(`;(self.W3S_V = self.W3S_V || {})['${f}'] = ${v};\n`), f); assert.doesNotThrow(() => new Function(t), f); assert.doesNotMatch(read(root, f), /W3S_V/, f); }
    for (const f of ['sw.js', 'index.html', 'du-an.html']) { assert.match(read(dir, f), /const SURE = true/); assert.match(read(root, f), /const SURE = false/); }
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});
test('a new version is installed only when every file is right: old and missing ones are asked for again, for good it gives up and installs nothing', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), '3s-sw-')); try {
    const { V } = pack(dir), now = f => read(dir, f === './' ? 'index.html' : f.endsWith('.png') || f.endsWith('.svg') ? 'manifest.webmanifest' : f), was = f => f === 'work-posts.js' ? null : f === 'work-ui.js' ? '/* the version before */' : f === 'du-an.html' ? '<script src="work-core.js?v=1"></script>' : now(f);
    const a = worker(dir, (f, round) => round < 3 ? was(f) : now(f)); await a.install(); assert.ok(a.started && a.rounds === 3); assert.equal(a.kept.get('work-ui.js?v=' + V.slice(11)), now('work-ui.js')); assert.ok(a.kept.has('./') && a.kept.has('work-posts.js?v=' + V.slice(11)));
    const b = worker(dir, was); await assert.rejects(b.install(), /not complete yet: du-an\.html, work-posts\.js\?v=\d+, work-ui\.js/); assert.ok(!b.started); assert.ok(![...b.kept.values()].includes('/* the version before */'), 'nothing old is kept');
    const c = worker(root, f => f === 'work-ui.js' ? '/* being worked on */' : 'x'); await c.install(); assert.ok(c.started, 'the working files are taken as they are');
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});
