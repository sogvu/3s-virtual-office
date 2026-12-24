/* What does the free plan of D1 have to do? The real server code on Cloudflare's local server with 10,000 tasks; rows read and written are counted by D1 itself.
   Usage: npm run test:perf:d1. Limits of the plan: 5,000,000 rows read, 100,000 rows written, 100,000 requests a day; 50 queries per request. */
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { A, clean, config, freePort, put, root, run, sqlite, start, stop } from '../worker/local.mjs';
import { office, video, rid } from '../office.mjs';
import { fill } from './data.mjs';

const N = +process.argv[2] || 10000, out = {}; let O;
try {
  fs.mkdirSync(path.join(A, '../site')); fs.writeFileSync(path.join(A, '../site/index.html'), 'x');
  /* the same Worker with a counter around the database */
  config(put('count.mjs', `import w from ${JSON.stringify(path.join(root, 'worker/worker.mjs'))};
const db = (d, c) => { const add = r => { c.r += r.meta.rows_read || 0; c.each.push(r.meta.rows_read || 0); c.w += r.meta.rows_written || 0; c.ms += r.meta.duration || 0; return r; }, wrap = s => ({ s, bind: (...a) => wrap(s.bind(...a)), all: async () => { c.q++; return add(await s.all()); }, run: async () => { c.q++; return add(await s.run()); }, first: async k => { c.q++; const x = add(await s.all()).results[0]; return x == null ? null : k ? x[k] : x; } }); return { prepare: s => wrap(d.prepare(s)), batch: async l => { c.q++; const r = await d.batch(l.map(x => x.s)); r.forEach(add); return r; } }; };
export default { async fetch(q, env, ctx) { const c = { r: 0, w: 0, q: 0, ms: 0, each: [] }, r = await w.fetch(q, { ...env, DB: db(env.DB, c) }, ctx), h = new Headers(r.headers); h.set('x-count', JSON.stringify(c)); return new Response(r.body, { status: r.status, headers: h }); } };`));
  run(path.join(root, 'worker/schema.sql')); run(path.join(root, 'worker/migrations/0001_ops.sql')); const url = `http://localhost:${await freePort()}`; await start(url); let last = null; const raw = new DatabaseSync(sqlite(A), { readOnly: true }); O = office({ origin: url, raw, fetcher: async q => { const r = await fetch(q); last = { ...JSON.parse(r.headers.get('x-count') || '{}'), bytes: 0 }; return r; } });
  await O.first(); await O.add('ct', 'gd', 'gm-0', 'gm-3'); const pid = await video(O, 'Đo thật'); raw.close(); await stop(); { const w = new DatabaseSync(sqlite(A)); fill(w, N); w.exec('PRAGMA wal_checkpoint(TRUNCATE)'); w.close(); } await start(url); O.db.raw = new DatabaseSync(sqlite(A), { readOnly: true });
  const full = async who => { let c = {}, j; const s = { requests: 0, r: 0, w: 0, ms: 0 }; do { j = await O.sync(who, c); if (!j.ok) throw new Error(j.error); s.requests++; s.r += last.r; s.w += last.w; s.ms += last.ms; if (process.env.EACH) console.log(who, last.each.join(' ')); c = { g: j.g, ep: j.ep, pc: j.pc, tc: j.tc, lc: j.lc, cc: j.cc, ...(j.more ? { more: 1 } : {}) }; } while (j.more); return [c, s]; }, keep = (k, s) => { out[k] = { requests: s.requests || 1, 'rows read': s.r, 'rows written': s.w, queries: s.q ?? '', 'D1 ms': Math.round(s.ms) }; };
  const cur = {}; for (const [who, n] of [['ct', 'first load, chairman'], ['gd', 'first load, director'], ['gm-0', 'first load, head of a department'], ['gm-3', 'first load, employee']]) { const [c, s] = await full(who); cur[who] = c; keep(n, s); }
  await O.sync('gm-3', cur['gm-3']); keep('nothing new', last); const t = O.cur(pid); await O.do('gm-0', { op: 'start', t: t.id, ver: t.ver }); keep('command: start', last); await O.sync('gm-3', cur['gm-3']); keep('one change, employee', last); await O.sync('ct', cur.ct); keep('one change, chairman', last);
  await O.do('gm-0', { op: 'comment', t: t.id, text: 'Đo' }); keep('command: comment', last); const done = await O.hand(await video(O, 'Đo duyệt')), ok = await O.judge('gd', done, 'approve'); if (!ok.ok) throw new Error(ok.error); keep('command: approve', last); await O.call('task?id=' + t.id, { cookie: O.as('gm-0') }); keep('detail of a task', last); O.db.raw.close();
} finally { await stop(); clean(); }
console.log(`${N} tasks`); console.table(out); if (process.env.OUT) fs.writeFileSync(process.env.OUT, JSON.stringify(out, null, 1)); process.exit(0);
