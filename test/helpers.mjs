/* The browser files attach themselves to `window`; every test gets its own private copy. */
import fs from 'node:fs';
import path from 'node:path';
export const root = path.resolve(import.meta.dirname, '..');
/* the pages and their scripts */
export const read = f => fs.readFileSync(path.join(root, 'public', f), 'utf8');
export const load = (...files) => { const w = { performance }; for (const f of files) new Function('window', 'globalThis', read(f))(w, w); return w; };
export const loadCore = (...more) => { const w = load('work-core.js', 'work-selectors.js', ...more); w.W3S.init(); return w; };
/* 10:00 in Vietnam on Wednesday 23 December 2026 */
export const T10 = Date.UTC(2026, 11, 23, 3, 0, 0);
export const at = (h, m = 0, day = 0) => T10 + ((h - 10) * 60 + m) * 6e4 + day * 864e5;
let n = 0;
export const task = o => { n++; return { id: 't' + n, code: 'CV-' + String(n).padStart(4, '0'), pid: 'p1', stage: 0, k: 'edit', title: 'Dựng video · Chuyến tàu đêm', team: 'gm', assignee: 'gm-1', reviewer: 'gm-0', creator: 'gm-0', status: 'doing', progress: 0, rev: 0, created: at(8), due: at(18), submitted: null, done: null, out: null, comments: [], hist: [], checklist: [], ...o }; };
export const state = (tasks, projects) => ({ v: 1, clock: T10, seq: { p: 1, t: 1, f: 0 }, projects: projects || [{ id: 'p1', code: 'DA-001', topic: 'Chuyến tàu đêm', tpl: 'video', team: 'gm', owner: 'gd', lead: 'gm-0', status: 'run', stage: 2, created: at(8), due: at(18, 0, 5), cur: null }], tasks, feed: [], auto: { on: false, speed: 1, mine: false }, me: 'gm-0' });
const must = (r, k = '') => { if (!r.ok) throw new Error(`${k} ${r.error} ${JSON.stringify(r.info || '')}`); return r; };
/* a tiny in-memory store: what the trial area and the Worker both do around run() */
export function desk(G, start = T10) {
  const R = G.W3SRules, W = G.W3S;
  const db = { now: start, p: new Map(), t: new Map(), s: new Map(), c: [], log: [], n: 0 };
  db.ctx = b => { const t = b.t ? db.t.get(b.t) : null, p = db.p.get(t ? t.pid : b.p); return { now: db.now, p, t, sub: db.s.get(b.sub), stageTask: (pid, st) => [...db.t.values()].find(x => x.pid === pid && x.stage === st), person: id => W.PERSON[id], team: id => W.TEAM[id], members: id => W.members(id), load: () => 0, newId: k => k + ++db.n }; };
  db.run = b => { const c = db.ctx(b), r = R.run(b, c); if (r.error) return r; if (r.p) db.p.set(r.p.id, r.p); if (r.t) db.t.set(r.t.id, r.t); if (r.add) db.t.set(r.add.id, r.add); if (r.sub) db.s.set(r.sub.id, r.sub); if (r.decide) { const s = { ...db.s.get(r.decide.sub) }; Object.assign(s, { decision: r.decide.decision, who: r.decide.who, reason: r.decide.reason, decidedAt: r.decide.at }); db.s.set(s.id, s); } if (r.comment) db.c.push(r.comment); db.log.push({ at: db.now, who: b.who, ...r.log, to: R.notify(r, c) }); return r; };
  db.cur = pid => db.t.get(db.p.get(pid).cur);
  db.do = (op, who, t, o = {}) => db.run({ op, who, t: t.id, ver: db.t.get(t.id).ver, ...o });
  db.ticks = t => { db.t.get(t.id).checklist.forEach((x, i) => { if (!db.t.get(t.id).checklist[i].ok) { const r = db.do('check', db.t.get(t.id).assignee, t, { i, ok: true }); must(r); } }); };
  /* take the current step to "submitted" */
  db.hand = (pid, o = {}) => { const t = db.cur(pid); if (['new', 'rework'].includes(t.status)) must(db.do('start', t.assignee, t)); db.ticks(t); const need = t.need, d = need === 'link' ? { url: 'https://drive.example.com/v' + (t.rev + 1) } : need === 'plan' ? { items: R.draftPlan(db.p.get(pid), db.ctx({ p: pid })) } : { text: 'Nội dung bản nộp' }; const r = db.do('submit', t.assignee, t, { ...d, ...(t.rev ? { note: 'Đã sửa theo góp ý' } : {}), ...o }); return { r, t: db.t.get(t.id), sub: r.ok ? r.sub : null }; };
  db.ok = (pid, o) => { const h = db.hand(pid, o); must(h.r, h.t.k); if (h.t.k !== 'accept') { const a = db.do('approve', h.t.reviewer, h.t, { sub: h.sub.id }); must(a); } return h; };
  return db;
}
