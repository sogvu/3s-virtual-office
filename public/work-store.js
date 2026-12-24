/* 3S Work stores for real work. The page can stand in one of three places, chosen by the person and remembered in this browser:
     sim    the company simulation (sample data on this computer, or the shared simulation) – unchanged, lives in work-core.js / work-sync.js
     trial  "Thử quy trình": real steps with made-up projects, kept only in this browser
     ops    "Vận hành thật": the server is the authority (see work-ops.js)
   trial and ops share one shape: the page asks do(command), the rules in work-rules.js decide, the store saves, and the page is redrawn
   from what was saved. Nothing here runs by itself: no clock speed, no automatic work, no invented feedback or figures. */
(function (G) {
'use strict';
const W = G.W3S, R = G.W3SRules, SPACE = '3s-work-space', TKEY = '3s-work-trial', TME = '3s-trial-me', HOUR = 36e5;
const get = k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, put = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); return true; } catch (e) { return false; } };
const pad = (n, l) => String(n).padStart(l, '0'), rid = () => { const b = new Uint8Array(12); crypto.getRandomValues(b); return [...b].map(x => x.toString(16).padStart(2, '0')).join(''); };
/* in the browser the space chosen last; a link to another space never switches it by itself */
const space = () => { const s = get(SPACE); return s === 'trial' || s === 'ops' ? s : 'sim'; };
const names = () => { try { const c = JSON.parse(get('3s-work-names') || 'null'); if (c && Object.keys(c).length) return c; const s = JSON.parse(get(W.KEY) || 'null'); return (s && s.names) || undefined; } catch (e) { return undefined; } };
const LOGH = { nm: id => (W.PERSON[id] || {}).name || id || '—', esc: W.esc, date: ts => { const d = new Date(ts + 7 * HOUR); return `${pad(d.getUTCDate(), 2)}/${pad(d.getUTCMonth() + 1, 2)} ${pad(d.getUTCHours(), 2)}:${pad(d.getUTCMinutes(), 2)}`; } };
/* an invitation link, du-an.html#/moi/<one-time code>, is the one link that opens real operation by itself: that is what it was sent for.
   What follows # is never sent to a server, and it is taken out of the address at once so that it does not stay in the history. Only inside a chat app's own browser
   (Zalo, Messenger…) it stays: no passkey can be made there, and the person has to open the same page again in Chrome or Safari */
const INV = /^#\/moi\/([A-Za-z0-9-]{20,30})$/, inApp = /Zalo|FBAN|FBAV|FB_IAB|Instagram|Messenger|Line\/|TikTok|musical_ly|; wv\)/i.test(navigator.userAgent), found = INV.exec(location.hash);
if (found) { put(SPACE, 'ops'); if (!inApp) history.replaceState(null, '', location.pathname + location.search + '#/today'); }
/* the 3S Work icon on a Home Screen. On iPhone that app starts with an empty storage of its own, so its address says where to begin; the mark is taken out so that "Đổi chế độ" keeps working */
if (/[?&]app=ops\b/.test(location.search)) { put(SPACE, 'ops'); history.replaceState(null, '', location.pathname + location.hash); }
if (space() === 'ops' && document.getElementById('view')) { const m = document.querySelector('link[rel=manifest]'); if (m) m.href = 'work.webmanifest'; }
G.addEventListener('hashchange', e => { if (INV.test(location.hash)) { e.stopImmediatePropagation(); location.reload(); } });
/* a log entry in the shape the news page, the bell and the history tab already read */
const feedItem = (l, T, P) => { const t = T(l.t), p = P(l.p || (t && t.pid)); return { id: l.id, at: l.at, who: l.who, text: R.say(l, t ? t.name + (p && p.kind !== 'quick' ? ' · ' + p.topic : '') : l.tn || '', p ? p.topic : l.pn || '', LOGH), ref: l.t ? { t: l.t } : { p: l.p }, kind: R.KIND[l.op] || 'info', to: l.to || [], op: l.op }; };
/* the page state built from records: the same shape the simulation uses, so every list, board and report works on both */
function stateOf(o) {
  const T = id => o.tById.get(id), P = id => o.pById.get(id), logs = o.log.filter(l => l.op !== 'check').sort((a, b) => b.id - a.id).slice(0, 250);
  return { v: 1, real: true, space: o.space, clock: o.now, auto: { on: false, speed: 1, mine: false }, me: o.me, names: o.names, projects: [...o.pById.values()], tasks: [...o.tById.values()], feed: logs.map(l => feedItem(l, T, P)), seq: { p: 0, t: 0, f: 0 } };
}

/* ---------------- trial area: this browser only ---------------- */
const fresh = () => ({ v: 1, at: Date.now(), rev: 0, off: 0, n: { p: 0, t: 0, k: 0, l: 0 }, p: [], t: [], s: [], c: [], log: [], req: [] });
const okDb = d => !!d && d.v === 1 && [d.p, d.t, d.s, d.c, d.log].every(Array.isArray) && !!d.n;
const Trial = {
  space: 'trial', status: 'idle', db: null, broken: '', out: [],
  /* the role played is this tab's own: another tab playing another person must not change it halfway */
  get me() { if (!this._me) { const v = get(TME); this._me = W.PERSON[v] ? v : 'gd'; } return this._me; }, set me(v) { this._me = v; put(TME, v); },
  now() { return Date.now() + ((this.db && this.db.off) || 0); },
  read() { const s = get(TKEY); if (!s) return fresh(); let d = null; try { d = JSON.parse(s); } catch (e) {} if (okDb(d)) { this.broken = ''; return d; } this.broken = 'bad'; return null; },
  /* a damaged copy is never overwritten: the person can still export it, or start over knowingly */
  open() { this.db = this.read() || fresh(); return this.build(); },
  build() { const d = this.db; this.pById = new Map(d.p.map(x => [x.id, x])); this.tById = new Map(d.t.map(x => [x.id, x])); return W.use(stateOf({ space: 'trial', now: this.now(), me: this.me, names: names(), pById: this.pById, tById: this.tById, log: d.log })); },
  /* one change at a time across tabs: take the lock, read what is stored now, apply, store, then show it */
  lock(fn) { return navigator.locks && navigator.locks.request ? navigator.locks.request('3s-work-trial', fn) : Promise.resolve().then(fn); },
  ctx(d, b) {
    const t = b.t ? d.t.find(x => x.id === b.t) : null, p = d.p.find(x => x.id === (t ? t.pid : b.p)), cap = { p: 'p', t: 't', k: 'k' };
    return { now: Date.now() + d.off, p, t, sub: b.sub ? d.s.find(x => x.id === b.sub) : null, stageTask: (pid, st) => d.t.find(x => x.pid === pid && x.stage === st), person: id => W.PERSON[id], team: id => W.TEAM[id],
      members: id => W.members(id), load: id => d.t.reduce((a, x) => a + (x.assignee === id && x.status !== 'done' ? 1 : 0), 0), newId: k => cap[k] + ++d.n[k], inUse: (pid, id) => d.t.some(x => x.pid === pid && x.status !== 'done' && (x.assignee === id || x.reviewer === id)) };
  },
  async do(cmd) {
    const b = { ...cmd, who: cmd.who || this.me, req: cmd.req || rid() }; this.status = 'sending'; this.tell('status');
    const r = await this.lock(() => {
      const d = this.read(); if (!d) return { error: 'damaged' }; if (d.req.includes(b.req)) { this.db = d; return { ok: true, again: true }; }
      const c = this.ctx(d, b), r = R.run(b, c); this.db = d; if (r.error) return r;
      const swap = (l, x) => { const i = l.findIndex(y => y.id === x.id); i < 0 ? l.push(x) : l[i] = x; };
      if (r.p) { if (r.isNew) { r.p.no = d.n.p; r.p.code = 'DA-' + pad(d.n.p, 3); } swap(d.p, r.p); } if (r.t) swap(d.t, r.t); if (r.add) { r.add.no = d.n.t; r.add.code = 'CV-' + pad(d.n.t, 4); swap(d.t, r.add); }
      if (r.sub) d.s.push(r.sub); if (r.decide) { const s = d.s.find(x => x.id === r.decide.sub); Object.assign(s, { decision: r.decide.decision, who: r.decide.who, reason: r.decide.reason, decidedAt: r.decide.at }); }
      if (r.comment) { d.c.push(r.comment); const t = d.t.find(x => x.id === r.comment.t); t.nc = (t.nc || 0) + 1; }
      d.log.push({ id: ++d.n.l, at: c.now, who: b.who, ...r.log, to: R.notify(r, c).filter(x => x !== b.who) }); d.req = [...d.req, b.req].slice(-60); d.rev++;
      if (!put(TKEY, JSON.stringify(d))) { this.db = this.read() || this.db; return { error: 'storage' }; }
      return r;
    }).catch(() => ({ error: 'storage' }));
    this.build(); this.status = r.error ? 'failed' : 'saved'; this.lastErr = r.error || ''; this.tell('data'); return r;
  },
  /* everything about one task: submissions with their decisions, comments, and who changed what */
  detail(id) { const d = this.db; return { subs: d.s.filter(x => x.t === id), comments: d.c.filter(x => x.t === id), log: d.log.filter(x => x.t === id) }; },
  project(id) { const d = this.db, plan = d.t.find(t => t.pid === id && t.k === 'plan'); return { plans: plan ? d.s.filter(x => x.t === plan.id) : [], log: d.log.filter(x => x.p === id), members: null }; },
  /* moves only this area's own clock, so the 48-hour step can be tried without waiting two days */
  async skip(h) { await this.lock(() => { const d = this.read(); if (d) { d.off += h * HOUR; d.rev++; if (put(TKEY, JSON.stringify(d))) this.db = d; } }); this.build(); this.tell('data'); },
  async clear() { await this.lock(() => put(TKEY, null)); this.broken = ''; this.db = fresh(); this.build(); this.tell('data'); },
  text() { return get(TKEY) || JSON.stringify(this.db); },
  async load(txt) { let d = null; try { d = JSON.parse(txt); } catch (e) {} if (d && d.kind === '3s-work-trial') d = d.data; if (!okDb(d)) return { error: 'bad_file' }; const ok = await this.lock(() => put(TKEY, JSON.stringify(d))); if (!ok) return { error: 'storage' }; this.broken = ''; this.db = d; this.build(); this.tell('data'); return { ok: true }; },
  subs: [], on(fn) { this.subs.push(fn); }, tell(k) { this.subs.forEach(f => f(k)); },
  init() { G.addEventListener('storage', e => { if (e.key === TKEY) { const d = this.read(); if (d) { this.db = d; this.build(); this.tell('data'); } } else if (e.key === SPACE && space() !== 'trial') location.reload(); }); return Promise.resolve('trial'); }
};

const ERR = { ...R.ERR, storage: 'Trình duyệt không cho lưu (hết chỗ hoặc đang chặn). Thao tác vừa rồi CHƯA được lưu.', damaged: 'Dữ liệu thử trong trình duyệt bị hỏng nên không ghi đè. Hãy xuất bản sao rồi xóa vùng thử.', bad_file: 'Tệp này không phải bản sao của vùng Thử quy trình.' };
G.W3SStore = { invite: found ? found[1] : '', inApp, SPACE, space, rid, names, stateOf, feedItem, LOGH, pad, get, put, ERR, Trial, setSpace(s) { put(SPACE, s === 'sim' ? null : s); }, get cur() { const s = space(); return s === 'trial' ? Trial : s === 'ops' ? G.W3SOps || null : null; } };
})(window);
