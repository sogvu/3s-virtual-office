/* 3S Work sync: one company copy of the data, shared through /api/work (Cloudflare Worker + D1).
   - Every tab polls the state. Actions (start, submit, approve, …) go to the server, which checks
     permissions and queues them.
   - One tab at a time is the "leader" (45 s lease, renewed on every poll). It runs the company clock,
     folds queued actions into the state in order and uploads a snapshot (gzip). If it closes, another tab takes over.
   - Other tabs replay queued actions on their copy so clicks show at once.
   Every action has one of these results, and the page shows it: being sent, queued on the server, saved (the leader folded it in and the server
   stored that copy), refused with the reason, or not sent. A queued action is not called saved.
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
  mode: 'local',        // 'local' | 'shared' | 'need-key' | 'offline' (a company code is stored but the server does not answer)
  reason: '',           // why local: 'no_api' | 'no_work_key'
  rev: -1, applied: 0, lead: false, canLead: false, busy: false, lastOk: 0, lastPush: 0, skew: 0,
  replayed: new Set(),  // queued action ids already applied to our copy
  out: [],              // what this tab sent: { op, at, id, st: 'sending' | 'queued' | 'saved' | 'refused' | 'failed', err }
  stale: false,         // the server runs a newer release than this page
  srv: new Map(),       // nonce -> project id, as seen in the last server copy
  get key() { try { return localStorage.getItem(KEYK) || ''; } catch (e) { return ''; } },
  set key(v) { try { v ? localStorage.setItem(KEYK, v) : localStorage.removeItem(KEYK); } catch (e) {} },
  get me() { try { return localStorage.getItem(MEK) || 'ct'; } catch (e) { return 'ct'; } },
  set me(v) { try { localStorage.setItem(MEK, v); } catch (e) {} },
  now() { return Date.now() + this.skew; },
  async init() {
    if (location.protocol === 'file:' || /\.github\.io$/.test(location.hostname)) { this.reason = 'no_api'; return this.mode = 'local'; }
    let ping = null, cut = false;
    try { const r = await fetch('/api/work/ping', { cache: 'no-store' }); ping = r.ok ? await r.json() : null; cut = r.status >= 500; } catch (e) { cut = true; }
    if (cut && this.key) { this.reason = 'offline'; return this.mode = 'offline'; }
    if (!ping || !ping.ok) { this.reason = 'no_api'; return this.mode = 'local'; }
    if (!ping.ready) { this.reason = 'no_work_key'; return this.mode = 'local'; }
    if (!this.key) return this.mode = 'need-key';
    const r = await this.pull(true);
    return r === 'bad_key' ? (this.mode = 'need-key') : r === 'error' ? (this.mode = 'offline') : this.mode;
  },
  /* fetch the shared state (and, for the leader, upload it); returns 'changed' | 'same' | 'bad_key' | 'error' */
  async pull(full) {
    if (this.pulling) return this.pulling;
    this.pulling = this._pull(full).finally(() => { this.pulling = null; });
    return this.pulling;
  },
  async _pull(full) {
    try {
      const want = (this.canLead && !this.stale && !document.hidden) || this.lead ? '&lead=1' : '';
      const r = await fetch(`/api/work/state?cid=${cid}${want}${full || this.rev < 0 ? '' : '&rev=' + this.rev}`, { headers: { 'x-work-key': this.key }, cache: 'no-store' });
      const j = await r.json();
      if (j.error === 'bad_key') { this.mode = 'need-key'; this.lead = false; return 'bad_key'; }
      if (!j.ok) return 'error';
      this.mode = 'shared'; this.lastOk = Date.now(); this.skew = j.now - Date.now(); if (j.b && j.b !== W.BUILD) { this.stale = true; this.lead = false; }
      const wasLead = this.lead; this.lead = !!j.lead;
      let changed = false;
      if (!j.same) {
        if (j.state) this.adopt(j.state);
        else if (this.lead) this.seed();
        changed = true; this.rev = j.rev; this.applied = j.applied; this.settle();
      }
      if (!W.S) return 'error';
      const pend = j.pending || [], todo = pend.filter(a => a.id > this.applied && !this.replayed.has(a.id));
      if (todo.length) {
        const me = W.S.me; W.S.me = null;
        for (const a of todo) { const no = W.applyAction(a.b); this.replayed.add(a.id); if (this.lead) this.ack(a.id, no); }
        W.S.me = me; changed = true;
      }
      if (this.lead) {
        if (!wasLead) this.catchUp();
        const top = pend.reduce((m, a) => Math.max(m, a.id), this.applied);
        if (top > this.applied || !wasLead || j.rev === 0 || Date.now() - this.lastPush > PUSH_EVERY) await this.push(top);
      }
      this.cache();
      return changed ? 'changed' : 'same';
    } catch (e) { this.why = String(e); return 'error'; } /* `why` is only for whoever looks for the cause */
  },
  /* leader: write down which actions did not go through and why; everything else up to `applied` did */
  ack(id, no) { const S = W.S, a = S.ack || (S.ack = {}); if (no) a[id] = no; for (const k in a) if (+k < id - 400) delete a[k]; },
  /* the server's copy now contains every action up to `applied`: give each of ours its result */
  settle() { for (const o of this.out) if (o.st === 'queued' && o.id <= this.applied) { const a = W.S && W.S.ack; o.err = a && a[o.id]; o.st = o.err ? 'refused' : a ? 'saved' : 'sent'; o.end = Date.now(); if (o.err && this.onRefused) this.onRefused(o); } this.out = this.out.filter(o => !o.end || Date.now() - o.end < 60000); },
  /* one short text, or '' when there is nothing to tell */
  saved() {
    if (this.stale) return ['warn', 'Cần tải lại']; const n = st => this.out.filter(o => o.st === st).length, last = this.out[this.out.length - 1]; if (n('sending')) return ['wait', 'Đang gửi…']; if (n('failed')) return ['warn', 'Chưa gửi được']; if (n('refused')) return ['warn', 'Dữ liệu đã thay đổi'];
    if (n('queued')) return ['wait', 'Đã xếp hàng']; return last && last.st === 'saved' ? ['ok', 'Đã lưu'] : last ? ['ok', 'Đã gửi'] : null;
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
    if (!S.ack) S.ack = {}; W.prune(); const me = S.me; delete S.me;
    const txt = JSON.stringify(W.index()) + '\n' + JSON.stringify(S); S.me = me;
    const gz = await gzip(txt), h = { 'content-type': 'text/plain; charset=utf-8', 'x-work-key': this.key };
    if (gz) h['x-gz'] = '1';
    try {
      const r = await fetch(`/api/work/snapshot?cid=${cid}&base=${Math.max(0, this.rev)}&applied=${applied}`, { method: 'POST', headers: h, body: gz || txt });
      const j = await r.json();
      if (j.ok) { this.rev = j.rev; this.applied = applied; this.lastPush = Date.now(); this.settle(); this.srv = new Map(S.projects.filter(p => p.nonce).map(p => [p.nonce, p.id])); }
      else if (j.error === 'conflict') { this.lead = false; this.rev = -1; }
    } catch (e) {}
  },
  /* only the edited names stay on this computer (the trial area shows them too). The company copy itself is never written over the local one */
  cache() { try { const S = W.S; if (S) { const n = JSON.stringify(S.names || {}); if (n !== this.nm) localStorage.setItem('3s-work-names', this.nm = n); localStorage.setItem('3s-work-hb', Date.now()); } } catch (e) {} },
  /* queue one action; mark=true when the page already applied it to its copy */
  async act(op, body, mark) {
    if (this.stale) return { ok: false, error: 'reload' };
    const n = [...crypto.getRandomValues(new Uint8Array(10))].map(x => x.toString(16).padStart(2, '0')).join(''), o = { op, at: Date.now(), st: 'sending' }; this.busy = true; this.out = [...this.out.filter(x => x.st !== 'failed'), o].slice(-40);
    try {
      let j = null; /* the same number each time, so a lost answer never queues it twice */
      for (let i = 0; i < 3 && !j; i++) { if (i) await new Promise(r => setTimeout(r, 1200 * i)); try { const r = await fetch('/api/work/act', { method: 'POST', headers: { 'content-type': 'application/json', 'x-work-key': this.key }, body: JSON.stringify(Object.assign({ op, who: this.me, n }, body)) }); if (r.status < 500) j = await r.json(); } catch (e) {} }
      if (!j) { o.st = 'failed'; o.end = Date.now(); this.rev = -1; /* what this page already showed did not happen: take the whole copy again */ return { ok: false, error: 'offline' }; }
      if (j.error === 'bad_key') this.mode = 'need-key';
      if (j.ok) { this.lastOk = Date.now(); o.st = 'queued'; o.id = j.id; if (mark) this.replayed.add(j.id); } else { o.st = 'refused'; o.err = j.error; o.end = Date.now(); this.rev = -1; }
      return j;
    } finally { this.busy = false; }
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
