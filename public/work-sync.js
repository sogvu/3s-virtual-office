/* 3S Work sync: one company copy of the data, shared through /api/work (Cloudflare Worker + D1).
   - Every tab polls the state. Actions (start, submit, approve, …) go to the server, which checks
     permissions and queues them.
   - One tab at a time is the "leader" (45 s lease, renewed on every poll). It runs the company clock,
     folds queued actions into the state in order and uploads a snapshot (gzip). If it closes, another tab takes over.
   - Other tabs replay queued actions on their copy so clicks show at once.
   Falls back to local mode (this browser's localStorage) when there is no API or no company code.
   The company code stays in this browser and is sent as the x-work-key header. */
(function (G) {
'use strict';
const W = G.W3S, KEYK = '3s-work-key', MEK = '3s-work-me', DAYCAP = 2 * W.DAY, PUSH_EVERY = 15000;
const cid = (() => { try { let v = sessionStorage.getItem('3s-cid'); if (!v) { v = Math.random().toString(36).slice(2) + Date.now().toString(36); sessionStorage.setItem('3s-cid', v); } return v; } catch (e) { return Math.random().toString(36).slice(2); } })();
const gzip = async txt => {
  if (typeof CompressionStream === 'undefined') return null;
  try { return await new Response(new Blob([txt]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer(); } catch (e) { return null; }
};
const Sync = {
  mode: 'local',        // 'local' | 'shared' | 'need-key'
  reason: '',           // why local: 'no_api' | 'no_work_key'
  rev: -1, applied: 0, lead: false, canLead: false, busy: false, lastOk: 0, lastPush: 0, skew: 0,
  replayed: new Set(),  // queued action ids already applied to our copy
  srv: new Map(),       // nonce -> project id, as seen in the last server copy
  get key() { try { return localStorage.getItem(KEYK) || ''; } catch (e) { return ''; } },
  set key(v) { try { v ? localStorage.setItem(KEYK, v) : localStorage.removeItem(KEYK); } catch (e) {} },
  get me() { try { return localStorage.getItem(MEK) || 'ct'; } catch (e) { return 'ct'; } },
  set me(v) { try { localStorage.setItem(MEK, v); } catch (e) {} },
  now() { return Date.now() + this.skew; },
  async init() {
    if (location.protocol === 'file:' || /\.github\.io$/.test(location.hostname)) { this.reason = 'no_api'; return this.mode = 'local'; }
    let ping = null;
    try { const r = await fetch('/api/work/ping', { cache: 'no-store' }); ping = r.ok ? await r.json() : null; } catch (e) {}
    if (!ping || !ping.ok) { this.reason = 'no_api'; return this.mode = 'local'; }
    if (!ping.ready) { this.reason = 'no_work_key'; return this.mode = 'local'; }
    if (!this.key) return this.mode = 'need-key';
    const r = await this.pull(true);
    return r === 'bad_key' ? (this.mode = 'need-key') : this.mode;
  },
  /* fetch the shared state (and, for the leader, upload it); returns 'changed' | 'same' | 'bad_key' | 'error' */
  async pull(full) {
    if (this.pulling) return this.pulling;
    this.pulling = this._pull(full).finally(() => { this.pulling = null; });
    return this.pulling;
  },
  async _pull(full) {
    try {
      const want = (this.canLead && !document.hidden) || this.lead ? '&lead=1' : '';
      const r = await fetch(`/api/work/state?cid=${cid}${want}${full || this.rev < 0 ? '' : '&rev=' + this.rev}`, { headers: { 'x-work-key': this.key }, cache: 'no-store' });
      const j = await r.json();
      if (j.error === 'bad_key') { this.mode = 'need-key'; this.lead = false; return 'bad_key'; }
      if (!j.ok) return 'error';
      this.mode = 'shared'; this.lastOk = Date.now(); this.skew = j.now - Date.now();
      const wasLead = this.lead; this.lead = !!j.lead;
      let changed = false;
      if (!j.same) {
        if (j.state) this.adopt(j.state);
        else if (this.lead) this.seed();
        changed = true; this.rev = j.rev; this.applied = j.applied;
      }
      if (!W.S) return 'error';
      const pend = j.pending || [], todo = pend.filter(a => a.id > this.applied && !this.replayed.has(a.id));
      if (todo.length) {
        const me = W.S.me; W.S.me = null;
        for (const a of todo) { W.applyAction(a.b); this.replayed.add(a.id); }
        W.S.me = me; changed = true;
      }
      if (this.lead) {
        if (!wasLead) this.catchUp();
        const top = pend.reduce((m, a) => Math.max(m, a.id), this.applied);
        if (top > this.applied || !wasLead || j.rev === 0 || Date.now() - this.lastPush > PUSH_EVERY) await this.push(top);
      }
      this.cache();
      return changed ? 'changed' : 'same';
    } catch (e) { return 'error'; }
  },
  adopt(state) {
    const S = W.use(state); S.me = this.me; this.replayed = new Set();
    this.srv = new Map(S.projects.filter(p => p.nonce).map(p => [p.nonce, p.id]));
  },
  seed() { const S = W.init(); S.auto.speed = 1; S.realAt = this.now(); S.me = this.me; this.replayed = new Set(); },
  /* new leader: run the clock forward for the time nobody was running it (at most two virtual days) */
  catchUp() {
    const S = W.S; if (!S) return;
    const dt = Math.max(0, this.now() - (S.realAt || this.now())), cap = S.auto.on ? DAYCAP / (S.auto.speed * 120) : dt;
    if (dt > 1000) this.tick(Math.min(dt, cap)); else S.realAt = this.now();
  },
  /* leader only: advance the clock by real time (the page's own loop calls this) */
  tick(dt) { const S = W.S, me = S.me; S.me = null; W.tick(dt); S.me = me; S.realAt = this.now(); },
  async push(applied) {
    const S = W.S; if (!S) return;
    W.prune(); const me = S.me; delete S.me;
    const txt = JSON.stringify(W.index()) + '\n' + JSON.stringify(S); S.me = me;
    const gz = await gzip(txt), h = { 'content-type': 'text/plain; charset=utf-8', 'x-work-key': this.key };
    if (gz) h['x-gz'] = '1';
    try {
      const r = await fetch(`/api/work/snapshot?cid=${cid}&base=${Math.max(0, this.rev)}&applied=${applied}`, { method: 'POST', headers: h, body: gz || txt });
      const j = await r.json();
      if (j.ok) { this.rev = j.rev; this.applied = applied; this.lastPush = Date.now(); this.srv = new Map(S.projects.filter(p => p.nonce).map(p => [p.nonce, p.id])); }
      else if (j.error === 'conflict') { this.lead = false; this.rev = -1; }
    } catch (e) {}
  },
  cache() { try { const S = W.S; if (S) { localStorage.setItem(W.KEY, JSON.stringify(S)); localStorage.setItem('3s-work-hb', Date.now()); } } catch (e) {} },
  /* queue one action; mark=true when the page already applied it to its copy */
  async act(op, body, mark) {
    this.busy = true;
    try {
      const r = await fetch('/api/work/act', { method: 'POST', headers: { 'content-type': 'application/json', 'x-work-key': this.key }, body: JSON.stringify(Object.assign({ op, who: this.me }, body)) });
      const j = await r.json(); if (j.error === 'bad_key') this.mode = 'need-key';
      if (j.ok) { this.lastOk = Date.now(); if (mark) this.replayed.add(j.id); }
      return j;
    } catch (e) { return { ok: false, error: 'offline' }; } finally { this.busy = false; }
  },
  /* wait (up to ~16 s) until the company copy contains the project created with this nonce */
  async created(nonce) {
    for (let i = 0; i < 16; i++) {
      await this.pull();
      const id = this.srv.get(nonce); if (id && W.P(id)) return W.P(id);
      await new Promise(r => setTimeout(r, 1000));
    }
    return null;
  }
};
G.W3SSync = Sync;
})(window);
