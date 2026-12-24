/* 3S Work, real operation in the browser. The server (worker/ops.mjs) is the authority: this file sends one command at a time,
   waits for the answer, and then shows what the server has. Nothing is shown as saved before the server said so.
     do(cmd)   every command gets its own number before it is sent and is kept in this browser until it is answered. If the network fails,
               the same number is sent again, so it can never be carried out twice.
     pull()    asks for what changed since last time; only records this person may see ever arrive here.
   Company data stays in memory only. On this computer's disk: words still being typed and commands not answered yet, both removed on sign-out. */
(function (G) {
'use strict';
const W = G.W3S, R = G.W3SRules, ST = G.W3SStore, API = '/api/ops/', MIN = 6e4, OLD = 12 * 36e5, OFFICE = !document.getElementById('view');
const sleep = ms => new Promise(r => setTimeout(r, ms)), hm = ts => { const d = new Date(ts + 7 * 36e5); return ST.pad(d.getUTCHours(), 2) + ':' + ST.pad(d.getUTCMinutes(), 2); };
const LOST = new Set(['net', 'server']), MOVED = new Set(['conflict', 'stale_sub', 'bad_state', 'dup_step', 'not_found', 'archived', 'paused']);
const NAME = { start: 'Nhận việc', check: 'Đánh dấu bước', submit: 'Nộp bản', approve: 'Duyệt bản', rework: 'Yêu cầu sửa', comment: 'Trao đổi', assign: 'Đổi người làm', reviewer: 'Đổi người duyệt', due: 'Đổi hạn', create: 'Giao dự án', quick: 'Giao việc nhanh', pause: 'Tạm dừng hoặc chạy lại dự án', archive: 'Lưu trữ dự án', member: 'Đổi người theo dõi', measure: 'Ghi số liệu', kpis: 'Sửa chỉ số', edit: 'Sửa thông tin dự án', post: 'Xếp lịch đăng' };
Object.assign(ST.ERR, {
  queued: 'Mất kết nối. Thao tác đã xếp hàng trên máy này và sẽ tự gửi khi có mạng.', queued_same: 'Mục này đang có một thao tác chờ gửi. Đợi gửi xong rồi làm tiếp.', net: 'Không kết nối được máy chủ. Chưa lưu được, nội dung bạn gõ vẫn còn.', server: 'Máy chủ đang bận. Hãy thử lại sau ít phút.',
  login: 'Phiên đăng nhập đã hết. Hãy đăng nhập lại, phần đang làm dở được giữ.', reload: 'Trang này là bản cũ. Hãy tải lại trang rồi làm tiếp, phần đang gõ được giữ.', other_user: 'Trình duyệt này vừa đăng nhập bằng tài khoản khác.', bad_origin: 'Yêu cầu không đến từ trang 3S Work.', bad_channel: 'Bạn không ở trong kênh này.', bad_req: 'Thao tác không hợp lệ. Hãy tải lại trang.', too_large: 'Nội dung quá dài.',
  bad_login: 'Chưa xác nhận được khóa truy cập. Hãy thử lại.', bad_code: 'Mã không đúng, đã dùng hoặc đã hết hạn.', zalo_fail: 'Zalo chưa nhận tin nên chưa bật. Người đó cần còn giữ khung chat với bot. Hãy thử lại sau ít phút.', bad_key: 'Chưa tạo được khóa truy cập. Hãy mở lại mã và thử lần nữa.', locked: 'Tài khoản này đang bị khóa. Hãy liên hệ quản trị.', no_sso: 'Cloudflare Access chưa xác nhận bạn trên trang này.', sso_unknown: 'Địa chỉ của bạn chưa được gắn với nhân sự nào. Hãy liên hệ quản trị.',
  has_admin: 'Đã có quản trị. Hãy xin mã kích hoạt từ người đó.', no_setup_key: 'Máy chủ chưa đặt OPS_SETUP_KEY (ít nhất 16 ký tự).', last_admin: 'Đây là quản trị cuối cùng đang hoạt động. Hãy thêm quản trị khác trước.', self: 'Không tự làm việc này với tài khoản của chính mình.', no_account: 'Người này chưa có tài khoản.', bad_hours: 'Số giờ mỗi tuần phải từ 1 đến 80, hoặc để trống nếu chưa biết.', bad_address: 'Địa chỉ không hợp lệ.', address_used: 'Địa chỉ này đã gắn với người khác.', no_schema: 'Máy chủ chưa cài phần Vận hành thật.', absent: 'Trang này không có máy chủ.'
});

async function call(path, body, ms = 15000) {
  const c = new AbortController(), k = setTimeout(() => c.abort(), ms);
  try {
    const r = await fetch(API + path, { method: body ? 'POST' : 'GET', cache: 'no-store', credentials: 'same-origin', signal: c.signal, headers: body ? { 'content-type': 'application/json', 'x-3s': '1' } : {}, body: body ? JSON.stringify(body) : undefined });
    if (r.status === 404 || r.status === 501) return { ok: false, error: 'absent' }; const j = await r.json(); return j && typeof j === 'object' ? j : { ok: false, error: 'net' };
  } catch (e) { return { ok: false, error: 'net' }; } finally { clearTimeout(k); }
}
const BC = 'BroadcastChannel' in G ? new BroadcastChannel('3s-ops') : null;
const keysOf = pre => { const o = []; try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k.startsWith(pre)) o.push(k); } } catch (e) {} return o; };

const Ops = {
  space: 'ops', mode: 'start', me: 'ct', admin: false, net: true, stale: false, status: 'idle', lastErr: '', errAt: 0, savedAt: 0, syncAt: 0, every: 30, skew: 0, fails: 0, lastPull: 0, touched: Date.now(), off: new Set(), was: '',
  older: 0, old: false, caps: {}, c: {}, pById: new Map(), tById: new Map(), logs: new Map(), ppl: {}, chat: [], det: new Map(), prj: new Map(), fly: new Map(), nDet: 0,
  call, NAME, hm,
  now() { return Date.now() + this.skew; },
  live() { return this.mode === 'on'; },
  subs: [], on(fn) { this.subs.push(fn); }, tell(k, x) { this.subs.forEach(f => f(k, x)); },
  open() { return this.build(); },
  build() { const n = {}; for (const id in this.ppl) { const b = W.BASE[id], v = this.ppl[id]; if (b && (b[0] !== v[0] || b[1] !== v[1])) n[id] = v; } return W.use(ST.stateOf({ space: 'ops', now: this.now(), me: this.me, names: n, pById: this.pById, tById: this.tById, log: [...this.logs.values()] })); },
  src() { return { k: 'that', t: 'Vận hành thật · Máy chủ', c: this.net && !this.stale ? 'live' : 'warn' }; },
  canPeople() { return this.live() && (this.admin || W.canPeople(this.me)); },

  /* ---------- what changed since last time ---------- */
  apply(j) {
    if (j.reset) { this.pById.clear(); this.tById.clear(); this.logs.clear(); this.det.clear(); this.prj.clear(); this.chat = []; }
    for (const x of j.p) { x.d.no = x.no; x.d.code = 'DA-' + ST.pad(x.no, 3); this.pById.set(x.d.id, x.d); } for (const x of j.t) { x.d.no = x.no; x.d.nc = x.nc; x.d.code = 'CV-' + ST.pad(x.no, 4); this.tById.set(x.d.id, x.d); }
    for (const l of [...j.log, ...(j.mine || [])]) this.logs.set(l.id, l); if (this.logs.size > 800) this.logs = new Map([...this.logs].sort((a, b) => b[0] - a[0]).slice(0, 500));
    if (j.older != null) this.older = j.older;
    for (const [id, n, t, on, cap] of j.people) if (W.PERSON[id]) { this.ppl[id] = [n, t]; this.caps[id] = cap; on ? this.off.delete(id) : this.off.add(id); }
    if (j.chat && j.chat.length) { const have = new Set(this.chat.map(m => m.id)); this.chat = [...this.chat, ...j.chat.filter(m => !have.has(m.id))].sort((a, b) => a.id - b.id).slice(-2500); }
    this.c = { g: j.g, ep: j.ep, pc: j.pc, tc: j.tc, lc: j.lc, cc: j.cc };
  },
  pull() { if (this.pulling) { this.again = true; return this.pulling; } return this.pulling = this.pull1().finally(() => { this.pulling = null; if (this.again) { this.again = false; this.pull(); } }); },
  async pull1() {
    let more = false, changed = false, n = 0; this.lastPull = Date.now();
    do {
      if (this.restart) { this.restart = false; this.c = {}; more = false; } /* everything once more, from the first page; decided here so that an answer already on its way cannot undo it */
      const t0 = Date.now(), q = new URLSearchParams({ ...this.c, ...(more ? { more: '1' } : {}), ...(this.old ? { old: '1' } : {}) }), j = await call('sync?' + q, null, 25000);
      if (!j.ok) {
        if (j.error === 'login') { this.gate('login'); return 'login'; } if (j.error === 'no_schema' || j.error === 'absent') { this.gate('off', j.error); return 'off'; }
        this.net = false; this.fails++; if (this.mode === 'start') this.gate('offline'); this.tell('status'); return 'net';
      }
      const back = !this.net; this.net = true; this.fails = 0; this.syncAt = Date.now(); this.skew = Math.abs(j.now - (t0 + Date.now()) / 2) > 1500 ? j.now - (t0 + Date.now()) / 2 : 0; if (j.every) this.every = j.every;
      if (this.was && j.me.id !== this.was) { location.reload(); return 'login'; } /* another person signed in in this browser: nothing of the previous one may stay on screen */
      if (j.v !== R.VERSION) this.stale = true; if (this.me !== j.me.id || this.admin !== j.me.admin) changed = true; this.me = this.was = j.me.id; this.admin = j.me.admin;
      if (this.mode !== 'on') { this.mode = 'on'; changed = true; this.tidy(); } if (back) this.tell('status');
      if (j.same) { more = false; this.c.ep = j.ep; continue; }
      this.apply(j); changed = changed || j.reset || j.p.length + j.t.length + j.log.length + j.people.length > 0; more = j.more;
    } while (more && ++n < 200);
    if (changed) { this.build(); this.tell('data'); } else this.tell('status'); return changed ? 'changed' : 'same';
  },
  gate(m, why) { this.mode = m; this.why = why || ''; this.tell('gate', m); },
  /* called twice a second by the page; decides itself when it is time to ask. The free plan answers 100,000 requests a day for the whole company,
     so: often while somebody is working here, seldom when nobody touches the page, and at once after coming back */
  poll() {
    const now = Date.now(), t = now - this.lastPull; if (this.mode === 'offline' && t > Math.min(MIN, 4000 * 2 ** Math.min(4, this.fails))) { this.lastPull = now; this.init().then(m => { if (m === 'on') this.tell('gate', 'on'); }); return; } if (this.mode !== 'on') return;
    const e = this.every * 1000, idle = now - this.touched > 2 * MIN, gap = !this.net ? Math.min(MIN, 3000 * 2 ** Math.min(5, this.fails)) : document.hidden ? 10 * MIN : OFFICE ? Math.max(e, MIN) : idle ? 4 * e : /^#\/chat/.test(location.hash) ? Math.min(e, 10000) : e;
    if (t > gap && !this.pulling) this.pull(); this.flush();
  },

  /* ---------- one command ---------- */
  boxKey() { return '3s-ops-box-' + this.me; },
  box() { try { const l = JSON.parse(ST.get(this.boxKey()) || '[]'); return Array.isArray(l) ? l : []; } catch (e) { return []; } },
  keep(it) { const l = this.box(), i = l.findIndex(x => x.req === it.req); i < 0 ? l.push(it) : l[i] = it; return ST.put(this.boxKey(), JSON.stringify(l)); },
  drop(req) { const l = this.box().filter(x => x.req !== req); ST.put(this.boxKey(), l.length ? JSON.stringify(l) : null); },
  lock(fn) { return navigator.locks && navigator.locks.request ? navigator.locks.request('3s-ops-box', fn) : fn(); },
  label(b) { const t = b.t && this.tById.get(b.t), p = this.pById.get(t ? t.pid : b.p); return NAME[b.op] + (t || p || b.topic ? ' · ' + [t && t.name, p ? p.topic : b.topic].filter((x, i, l) => x && l.indexOf(x) === i).join(' · ') : ''); },
  do(cmd) {
    if (this.mode !== 'on') return Promise.resolve({ error: 'login' }); if (this.stale) return Promise.resolve({ error: 'reload' });
    const { who, req, ...b } = cmd, rec = b.op === 'comment' ? '' : b.t ? 't:' + b.t : b.p ? 'p:' + b.p : '', id = b.op + '|' + (rec || (b.t || '') + (b.text || '') + (b.topic || ''));
    if (this.fly.has(id)) return this.fly.get(id); /* a second click while the first is on its way */
    if (rec && this.box().some(x => x.rec === rec && x.state === 'wait')) return Promise.resolve({ error: 'queued_same' });
    const it = { req: req || ST.rid(), b, rec, at: Date.now(), state: 'send', label: this.label(b) }, job = this.ship(it, true).finally(() => this.fly.delete(id)); this.fly.set(id, job); return job;
  },
  async ship(it, front) {
    const kept = this.keep(it); this.nSend = (this.nSend || 0) + 1; this.tell('status'); let j;
    try { await this.lock(async () => { for (let i = 0; i < (front ? 2 : 1); i++) { if (i) await sleep(1200); j = await call('do', { ...it.b, v: R.VERSION, req: it.req, as: this.me }); if (!LOST.has(j.error)) break; } }); } catch (e) { j = { ok: false, error: 'net' }; }
    this.nSend--;
    if (j.ok) { this.drop(it.req); this.net = true; this.savedAt = Date.now(); this.lastErr = ''; if (BC) BC.postMessage('pull'); await this.pull(); if (!front) this.tell('done', it); this.tell('status'); return j; }
    if (LOST.has(j.error) || j.error === 'login' || j.error === 'reload') {
      if (LOST.has(j.error)) { this.net = false; this.fails = Math.max(1, this.fails); } if (!kept) { this.fail('net'); return { error: 'net' }; } this.keep({ ...it, state: 'wait' }); if (front) this.nextTry = Date.now() + 3000;
      if (j.error === 'login') this.gate('login'); if (j.error === 'reload') this.stale = true; this.tell('status'); return { error: LOST.has(j.error) ? 'queued' : j.error, queued: true };
    }
    if (j.error === 'other_user') { location.reload(); return j; }
    if (front) this.drop(it.req); else this.keep({ ...it, state: 'bad', err: j.error }); this.fail(j.error); if (MOVED.has(j.error)) await this.pull(); return j;
  },
  fail(e) { this.lastErr = e; this.errAt = Date.now(); this.tell('status'); },
  /* send what is waiting, oldest first, one after another. Older than 12 hours: ask before sending */
  async flush(now) {
    if (this.flushing || this.mode !== 'on' || this.stale || this.nSend || (!now && Date.now() < (this.nextTry || 0))) return; const l = this.box().filter(x => x.state === 'wait' || (x.state === 'send' && Date.now() - x.at > 40000)); if (!l.length) return;
    this.flushing = true; try { for (const it of l) { if (Date.now() - it.at > OLD && !it.ok) { this.keep({ ...it, state: 'ask' }); this.tell('status'); continue; } const r = await this.ship({ ...it, state: 'send' }, false); if (r.queued) { this.nextTry = Date.now() + Math.min(MIN, 3000 * 2 ** Math.min(5, this.tries = (this.tries || 0) + 1)); return; } } this.tries = 0; } finally { this.flushing = false; }
  },
  again1(req) { const it = this.box().find(x => x.req === req); if (it) { this.keep({ ...it, state: 'wait', ok: 1, err: '' }); this.nextTry = 0; this.tell('status'); return this.flush(true); } },
  forget(req) { this.drop(req); this.tell('status'); },
  /* one line that is always true: is my last change on the server or not? */
  saved() {
    const l = this.box(), bad = l.filter(x => x.state === 'bad' || x.state === 'ask').length, w = l.filter(x => x.state === 'wait').length, late = Date.now() - this.errAt < 30000;
    if (this.stale) return ['bad', 'Cần tải lại trang', 'reload']; if (this.nSend) return ['wait', 'Đang gửi…']; if (bad) return ['bad', `Chưa lưu được ${bad} thao tác`, 'box']; if (w) return ['wait', `Đã xếp hàng ${w} thao tác`, 'box'];
    if (!this.net) return ['bad', `Mất kết nối, số liệu lúc ${hm(this.syncAt)}`]; if (late && MOVED.has(this.lastErr)) return ['bad', 'Dữ liệu đã thay đổi, đã tải bản mới']; if (late && this.lastErr && this.lastErr !== 'nothing') return ['bad', 'Chưa lưu được'];
    return this.savedAt ? ['ok', `Đã lưu lúc ${hm(this.savedAt)}`] : ['', this.syncAt ? `Đã cập nhật ${hm(this.syncAt)}` : ''];
  },
  strip(U) { if (this.mode !== 'on') return ''; const [c, t, a] = this.saved(), p = W.PERSON[this.me] || {}; return `<span>${U.I('users', 15)} <b>Vận hành thật</b><span class="spn"> · ${U.esc(p.name || '')}</span></span><span class="svs ${c}" role="status">${t}</span>${a === 'reload' ? '<button type="button" class="btn sm pri" data-reload>Tải lại</button>' : a ? '<button type="button" class="btn sm" data-box>Xem</button>' : ''}<button type="button" class="btn sm" data-account>Tài khoản</button><button type="button" class="btn sm" data-spaces>Đổi chế độ</button>`; },

  /* ---------- one task or project with its whole history, fetched when opened ---------- */
  want(m, id, key, path) { const x = m.get(id); if ((!x || x.key !== key) && this.live() && !(x && x.busy)) { const o = x || { key: '', v: 0, d: null }; o.busy = true; m.set(id, o); call(path + encodeURIComponent(id)).then(j => { o.busy = false; if (m.get(id) !== o) return; o.key = j.ok || !LOST.has(j.error) ? key : ''; if (j.ok) { o.d = j; o.v = ++this.nDet; this.tell('data'); } else if (LOST.has(j.error)) { this.net = false; this.fails++; setTimeout(() => this.tell('data'), 4000); } }); } return m.get(id) ? m.get(id).d : null; },
  detail(id) { const t = this.tById.get(id); return t ? this.want(this.det, id, t.ver + '.' + (t.nc || 0), 'task?id=') : null; },
  detVer(id) { const x = this.det.get(id); return x ? x.v : 0; },
  project(id) { const p = this.pById.get(id); return p ? this.want(this.prj, id, p.ver + '|' + W.tasksOf(id).map(t => t.ver + '.' + (t.nc || 0)).join(), 'project?id=') : null; },
  /* finished projects older than 120 days come only when somebody asks for them, once per visit */
  loadOld() {
    if (!this.old) { this.old = this.restart = true; this.oldJob = (async () => { do { await this.pull(); } while (this.restart && this.net); if (this.pulling) await this.pulling; if (!this.net) this.old = false; this.oldJob = null; this.tell('data'); })(); }
    return this.oldJob || Promise.resolve();
  },

  /* ---------- chat and names ---------- */
  async chatGet(since) { return { ok: true, msgs: this.chat.filter(m => m.id > (since || 0)) }; },
  async chatPost(ch, text) { const l = this.say; if (!l || l.ch !== ch || l.text !== text) this.say = { ch, text, req: ST.rid() }; const j = await call('chat', { ...this.say, as: this.me }); if (j.error === 'login') this.gate('login'); if (j.ok) { this.say = null; if (BC) BC.postMessage('pull'); await this.pull(); } return j; },
  async people(list) { const j = await call('people', { list, as: this.me }); if (j.ok) { this.savedAt = Date.now(); await this.pull(); } return j; },

  /* ---------- session ---------- */
  drafts: id => keysOf('3s-draft-ops-' + id + '-'),
  /* somebody else used this browser before: their half-typed words go; commands they could not send yet stay one day for them */
  tidy() { keysOf('3s-draft-ops-').forEach(k => { if (!k.startsWith('3s-draft-ops-' + this.me + '-')) ST.put(k, null); }); keysOf('3s-ops-box-').forEach(k => { if (k === this.boxKey()) return; let l = []; try { l = JSON.parse(ST.get(k)) || []; } catch (e) {} if (!l.some(x => Date.now() - x.at < 864e5)) ST.put(k, null); }); },
  async logout(all, h) { const j = await call('logout', { all: !!all, ...(h ? { h } : {}) }); if (!j.ok) return j; this.drafts(this.me).forEach(k => ST.put(k, null)); ST.put(this.boxKey(), null); this.mode = 'login'; if (BC) BC.postMessage('out'); return j; },
  async init() {
    if (location.protocol === 'file:' || /\.github\.io$/.test(location.hostname)) { this.gate('off', 'absent'); return 'off'; }
    const r = await this.pull(); if (this.mode === 'on') this.flush(true); return r === 'changed' || r === 'same' ? 'on' : this.mode;
  }
};
if (BC) BC.onmessage = e => { if (ST.space() !== 'ops') return; if (e.data === 'out') location.reload(); else if (e.data === 'pull' && Ops.mode === 'on') Ops.pull(); };
if (ST.space() === 'ops') {
  const wake = () => { if (Ops.mode === 'on' && Date.now() - Ops.lastPull > 5000) Ops.pull(); };
  ['pointerdown', 'keydown'].forEach(k => G.addEventListener(k, () => { const long = Date.now() - Ops.touched > 2 * MIN; Ops.touched = Date.now(); if (long) wake(); }, { capture: true, passive: true }));
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { Ops.touched = Date.now(); wake(); } }); G.addEventListener('online', () => { Ops.nextTry = 0; if (Ops.mode === 'on') Ops.pull().then(() => Ops.flush(true)); });
  /* the Back button may bring a finished page back from memory; ask again who is signed in */
  G.addEventListener('pageshow', e => { if (e.persisted) location.reload(); }); G.addEventListener('storage', e => { if (e.key === ST.SPACE && ST.space() !== 'ops') location.reload(); });
}
G.W3SOps = Ops;
})(window);
