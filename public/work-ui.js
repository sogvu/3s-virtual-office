/* 3S Work UI: router, views, drawer, modals. Data and workflow rules live in work-core.js. */
(function () {
'use strict';
const W = window.W3S, GEN = window.W3SGen, Q = window.W3SSel, esc = W.esc, $ = s => document.querySelector(s);
/* cover photos (img/cover, picked per project / team) */
const CV = (p, k) => GEN.cover ? GEN.cover(p, k) : '', cvi = (src, cls) => src ? `<img class="${cls || 'cvi'}" src="${src}" alt="" loading="lazy" decoding="async" onerror="this.remove()">` : '';
/* RW = the store for real work (trial area or server); null while the company simulation is on screen */
const RS = window.W3SStore, RW = RS ? RS.cur : null;
let S = RW ? RW.open() : W.load();
const Sync = RW ? null : window.W3SSync, shared = () => !!Sync && Sync.mode === 'shared';
if (Sync) { try { if (!localStorage.getItem('3s-work-me')) Sync.me = S.me || 'ct'; } catch (e) {} S.me = Sync.me; }
/* send an action to the shared server; the reply replaces local state with the company copy */
const ERR = { bad_url: 'Chưa thấy liên kết hợp lệ. Hãy dán địa chỉ bắt đầu bằng https://', forbidden: 'Vai trò này không được phép làm thao tác đó', bad_state: 'Việc đã đổi trạng thái — đã cập nhật lại', bad_task: 'Việc này đã xong hoặc không còn — đã cập nhật lại', offline: 'Mất kết nối, chưa gửi được thao tác vừa rồi. Hãy làm lại khi có mạng', need_checklist: 'Còn bước chưa xong. Làm đủ các bước rồi mới nộp', bad_order: 'Làm lần lượt từ trên xuống: xong bước trên mới tới bước dưới', need_reason: 'Cần ghi lý do cụ thể', reload: 'Trang này là bản cũ. Hãy tải lại trang rồi làm tiếp', bad_action: 'Thao tác không hợp lệ',
  other_team: 'Người mới phải cùng nhóm với người đang làm', bad_reviewer: 'Người duyệt phải là trưởng nhóm, Giám đốc hoặc Chủ tịch', self_review: 'Người làm và người duyệt phải khác nhau', bad_due: 'Hạn mới phải sau thời điểm hiện tại', bad_person: 'Không có người này trong danh sách', nothing: 'Không có gì thay đổi', server: 'Máy chủ đang bận. Hãy thử lại sau ít phút', bad_key: 'Mã công ty không đúng. Hãy nhập lại' };
/* redrawing would stop a video somebody is watching: while one is on, that part of the page is only redrawn when the work itself has moved on */
const core = t => S.real ? String(t.ver) : [t.status, t.rev, t.video || ''].join(), held = () => { const d = $('#drawer'), t = drawerT && W.T(drawerT); return !!t && !!d.querySelector('.vpf') && d.dataset.core === core(t); }, still = () => !!view.querySelector('.vpf');
const refresh = () => { S = W.S; if (route === 'people' && $('.pedi')) return badges(); if (!still()) render(); if (drawerT && W.T(drawerT) && !held()) openTask(drawerT, true); };
/* the page has already applied the action to its copy; queue it on the server (mark it so it is not replayed twice) */
async function remote(op, body) {
  const j = await Sync.act(op, body, true);
  if (!j.ok) { toast(ERR[j.error] || ('Không lưu được: ' + j.error), 'alarm'); if (j.error === 'bad_key') keyModal(); else { await Sync.pull(true); refresh(); } }
  else setTimeout(() => Sync.pull().then(refresh), Sync.lead ? 150 : 2500);
  return j;
}
const PERSON = W.PERSON, TEAM = W.TEAM, ST = W.STATUS;
const view = $('#view');
const STC = { new: '#94a3b8', doing: '#3b82f6', review: '#f59e0b', rework: '#ef4444', done: '#22c55e' };
const KIND_ICON = { assign: 'pin', start: 'play', submit: 'send', approve: 'check', rework: 'undo', forward: 'arrow', run: 'zap', done: 'flag', comment: 'msg', info: 'spark' };
const KIND_C = { assign: '#ea7a0c', start: '#2563eb', submit: '#7c3aed', approve: '#16a34a', rework: '#dc2626', forward: '#0284c7', run: '#d97706', done: '#16a34a', comment: '#64748b', info: '#64748b' };
const I = (n, s = 16) => `<svg class="i" width="${s}" height="${s}" aria-hidden="true"><use href="#i-${n}"/></svg>`;
const TPLI = { video: 'film', ads: 'trend', live: 'zap', software: 'code', course: 'bulb', hr: 'users' };
const empty = (ic, title, sub) => `<div class="empty">${I(ic, 32)}<b>${title}</b>${sub ? `<span>${sub}</span>` : ''}</div>`;

/* ---------- helpers ---------- */
const colorOf = id => { const p = PERSON[id]; if (!p) return '#64748b'; if (p.role === 'ct') return '#C9A227'; if (p.role === 'gd') return '#FE9E1D'; return TEAM[p.team].color; };
const ini = n => n.split(' ').map(w => w[0]).slice(-2).join('').toUpperCase();
const av = (id, s = 28) => { const p = PERSON[id]; return p ? `<span class="av" style="--s:${s}px;background:${colorOf(id)}" title="${esc(p.name + ' · ' + p.title)}">${esc(ini(p.name))}</span>` : ''; };
const nm = id => (PERSON[id] || {}).name || '—';
/* "Dựng video · Chuyến tàu đêm"; a quick job is its own project, so its name is said once */
const TT = t => { const a = W.stageName(t), b = W.P(t.pid).topic; return esc(a === b ? a : a + ' · ' + b); };
const stc = s => `<span class="st st-${s}">${ST[s]}</span>`;
const pad = n => String(n).padStart(2, '0');
/* every date on the page is company time (Vietnam), whatever the clock zone of the computer; read the parts with getUTC… */
const vn = ts => new Date(ts + Q.TZ);
const fdate = ts => { const d = vn(ts); return `${pad(d.getUTCDate())}/${pad(d.getUTCMonth() + 1)} ${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}`; };
const fday = ts => { const d = vn(ts); return `${pad(d.getUTCDate())}/${pad(d.getUTCMonth() + 1)}`; };
const rel = ts => { const m = (S.clock - ts) / 6e4; if (m < 1) return 'vừa xong'; if (m < 60) return Math.round(m) + ' phút trước'; const h = m / 60; if (h < 24) return Math.round(h) + ' giờ trước'; return Math.round(h / 24) + ' ngày trước'; };
const span = ms => { const m = Math.max(1, Math.round(ms / 6e4)); return m < 60 ? m + ' phút' : m < 1440 ? Math.round(m / 60) + ' giờ' : Math.round(m / 1440) + ' ngày'; };
const dueTxt = t => { if (t.status === 'done') return `<span class="mut">Xong ${fday(t.done)}</span>`; const d = t.due - S.clock; if (d < 0) return `<span class="late">Trễ ${span(-d)}</span>`; return d < W.DAY ? `<span class="warn">Còn ${span(d)}</span>` : `<span class="mut">Hạn ${fday(t.due)}</span>`; };
/* the full form used where there is room: "Trễ 35 phút", "Hôm nay 14:00", "Ngày mai 09:00", "26/12 09:00" */
const dueFull = t => { const d = Q.dayOf(t.due) - Q.dayOf(S.clock), hm = fdate(t.due).slice(6); return isLate(t) ? `<b class="late">${I('alarm', 14)} Trễ ${span(S.clock - t.due)}</b>` : d === 0 ? `<b class="warn">Hôm nay ${hm}</b>` : `<span>${d === 1 ? 'Ngày mai ' + hm : fdate(t.due)}</span>`; };
const isLate = t => Q.isLate(t, S.clock);
const ring = (pct, c, s = 58) => { const r = s / 2 - 5, C = 2 * Math.PI * r; return `<svg class="ring" width="${s}" height="${s}" viewBox="0 0 ${s} ${s}"><circle cx="${s / 2}" cy="${s / 2}" r="${r}" fill="none" stroke="var(--line2)" stroke-width="6"/><circle cx="${s / 2}" cy="${s / 2}" r="${r}" fill="none" stroke="${c}" stroke-width="6" stroke-linecap="round" stroke-dasharray="${C}" stroke-dashoffset="${C * (1 - pct / 100)}" transform="rotate(-90 ${s / 2} ${s / 2})"/><text x="50%" y="54%" text-anchor="middle" dominant-baseline="middle" font-size="13" font-weight="800" fill="currentColor">${pct}%</text></svg>`; };
const hlc = h => h >= 80 ? 'g' : h >= 60 ? 'y' : 'r';
const toast = (m, ic = 'spark') => { const d = document.createElement('div'); d.className = 'toast'; d.innerHTML = I(ic, 18) + '<span>' + m + '</span>'; const box = $('#toasts'); while (box.children.length > 2) box.firstChild.remove(); box.appendChild(d); setTimeout(() => d.remove(), 3800); };
const me = () => S.me, isBoss = () => me() === 'ct';
/* in the simulation the chairman may act for anyone; in real work everybody acts only as themselves */
const canDo = t => t.assignee === me() || (!S.real && isBoss());
const canReview = t => S.real ? FL.may.review(t) : t.status === 'review' && (t.reviewer === me() || isBoss());
/* what the simulation leaves for the person at the keyboard (projects they assigned themselves). The personal queue is Q.selectToday */
const needMe = () => S.tasks.filter(t => ((t.status === 'review' && t.reviewer === me()) || (t.assignee === me() && ['new', 'doing', 'rework'].includes(t.status))) && (S.auto.mine ? false : W.P(t.pid).manual || !S.auto.on));
const today = () => Q.selectToday(S, me(), S.clock);
const ctx = () => ({ me: me(), now: S.clock, projOf: W.P, stageName: W.stageName, nm: id => (PERSON[id] || {}).name || '', teamName: id => (TEAM[id] || {}).short || '', namesVer: W.namesVer });
const pctTxt = r => r.pct == null ? 'Chưa có dữ liệu' : r.pct + '%';
/* words typed but not sent yet live here, so a refresh of the page (or of the data) never wipes them */
const DRAFT = { k: x => '3s-draft-' + (S.space || (shared() ? 'shared' : 'local')) + '-' + me() + '-' + x, get(x) { try { return this.st().getItem(this.k(x)) || ''; } catch (e) { return ''; } }, set(x, v) { try { v ? this.st().setItem(this.k(x), v) : this.st().removeItem(this.k(x)); } catch (e) {} }, st: () => S.real ? localStorage : sessionStorage };
document.addEventListener('input', e => { const d = e.target.dataset && e.target.dataset.draft; if (d) DRAFT.set(d, e.target.value); });
const persist = () => { if (!shared()) W.save(); try { localStorage.setItem('3s-work-hb', Date.now()); } catch (e) {} };

/* sending work back always says why: the box next to the button if there is one, otherwise a small question */
function askReason(t) {
  const n = document.querySelector(`#drawer.on #dnote,[data-note="${t.id}"]`); if (n) { n.focus(); n.classList.add('need'); return toast('Viết lý do cần sửa rồi bấm lại.', 'pen'); }
  if (!$('#drawer').classList.contains('on')) lastFocus = document.activeElement;
  $('#modal').classList.remove('pal', 'wide'); $('#modal').innerHTML = `<h3>${I('undo', 18)} Yêu cầu sửa bản v${t.rev + 1}</h3><p class="small mut" style="margin:4px 0 12px">${TT(t)}</p><form id="rwF"><label class="f"><span>Cần sửa gì?</span><textarea class="inp" id="rwT" data-draft="note-${t.id}" rows="4" required placeholder="Ví dụ: ở 00:12 giảm nhạc nền để nghe rõ lời dẫn">${esc(DRAFT.get('note-' + t.id))}</textarea></label><div class="acts" style="margin-top:14px;justify-content:flex-end"><button type="button" class="btn" data-x>Hủy</button><button class="btn pri">${I('send')} Gửi yêu cầu sửa</button></div></form>`;
  $('#modal').classList.add('on'); $('#scrim').classList.add('on'); $('#rwT').focus();
  $('#rwF').addEventListener('submit', e => { e.preventDefault(); const v = $('#rwT').value.trim(); if (!v) return; $('#modal').classList.remove('on'); if (!$('#drawer').classList.contains('on')) $('#scrim').classList.remove('on'); act('rework', W.T(t.id) || t, v); });
}

/* ---------- actions with permission checks ---------- */
const act = (kind, t, note, sub) => {
  if (!t) return render(); if (S.real) return FL.act(kind, t, note, sub);
  const no = W.policy({ op: kind, note }, me(), t); if (no === 'bad_state' && kind !== 'submit') { render(); return toast(ERR.bad_state, 'alarm'); }
  if (kind === 'start') { if (no) return toast('Chỉ người thực hiện mới nhận việc này.', 'user'); W.start(t, me()); toast(`Đã nhận việc <b>${esc(t.code)}</b>`, 'play'); }
  if (kind === 'submit') { if (no === 'forbidden') return toast('Chỉ người thực hiện mới nộp được.', 'user'); const left = t.checklist.filter(c => !c.ok).length; if (no) { toast(t.status === 'doing' ? `Còn <b>${left}</b> bước chưa xong — làm đủ các bước từ trên xuống rồi mới nộp.` : 'Nhận việc và làm đủ các bước trước khi nộp.', 'list'); dtab = 'steps'; openTask(t.id, drawerT === t.id); return; } W.submit(t, me()); toast(t.k === 'accept' ? 'Đã nghiệm thu dự án' : `Đã nộp thành phẩm, chờ ${esc(nm(t.reviewer))} duyệt`, t.k === 'accept' ? 'flag' : 'send'); }
  if (kind === 'approve') { if (no) return toast('Bạn không phải người duyệt việc này.', 'user'); W.approve(t, me(), note); toast('Đã duyệt, công việc tự chuyển sang bước tiếp theo', 'check'); }
  if (kind === 'rework') { if (no === 'need_reason') return askReason(t); if (no) return toast('Bạn không phải người duyệt việc này.', 'user'); W.rework(t, me(), note); toast('Đã trả về để sửa', 'undo'); }
  if (kind === 'approve' || kind === 'rework') DRAFT.set('note-' + t.id, '');
  persist(); render(); if (drawerT) openTask(drawerT, true);
  if (shared()) remote(kind, { t: t.id, note: note || '' });
};

/* screens for real work; the arrow functions let it reach helpers that are declared further down */
const FL = window.W3SFlow ? window.W3SFlow({ W, $, esc, I, av, nm, fdate, span, toast, empty, TEAM, PERSON, DRAFT, me, askReason, richText: s => richText(s), nextStage: t => nextStage(t), openTask: (...a) => openTask(...a), closeAll: k => closeAll(k), go: h => go(h), many: o => BA && BA.many(o), cur: () => drawerT, render: () => render(), keepFocus: () => { if (!$('#drawer').classList.contains('on') && !$('#modal').classList.contains('on')) lastFocus = document.activeElement; } }) : null;

const AC = RW && RW.space === 'ops' && window.W3SAccount ? window.W3SAccount({ W, $, esc, I, av, nm, fdate, toast, empty, TEAM, closeAll: k => closeAll(k), go: h => go(h), render: () => render() }, FL) : null;

/* the publishing calendar and the line about it on other pages (work-posts.js) */
const PO = FL && window.W3SPosts ? window.W3SPosts({ W, $, esc, I, nm, toast, empty, TEAM, me, view, CV, cvi, FL, q: () => q, route: () => route, render: () => render(), redraw: () => { const t = drawerT && W.T(drawerT); if (t && !held()) openTask(drawerT, true); }, qset: o => qset(o), teamOpts: v => teamOpts(v), canMany: () => !!BA && BA.canMany(),
  store: () => RW, persist: () => persist(), shared, remote: (o, b) => remote(o, b), drag: v => { dragging = v; }, closeAll: k => closeAll(k) }) : null;

/* many tasks or projects in one go (work-batch.js) */
const BA = FL && PO && window.W3SBatch ? window.W3SBatch({ W, $, esc, I, av, nm, fdate, toast, TEAM, PERSON, me, view, FL, DRAFT, ERR, shared, persist: () => persist(), render: () => render(), redraw: () => { const t = drawerT && W.T(drawerT); if (t && !held()) openTask(drawerT, true); }, route: () => route, team: () => flt().team, shown: () => found().slice(0, shownN('tl', 50)), posts: () => PO.items(), when: ts => fdate(ts), closeAll: k => closeAll(k), go: h => go(h), one: () => $('#newB').click(),
  /* the company's shared copy: nothing is shown as changed before the server took it, then the page asks for the queue and plays it on its own copy */
  send: (op, b) => Sync.act(op, b), pull: async () => { if (Sync.pulling) await Sync.pulling; await Sync.pull(); S = W.S; } }) : null;

/* ---------- router ---------- */
const ROUTES = { today: ['Hôm nay', vToday], overview: ['Tổng quan', vOverview], feed: ['Bảng tin', vFeed], projects: ['Danh mục dự án', vProjects], project: ['Dự án', vProject], kanban: ['Kanban công việc', vKanban], my: ['Việc của tôi', vMy],
  approvals: ['Chờ tôi duyệt', vApprovals], outputs: ['Thành phẩm', vOutputs], workflow: ['Quy trình làm việc', vWorkflow], org: ['Sơ đồ tổ chức', vOrg], reports: ['Báo cáo hiệu suất', vReports], calendar: ['Lịch hạn chót', vCalendar], workload: ['Khối lượng công việc', vLoad], tasks: ['Công việc', vTasks], people: ['Danh bạ nhân sự', vPeople], posts: ['Lịch đăng kênh', () => PO ? PO.page() : ''], chat: ['Chat nội bộ', vChat], accounts: ['Tài khoản', () => AC ? AC.view() : empty('users', 'Trang này chỉ có ở chế độ Vận hành thật', '')] };
let route = 'today', arg = '', q = {}, dragging = false, ptab = 'kanban', ftab = 'all';
const parse = () => { const h = location.hash.replace(/^#\/?/, ''), [path, qs] = h.split('?'), [r, a] = path.split('/'); route = ROUTES[r] ? r : 'today'; arg = a ? decodeURIComponent(a) : ''; q = Object.fromEntries(new URLSearchParams(qs || '')); };
/* The open task is part of the address (?task=…), so Back closes it, a link opens it, and closing it only drops that one value.
   history.state: k = page visit (remembers its scroll position), t = this entry was added by opening a task */
let visit = 0, shown = '', booted = false; const scrolls = {};
const baseHash = () => { const [p, s] = location.hash.split('?'), o = new URLSearchParams(s || ''); o.delete('task'); o.delete('src'); const x = o.toString(); return (p || '#/today') + (x ? '?' + x : ''); };
const go = h => { if (history.state && history.state.t) location.replace(h); else location.hash = h; };
/* change the address without leaving the page (typing in a filter) */
const goQuiet = h => { history.replaceState({ k: visit }, '', h); shown = baseHash(); parse(); render(); };
function route1() {
  const b = baseHash(), st = history.state, back = st && st.k; if (shown && visit) scrolls[visit] = view.scrollTop;
  parse(); $('#side').classList.remove('on');
  if (b !== shown) { shown = b; lists = {}; if (back) visit = st.k; else { visit = Date.now() + Math.random(); history.replaceState({ k: visit }, '', location.hash || '#/today'); } render(true); if (back && scrolls[visit]) view.scrollTop = scrolls[visit]; }
  taskFromUrl(); planFromUrl();
}
/* a plan sent over by the AI Agent centre of the 3D office (#/projects?giao=1&…): the usual form opens with its values in it, a person still has to press the button */
function planFromUrl() {
  if (!booted || q.giao !== '1') return; const o = { ...q }, u = new URLSearchParams(location.hash.split('?')[1] || ''); ['giao', 'nhom', 'ten', 'ngay', 'mt', 'kenh'].forEach(k => u.delete(k)); goQuiet('#/projects' + (u.toString() ? '?' + u : ''));
  const b = $('#newB'); if (b.disabled) return toast(b.title, 'user'); b.click();
  const set = (e, v, ev) => { if (!e || !v) return; if (e.tagName === 'SELECT' && ![...e.options].some(x => x.value === v)) return; e.value = v; if (ev) e.dispatchEvent(new Event('change', { bubbles: true })); }, days = Math.max(2, Math.min(60, +o.ngay || 10));
  const topic = String(o.ten || '').slice(0, 120), goal = String(o.mt || '').slice(0, 200);
  if (S.real) { const e = document.querySelector('[name=topic]'), f = e && e.form; if (!f) return; set(f.elements.team, o.nhom, true); set(f.elements.topic, topic); set(f.elements.goal, goal); if (f.elements.due) set(f.elements.due, FL.toIn(S.clock + days * W.DAY)); set(f.elements.ch, o.kenh); }
  else { set($('#nTeam'), o.nhom, true); set($('#nTopic'), topic); set($('#nDays'), String(days)); set($('#nGoal'), goal); set($('#nCh'), o.kenh); }
}
/* open or close the detail panel to match the address; waits until we know which copy of the data is the right one */
function taskFromUrl() {
  if (!q.task) { if (drawerT || $('#drawer').classList.contains('miss')) closeAll(true); return; }
  if (!booted) return;
  if (drawerT === q.task) return;
  const s = srcInfo(); /* a link made in another copy of the data, or one without a tag while the company copy is locked */
  if (q.src ? q.src !== s.k : Sync && Sync.mode === 'need-key') return missingTask(q.task, q.src && q.src !== 'chung' ? `Liên kết này thuộc ${SRC_NAME[q.src] || 'nguồn dữ liệu khác'}, còn bạn đang xem ${SRC_NAME[s.k]}.` : '');
  if (W.T(q.task)) openTask(q.task); else missingTask(q.task);
}
window.addEventListener('hashchange', route1);
let lists = {}; /* how many rows of each long list are shown; starts over on a new page */
const shownN = (k, n) => lists[k] || n, moreBtn = (k, n, total, step) => total > n ? `<button class="btn more1" data-more="${k}" data-n="${n + step}">Xem thêm ${Math.min(step, total - n)} <span class="mut">/ còn ${total - n}</span></button>` : '';
function render(scrollTop) {
  const [title, fn] = ROUTES[route]; const st = view.scrollTop;
  const home = { project: 'projects', kanban: 'tasks', calendar: 'tasks', workload: 'tasks', org: 'people', accounts: 'people' }[route] || route;
  document.querySelectorAll('.nav[data-r]').forEach(b => { const on = b.dataset.r === home; b.classList.toggle('on', on); on ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'); });
  const name = route === 'project' && W.P(arg) ? W.P(arg).code + ' · ' + W.P(arg).topic : title; $('#title').textContent = name; $('#srcT').textContent = name; document.title = name + ' · 3S Work';
  $('#crumb').textContent = route === 'project' ? 'Dự án / ' + ((TEAM[(W.P(arg) || {}).team] || {}).short || '') : route === 'today' ? new Date(S.clock).toLocaleDateString('vi-VN', { weekday: 'long', day: '2-digit', month: '2-digit', timeZone: 'Asia/Ho_Chi_Minh' }) + ' · ' + PERSON[me()].name : PERSON[me()].name + ' · ' + PERSON[me()].title;
  view.classList.toggle('enter', !!scrollTop);
  const html = (!booted && waitsForData()) || (Sync && Sync.mode === 'offline') ? skeleton() : fn();
  if (scrollTop) view.innerHTML = html; else morph(view, html);
  GEN.paintThumbs(view); bindView(!!scrollTop); view.scrollTop = scrollTop ? 0 : st; badges();
}
/* a company code is saved here, so what counts is the company copy: until it arrives show that it is loading, never the sample */
const waitsForData = () => !!(Sync && Sync.key && location.protocol !== 'file:');
const skeleton = () => `<div class="card sk" role="status" aria-label="${Sync && Sync.mode === 'offline' ? 'Chưa kết nối được' : 'Đang tải dữ liệu'}">${'<div class="skr"><i></i><span></span><em></em></div>'.repeat(5)}<p class="mut small">${Sync && Sync.mode === 'offline' ? 'Chưa kết nối được máy chủ. Trang tự thử lại, dữ liệu chung sẽ hiện khi có mạng.' : 'Đang tải dữ liệu chung của công ty…'}</p></div>`;
/* bring the page in line with new HTML by touching only what changed: rows that stay keep their focus, scroll, picture and typed text */
const keyOf = n => n.nodeType === 1 ? n.id || n.dataset.t || n.dataset.p || n.dataset.key || '' : '';
function morph(root, html) { const t = document.createElement('template'); t.innerHTML = html; morphKids(root, t.content); }
function morphKids(a, b) {
  const keyed = new Map(); for (const n of a.childNodes) { const k = keyOf(n); if (k && !keyed.has(k)) keyed.set(k, n); }
  let cur = a.firstChild;
  for (let n = b.firstChild, nx; n; n = nx) { nx = n.nextSibling; const k = keyOf(n), hit = k ? keyed.get(k) : null;
    if (hit && hit.nodeName === n.nodeName) { keyed.delete(k); if (hit !== cur) a.insertBefore(hit, cur); else cur = cur.nextSibling; morphOne(hit, n); }
    else if (cur && !k && !keyOf(cur) && cur.nodeName === n.nodeName && cur.nodeType === n.nodeType) { const c = cur; cur = cur.nextSibling; morphOne(c, n); }
    else a.insertBefore(n, cur); }
  while (cur) { const nx = cur.nextSibling; a.removeChild(cur); cur = nx; }
}
function morphOne(a, b) {
  if (a.nodeType !== 1) { if (a.nodeValue !== b.nodeValue) a.nodeValue = b.nodeValue; return; }
  if (a.nodeName === 'CANVAS') { if (a.dataset.t !== b.dataset.t || a.dataset.v !== b.dataset.v) a.replaceWith(b); return; } /* already painted */
  for (const x of [...b.attributes]) if (a.getAttribute(x.name) !== x.value) a.setAttribute(x.name, x.value);
  for (const x of [...a.attributes]) if (!b.hasAttribute(x.name) && x.name !== 'open') a.removeAttribute(x.name);
  const live = a === document.activeElement;
  if (a.nodeName === 'INPUT') { if (a.type === 'checkbox' || a.type === 'radio') a.checked = b.checked; else if (!live && a.value !== b.value) a.value = b.value; return; }
  if (a.nodeName === 'TEXTAREA') { if (!live && a.value !== b.value) a.value = b.value; return; }
  if (a.nodeName === 'SELECT' && live) return;
  morphKids(a, b); if (a.nodeName === 'SELECT') a.value = b.value;
}
let namesV = W.namesVer;
function badges() {
  if (W.namesVer !== namesV) { namesV = W.namesVer; mkeys(); fillMe(); }
  const wait = (!booted && waitsForData()) || (Sync && Sync.mode === 'offline'), n = wait ? { need: 0, review: 0, mine: 0, late: 0 } : today().n, put = (id, v, hot) => { const el = $(id); el.textContent = v || ''; el.classList.toggle('hot', !!v && hot); };
  put('#cT', n.need, true); put('#cA', n.review, true); put('#cM', n.mine, false); $('#cT').classList.toggle('bad', n.late > 0); $('#cT').title = n.late ? n.late + ' việc quá hạn' : '';
  if (PO && $('#cL')) { const b = wait ? { n: 0 } : PO.badge(); put('#cL', b.n, b.miss); }
  put('#cP', wait ? 0 : S.projects.filter(p => p.status !== 'done' && !p.archived).length, false);
  $('#simN').textContent = S.auto.on ? (S.auto.mine ? 'Mọi việc đang tự chạy, kể cả phần của bạn.' : needMe().length + ' việc của dự án bạn giao đang chờ chính bạn; phần còn lại tự chạy.') : 'Đã tạm dừng: mọi việc chờ người thao tác.';
  $('#clk').textContent = fdate(shared() && !Sync.lead && S.auto.on && S.realAt ? S.clock + Math.max(0, Math.min(60000, Sync.now() - S.realAt)) * S.auto.speed * 120 : S.clock); syncBadge(); $('#autoB').classList.toggle('on', S.auto.on); $('#mineB').classList.toggle('on', S.auto.mine); $('#autoB').setAttribute('aria-checked', S.auto.on); $('#mineB').setAttribute('aria-checked', S.auto.mine);
  document.querySelectorAll('#spd button').forEach(b => b.classList.toggle('on', +b.dataset.s === S.auto.speed));
  bellBadge(); bellNotify(); if ($('#bellP') && !$('#bellP').hidden) { const sg = (S.feed[0] || {}).id + '|' + lastRead(); if (sg !== bellSig) { bellSig = sg; bellRender(); } }
}

/* ---------- shared fragments ---------- */
const quick = t => { if (['new', 'rework'].includes(t.status) && canDo(t)) return ['start', 'go', I('play', 12) + ' Nhận'];
  if (t.status === 'doing' && canDo(t)) return t.openAt > S.clock ? null : ['submit', 'go', I('send', 12) + (t.k === 'accept' ? ' Nghiệm thu' : t.k === 'plan' && S.real ? ' Kế hoạch' : ' Nộp')];
  if (S.real && canReview(t)) return ['open', 'go', 'Xem v' + (t.rev + 1)];
  if (canReview(t)) return ['approve', 'ok', I('check', 12) + ' Duyệt']; return null; };
const taskCard = t => { const p = W.P(t.pid), c = TEAM[t.team].color, qk = quick(t);
  return `<div class="tc" draggable="true" tabindex="0" role="button" aria-label="${esc(t.code + ' ' + W.stageName(t) + ' · ' + ST[t.status])}" data-t="${t.id}" style="--c:${c}"><div class="t1">${cvi(CV(p), 'tcth')}<span>${t.code}</span>·<span>${esc(TEAM[t.team].short)}</span>${t.rev ? `<span class="rev">↩ v${t.rev + 1}</span>` : ''}</div><b>${esc(W.stageName(t))}</b><div class="small mut" style="margin-top:-4px">${esc(p.topic)}</div>
   ${t.status === 'doing' ? `<div class="bar"><i style="width:${Math.round(t.progress)}%"></i></div>` : ''}<div class="t3">${av(t.assignee, 22)}<span>${esc(nm(t.assignee))}</span><span style="margin-left:auto">${dueTxt(t)}</span>${qk ? `<button class="qa ${qk[1]}" data-qa="${qk[0]}" data-id="${t.id}">${qk[2]}</button>` : ''}</div></div>`; };
const taskRow = t => `<div class="li" tabindex="0" data-t="${t.id}">${av(t.assignee, 30)}<div class="tt"><b>${TT(t)}</b><small>${t.code} · ${esc(TEAM[t.team].short)} · ${esc(nm(t.assignee))} → duyệt: ${esc(nm(t.reviewer))}</small></div>${stc(t.status)}<span class="small">${dueTxt(t)}</span><span class="small mut">${t.status === 'doing' ? Math.round(t.progress) + '%' : ''}</span></div>`;
const feedItem = f => `<div class="fi"><span class="k" style="--k:${KIND_C[f.kind] || '#64748b'}">${I(KIND_ICON[f.kind] || 'spark', 15)}</span>${av(f.who, 26)}<div><p><b>${esc(nm(f.who))}</b> ${f.text}</p><small>${rel(f.at)} · ${fdate(f.at)}${f.ref ? ` · <a data-ref="${f.ref.t ? 't:' + f.ref.t : 'p:' + f.ref.p}">Xem</a>` : ''}</small></div></div>`;
const statIn = (label, val, sub, ic) => `<span class="si">${I(ic, 20)}</span><small>${label}</small><b>${val}</b><em>${sub || ''}</em>`;
const statCard = (label, val, sub, color, ic = 'chart') => `<div class="card stat" style="--k:${color}">${statIn(label, val, sub, ic)}</div>`;
const statLink = (href, label, val, sub, color, ic) => `<a class="card stat" href="${href}" style="--k:${color}">${statIn(label, val, sub, ic)}</a>`;

/* ---------- Hôm nay: what this person has to act on, most pressing first ---------- */
/* the reviewer's words that came with the latest "sửa lại" */
function feedback(t) { if (S.real) return FL.fbOf(t); if (!t.rev) return null; const h = [...(t.hist || [])].reverse().find(x => x.s === 'rework'); if (!h) return null; return [...t.comments].reverse().find(c => c.at === h.at && c.who === h.who) || [...t.comments].reverse().find(c => c.who === t.reviewer) || null; }
const nextStage = t => { const p = W.P(t.pid), st = W.stagesOf(p); return S.real && t.k === 'plan' ? 'bước đầu tiên của kế hoạch' : t.k === 'accept' || p.kind === 'quick' ? '' : t.k === 'plan' ? st[0].name : t.stage < st.length - 1 ? st[t.stage + 1].name : 'Nghiệm thu'; };
const G = [['late', 'Quá hạn', 'alarm'], ['review', 'Chờ tôi duyệt', 'pen'], ['do', 'Tôi làm', 'play']];
function todayRow({ t, act: how }) {
  const p = W.P(t.pid), first = t.checklist.findIndex(c => !c.ok && c.must !== false), fb = t.status === 'rework' || (t.rev && t.status === 'doing') ? feedback(t) : null, nx = nextStage(t);
  const sub = how === 'review' ? `<b>${esc(nm(t.by || t.assignee))}</b> nộp bản v${t.rev + 1} · đã chờ ${span(S.clock - (t.submitted || t.created))}${nx ? ` · duyệt xong mở <b>${esc(nx)}</b>` : ''}`
    : t.status === 'rework' ? `Bản v${t.rev} bị trả lại để sửa` : t.status === 'new' ? `${esc(nm(t.creator))} giao · chờ bạn nhận`
    : t.openAt > S.clock ? `Chờ đo số liệu, còn ${span(t.openAt - S.clock)}` : t.k === 'accept' ? 'Bạn nghiệm thu dự án này' : first >= 0 ? `Tôi đang làm · bước ${first + 1}/${t.checklist.length}: ${esc(t.checklist[first].t)}` : 'Đã xong các bước · còn nộp thành phẩm';
  const b = how === 'review' ? ['open', `Xem bản v${t.rev + 1}`] : t.status === 'rework' ? ['start', 'Nhận lại để sửa'] : t.status === 'new' ? ['start', t.k === 'accept' ? 'Nhận nghiệm thu' : 'Nhận việc'] : ['open', t.k === 'accept' ? 'Nghiệm thu' : 'Tiếp tục'];
  return `<li class="td${isLate(t) ? ' is-late' : ''}" data-key="td-${t.id}"><span class="tds s-${t.status}" title="${ST[t.status]}">${I({ review: 'pen', rework: 'undo', new: 'inbox', doing: 'play' }[t.status], 16)}</span>
   <button type="button" class="tdm" data-t="${t.id}"><b>${TT(t)}</b><small>${sub}</small>${fb ? `<small class="tdf">${I('msg', 13)} <span>“${esc(fb.text)}” — ${esc(nm(fb.who))}</span></small>` : ''}<small class="tdc">${t.code} · ${esc(TEAM[t.team].short)} · ${ST[t.status]}</small></button>
   <span class="tdd">${dueFull(t)}</span><button type="button" class="btn sm ${how === 'review' ? 'pri' : t.status === 'doing' ? '' : 'pri'}" data-td="${b[0]}" data-id="${t.id}">${b[1]}</button></li>`;
}
const waitRow = t => `<button type="button" class="tw" data-t="${t.id}" data-key="tw-${t.id}">${av(t.status === 'review' ? t.reviewer : t.assignee, 28)}<span class="tt"><b>${TT(t)}</b><small>${t.status === 'review' ? esc(nm(t.reviewer)) + ' đang duyệt' : esc(nm(t.assignee)) + ' · ' + ST[t.status].toLowerCase()} · ${dueTxt(t)}</small></span></button>`;
/* what a lead or an owner follows for the team. Kept apart: being allowed to see it does not make it their work */
function teamFollow() {
  const p = PERSON[me()], role = p.role === 'lead' ? ['Nhóm ' + TEAM[p.team].short, `role=all&team=${p.team}`] : me() === 'ct' ? ['Toàn công ty', 'role=all'] : me() === 'gd' ? ['Dự án tôi giao', 'role=watch'] : null; if (!role) return '';
  const flt = Q.readFilter(Object.fromEntries(new URLSearchParams(role[1]))), n = Q.countBy(S, flt, ctx(), 'f');
  return `<section class="card tf" aria-label="Theo dõi"><h2>Theo dõi · ${esc(role[0])}</h2><p class="mut small">Không tính vào phần cần bạn xử lý.</p><div class="tfg">${[['open', 'Đang mở'], ['late', 'Quá hạn'], ['review', 'Chờ duyệt'], ['rework', 'Cần sửa']].map(([k, l]) => `<a href="#/tasks?${role[1]}&f=${k}"><b class="${k === 'late' && n[k] ? 'late' : ''}">${n[k]}</b><span>${l}</span></a>`).join('')}</div>${me() === 'ct' ? `<a class="tfl" href="#/approvals?all=1">Mọi bản chờ duyệt toàn công ty ${I('arrow', 14)}</a>` : ''}</section>`;
}
const trialStart = () => `<div class="card"><div class="empty">${I('flask', 32)}<b>Vùng thử đang trống</b><span>Giao một dự án giả rồi tự đóng vai từng người: trưởng nhóm lập kế hoạch, nhân viên nộp bản v1, người duyệt trả sửa hoặc duyệt. Đổi người ở góc phải trên cùng.</span><div class="acts"><button class="btn pri" data-sample>${I('zap')} Tạo sẵn một dự án giả</button><button class="btn" data-click="newB">${I('plus')} Tự giao dự án</button></div></div></div>`;
function vToday() {
  const d = today(), g = G.some(x => x[0] === q.g) ? q.g : '', num = { late: d.n.late, review: d.n.review, do: d.n.mine };
  if (!booted && !d.need.length) return skeleton(); const start = RW && RW.space === 'trial' && !S.projects.length; if (start) return trialStart();
  const list = d.need.filter(x => !g || (g === 'late' ? isLate(x.t) : x.act === g)), N = shownN('td', 30), w = shownN('tw', 5);
  const hello = AC ? AC.start() : '', mine = !d.need.length && S.real && !S.tasks.some(t => [t.assignee, t.reviewer, t.creator, t.by].includes(me())), boss = !$('#newB').disabled;
  const none = mine ? `<div class="empty">${I('inbox', 32)}<b>${boss && !S.projects.length ? 'Chưa có dự án nào' : 'Chưa có việc nào của bạn'}</b><span>${boss && !S.projects.length ? 'Khi có dự án, việc cần bạn duyệt hoặc xử lý sẽ hiện ở đây.' : 'Khi có người giao việc cho bạn, việc sẽ hiện ở đây.'}</span>${boss ? `<div class="acts"><button type="button" class="btn sm" data-click="newB">${I('plus', 14)} Giao dự án</button></div>` : ''}</div>`
    : !d.need.length ? `<div class="empty">${I('checks', 32)}<b>Bạn đã xử lý hết việc cần làm</b><span>${d.n.waiting ? `Còn ${d.n.waiting} việc đang chờ người khác.` : 'Việc mới giao cho bạn sẽ hiện ở đây.'}</span><div class="acts">${d.n.waiting ? '<a class="btn sm" href="#/tasks?role=give&f=open">Xem các việc đang chờ</a>' : '<a class="btn sm" href="#/tasks?role=mine&f=any">Xem việc liên quan đến tôi</a>'}</div></div>`
    : !list.length ? `<div class="empty">${I('list', 32)}<b>Không có việc nào thuộc mục này</b><div class="acts"><a class="btn sm" href="#/today">Bỏ lọc, xem cả ${d.n.need} việc</a></div></div>` : '';
  return `${hello}<div class="tdy"><section class="card tdl" aria-label="Cần tôi xử lý"><header><h2>Cần tôi xử lý <span>${d.n.need}</span></h2><div class="tdn" role="group" aria-label="Lọc nhanh">${G.map(([k, l, ic]) => `<button type="button" class="${num[k] ? 'c-' + k : ''}" aria-pressed="${g === k}" data-go="#/today${g === k ? '' : '?g=' + k}">${I(ic, 14)} ${l} <b>${num[k]}</b></button>`).join('')}</div></header>
   ${none || `<ul class="tdu">${list.slice(0, N).map(todayRow).join('')}</ul>${moreBtn('td', N, list.length, 30)}`}</section>
  <div class="tdr"><section class="card tdw" aria-label="Đang chờ người khác"><header><h2>Đang chờ người khác <span>${d.n.waiting}</span></h2></header>${d.waiting.length ? `<div>${d.waiting.slice(0, w).map(waitRow).join('')}</div>${moreBtn('tw', w, d.waiting.length, 10)}<a class="tfl" href="#/tasks?role=give&f=open">Xem các việc đã giao ${I('arrow', 14)}</a>` : '<p class="mut small">Không có việc nào bạn giao hay nộp đang chờ người khác.</p>'}</section>${PO ? PO.todayCard() : ''}${teamFollow()}</div></div>`;
}

/* ---------- views ---------- */
function vOverview() {
  const all = W.teamStats(), running = S.projects.filter(p => p.status !== 'done'), wk = S.clock - 7 * W.DAY;
  const doneWk = S.tasks.filter(t => t.done && t.done > wk), onTime = Q.onTime(doneWk), td = today(), need = td.need.map(x => x.t), mp = PERSON[me()];
  const days = 14, tot = Array(days).fill(0), d0 = new Date(S.clock); d0.setHours(0, 0, 0, 0); const base = d0.getTime() - (days - 1) * W.DAY;
  S.tasks.forEach(t => { if (!t.done || t.done < base) return; const i = Math.floor((t.done - base) / W.DAY); if (i >= 0 && i < days) tot[i]++; });
  const mx = Math.max(1, ...tot), hi = tot.indexOf(Math.max(...tot)), sum14 = tot.reduce((a, c) => a + c, 0);
  /* pill bars: every day a soft bar, the busiest day navy with stripes and a value tag */
  const chart = `<svg class="pbar" viewBox="0 0 ${days * 40} 190" width="100%" height="200" role="img" aria-label="Việc hoàn thành mỗi ngày trong 14 ngày qua"><defs><pattern id="stripe" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="6" height="6" fill="var(--navy)"/><rect width="2.2" height="6" fill="rgba(255,255,255,.22)"/></pattern></defs>${tot.map((v, i) => { const h = Math.max(10, v / mx * 128), y = 162 - h, on = i === hi && v > 0; return `<rect x="${i * 40 + 9}" y="${y}" width="22" height="${h}" rx="11" fill="${on ? 'url(#stripe)' : 'var(--peri2)'}"><title>${fday(base + i * W.DAY)}: ${v} việc</title></rect>${on ? `<rect x="${i * 40 + 1}" y="${y - 27}" width="38" height="20" rx="10" fill="var(--panel)" stroke="var(--line)"/><text class="tip" x="${i * 40 + 20}" y="${y - 13}" font-size="11" text-anchor="middle" fill="var(--text)">${v}</text>` : ''}<text x="${i * 40 + 20}" y="182" font-size="10" text-anchor="middle" fill="var(--mute)">${fday(base + i * W.DAY)}</text>`; }).join('')}</svg>`;
  const prevWk = S.tasks.filter(t => t.done && t.done > wk - 7 * W.DAY && t.done <= wk).length, dl = prevWk ? Math.round((doneWk.length - prevWk) / prevWk * 100) : 0;
  const hr = vn(S.clock).getUTCHours(), greet = hr < 11 ? 'Chào buổi sáng' : hr < 14 ? 'Chào buổi trưa' : hr < 18 ? 'Chào buổi chiều' : 'Chào buổi tối';
  const boss = ['ct', 'gd'].includes(me()), nRev = td.n.review, nMine = td.n.mine;
  const fp = running.filter(p => p.status !== 'done').sort((a, b) => (b.priority === 'high') - (a.priority === 'high') || a.due - b.due)[0];
  const fcard = fp ? (() => { const tm = TEAM[fp.team], cur = W.T(fp.cur), pg = W.progress(fp), left = Math.ceil((fp.due - S.clock) / W.DAY);
    return `<a class="fcard" href="#/project/${fp.id}" style="--img:url(${CV(fp)})"><div><div class="ft"><span class="code">${fp.code}</span>${esc(tm.short)} · ${esc(W.TPL[fp.tpl].name)}${fp.priority === 'high' ? `<span class="pri-high">${I('flag', 13)} Ưu tiên</span>` : ''}</div>
     <h3 style="margin-top:12px">${esc(fp.topic)}</h3><p>${cur ? 'Đang ở bước <b style="color:#fff">' + esc(W.stageName(cur)) + '</b> · ' + esc(nm(cur.assignee)) : esc(W.PSTATUS[fp.status])}</p></div>
     <div class="fb"><div><span>Tiến độ</span><b>${pg}%</b></div><div class="tr"><i style="width:${pg}%"></i></div><div><span>Hạn ${fday(fp.due)}</span><span>${left >= 0 ? 'còn ' + left + ' ngày' : 'trễ ' + -left + ' ngày'}</span></div></div>
     <div class="fx">${av(fp.lead, 28)}<span>${esc(nm(fp.lead))} phụ trách</span><span class="go">Mở dự án ${I('arrow', 14)}</span></div></a>`; })()
    : `<div class="card">${empty('folder', 'Chưa có dự án nào đang chạy', 'Giao dự án mới để bắt đầu')}</div>`;
  const hero = `<div class="hero"><div class="card bal"><div class="who">${av(me(), 44)}<div><small>${greet}</small><b>${esc(mp.name)} · ${esc(mp.title)}</b></div>${need.length ? `<a class="btn pri" href="#/today">Xử lý ${need.length} việc ${I('arrow')}</a>` : ''}</div>
    <div class="big"><small>${I('box', 15)} Việc hoàn thành 7 ngày qua</small><div class="n"><b>${doneWk.length}</b><span class="ser">việc</span>${prevWk ? `<span class="delta ${dl < 0 ? 'dn' : ''}">${dl < 0 ? '↓' : '↑'} ${Math.abs(dl)}% so với tuần trước</span>` : ''}</div>
     <p>Đúng hạn <b>${onTime.pct == null ? 'chưa có dữ liệu' : `${onTime.n}/${onTime.of} việc (${onTime.pct}%)`}</b> · ${running.length} dự án đang chạy · ${all.doing} việc đang làm</p></div>
    <div class="qk" role="group" aria-label="Thao tác nhanh"><button type="button" data-click="newB" ${boss ? '' : 'disabled title="Chỉ Chủ tịch hoặc Giám đốc giao dự án"'}><span class="c">${I('plus', 20)}</span>Giao dự án</button>
     <a href="#/approvals"><span class="c">${I('pen', 20)}</span>${nRev ? `<em>${nRev}</em>` : ''}Chờ tôi duyệt</a>${isBoss() ? `<a href="#/approvals?all=1"><span class="c">${I('crown', 20)}</span>${all.review ? `<em>${all.review}</em>` : ''}Duyệt toàn công ty</a>` : ''}<a href="#/my"><span class="c">${I('inbox', 20)}</span>${nMine ? `<em>${nMine}</em>` : ''}Việc của tôi</a>
     <a href="#/kanban"><span class="c">${I('kanban', 20)}</span>Kanban</a><a href="#/outputs"><span class="c">${I('box', 20)}</span>Thành phẩm</a><a href="#/reports"><span class="c">${I('chart', 20)}</span>Báo cáo</a></div></div>${fcard}</div>`;
  const load = W.TEAMS.map(tm => { const s = W.teamStats(tm.id), tot = Math.max(1, s.active); return `<div style="display:grid;grid-template-columns:110px 1fr 34px;gap:10px;align-items:center;font-size:12.5px;margin:7px 0"><span>${esc(tm.short)}</span><div class="bar" style="height:10px;display:flex">${['doing', 'review', 'rework', 'new'].map(k => `<i style="width:${s[k] / tot * 100}%;background:${STC[k]};border-radius:0"></i>`).join('')}</div><b style="text-align:right">${s.active}</b></div>`; }).join('');
  return `<div class="grid">
  ${hero}
  <div class="grid g6">${statLink('#/projects?st=run', 'Dự án đang chạy', running.length, all.projDone + ' dự án đã xong', '#ea7a0c', 'folder')}${statLink('#/tasks?role=all&f=doing', 'Việc đang làm', all.doing, all.new + ' việc chờ nhận', STC.doing, 'play')}${statLink('#/tasks?role=all&f=review', 'Chờ duyệt', all.review, 'trưởng nhóm & giám đốc', '#d97706', 'pen')}${statLink('#/tasks?role=all&f=rework', 'Cần sửa', all.rework, 'đã trả về người làm', STC.rework, 'undo')}${statLink('#/tasks?role=all&f=late', 'Trễ hạn', all.late, 'việc quá hạn chưa xong', '#dc2626', 'alarm')}${statCard('Đúng hạn 7 ngày', onTime.pct == null ? '—' : onTime.pct + '%', onTime.pct == null ? 'Chưa có dữ liệu' : `${onTime.n}/${onTime.of} việc xong đúng hạn`, STC.done, 'check')}</div>
  <section class="card yts" aria-label="Kênh YouTube của công ty"><b>Kênh YouTube của công ty <a href="#/posts">Xem lịch đăng ${I('arrow', 14)}</a></b><div>${chans('btn')}</div></section>
  ${teamStrip()}
  <div class="grid g2"><div class="card"><div class="ch">${I('chart')} Việc hoàn thành 14 ngày qua <span class="mut small" style="margin-left:auto;font-weight:500">Tổng <b style="color:var(--text)">${sum14}</b> việc</span></div><div class="cb">${chart}</div></div>
   <div class="card"><div class="ch">${I('users')} Khối lượng việc theo nhóm</div><div class="cb">${load}<div class="flow" style="margin-top:8px">${['doing', 'review', 'rework', 'new'].map(k => `<span style="color:${STC[k]}">● ${ST[k]}</span>`).join('')}</div></div></div></div>
  <div class="grid g2"><div class="card"><div class="ch">${need.length ? I('bell') + ' Cần bạn xử lý' : I('folder') + ' Dự án nổi bật'}</div><div class="list">${need.length ? need.slice(0, 8).map(taskRow).join('') + (need.length > 8 ? `<a class="tfl" href="#/today">Xem cả ${need.length} việc</a>` : '') : running.slice(-6).reverse().map(p => `<div class="li" tabindex="0" data-p="${p.id}"><span class="lth" style="--c:${TEAM[p.team].color}">${cvi(CV(p))}</span><div class="tt"><b>${esc(p.topic)}</b><small>${p.code} · ${esc(TEAM[p.team].short)} · ${W.PSTATUS[p.status]}</small></div><span></span><span class="small">${W.progress(p)}%</span><span></span></div>`).join('')}</div></div>
   <div class="card"><div class="ch">${I('feed')} Hoạt động mới</div><div class="feed">${S.feed.slice(0, 8).map(feedItem).join('')}</div></div></div></div>`;
}
const chans = c => W.CHANNELS.map(x => `<a class="${c}" href="${esc(x.url)}" target="_blank" rel="noopener noreferrer"><i class="ytp" aria-hidden="true"></i>${esc(x.name)}<span class="vh"> (mở YouTube ở thẻ mới)</span></a>`).join('');
$('#chanS').innerHTML = `<summary class="nav">${I('play', 18)}Kênh YouTube<span class="ct">${W.CHANNELS.length}</span></summary>${chans('nav')}`;
function teamStrip() {
  return `<div class="tstrip" role="list" aria-label="Các nhóm trong tập đoàn">${W.TEAMS.map(t => { const s = W.teamStats(t.id);
    return `<a role="listitem" class="tsi" href="#/kanban?team=${t.id}" style="--c:${t.color}">${cvi(GEN.teamCover ? GEN.teamCover(t.id) : '')}<span class="tsb"><b>${esc(t.short)}</b><small>${s.projects} dự án · ${s.active} việc mở${s.late ? ` · <em>${s.late} trễ</em>` : ''}</small></span></a>`; }).join('')}</div>`;
}
function vFeed() {
  const kinds = [['all', 'Tất cả'], ['assign', 'Giao việc'], ['submit', 'Nộp'], ['approve', 'Duyệt'], ['rework', 'Trả sửa'], ['done', 'Nghiệm thu']];
  const list = S.feed.filter(f => ftab === 'all' || f.kind === ftab || (ftab === 'assign' && f.kind === 'forward')), N = shownN('fd', 60);
  return `<div class="toolbar"><div class="tabs" id="ftabs">${kinds.map(([k, l]) => `<button data-k="${k}" class="${ftab === k ? 'on' : ''}">${l}</button>`).join('')}</div></div><div class="card"><div class="feed">${list.slice(0, N).map(feedItem).join('') || empty('feed', 'Chưa có hoạt động')}</div>${moreBtn('fd', N, list.length, 60)}</div>`;
}
/* the simulation shows its made-up health score; real work shows facts that can be checked */
function healthChip(p) {
  if (!S.real) { const h = W.health(p); return `<span class="hl ${hlc(h)}">Điểm ${h}</span>`; }
  if (p.archived) return '<span class="hl">Lưu trữ</span>'; if (p.status === 'done') return `<span class="hl ${p.done <= p.due ? 'g' : 'y'}">${p.done <= p.due ? 'Xong đúng hạn' : 'Xong trễ'}</span>`;
  const n = W.tasksOf(p.id).filter(isLate).length; return S.clock > p.due ? '<span class="hl r">Quá hạn dự án</span>' : n ? `<span class="hl r">${n} việc trễ</span>` : '<span class="hl g">Đúng tiến độ</span>';
}
function projectCard(p) {
  const tm = TEAM[p.team], ts = W.tasksOf(p.id), pg = W.progress(p), cur = W.T(p.cur), n = W.stagesOf(p).length, doneSt = ts.filter(t => t.status === 'done' && typeof t.stage === 'number').length;
  const late = ts.filter(isLate).length, rv = ts.filter(t => t.status === 'review').length, rw = ts.filter(t => t.status === 'rework').length, ppl = [...new Set([p.owner, p.lead, ...ts.map(t => t.assignee)])];
  return `<div class="card pc" tabindex="0" data-p="${p.id}" style="--c:${tm.color}"><div class="pcv" title="${esc(GEN.coverCredit ? GEN.coverCredit(CV(p)) : '')}">${cvi(CV(p))}<span class="code">${p.code}</span>${p.priority === 'high' ? `<span class="pcp">${I('flag', 12)} Ưu tiên</span>` : ''}${healthChip(p)}<small class="pct">${esc(tm.short)} · ${esc(W.TPL[p.tpl].name)}</small></div><div class="h"><b>${esc(p.topic)}</b></div>
   <div class="mid">${ring(pg, tm.color)}<div class="info"><div><b>${doneSt}/${n}</b> bước đã xong · ${W.PSTATUS[p.status]}</div>
   <div>${cur && p.status !== 'done' ? `Đang ở: <b>${esc(W.stageName(cur))}</b> · ${esc(nm(cur.assignee))}` : p.status === 'done' ? `Nghiệm thu ${fday(p.done)} · ${p.result ? `đạt ${p.result.kpi}% KPI (mô phỏng)` : S.real ? esc(FL.kpiLine(p)) : 'chưa có số liệu KPI'}` : ''}</div><div class="mut">${esc(nm(p.owner))} → ${esc(nm(p.lead))} · hạn ${fday(p.due)}</div></div></div>
   <div class="acts">${late ? `<span class="chip bad">${I('alarm', 13)} ${late} trễ hạn</span>` : ''}${rv ? `<span class="chip warn">${I('pen', 13)} ${rv} chờ duyệt</span>` : ''}${rw ? `<span class="chip bad">${I('undo', 13)} ${rw} cần sửa</span>` : ''}<span class="chip">${I('box', 13)} ${ts.filter(t => t.out).length} thành phẩm</span></div>
   <div class="foot"><div class="avs">${ppl.slice(0, 6).map(i => av(i, 24)).join('')}</div><span style="margin-left:auto"></span><a data-go="#/project/${p.id}?tab=kanban">Kanban</a><a data-go="#/project/${p.id}?tab=gantt">Tiến độ</a><a data-go="#/project/${p.id}?tab=out">Thành phẩm</a></div></div>`;
}
function vProjects() {
  const team = q.team || '', st = ['run', 'plan', 'accept', 'pause', 'done', 'arch'].includes(q.st) ? q.st : 'all', ws = Q.fold(q.q).split(/\s+/).filter(Boolean);
  const live = S.projects.filter(p => !p.archived), arch = S.projects.length - live.length, fit = l => l.filter(p => (!team || p.team === team) && ws.every(w => Q.fold(p.code + ' ' + p.topic + ' ' + nm(p.lead) + ' ' + nm(p.owner)).includes(w))), open = fit(live), all = st === 'arch' ? fit(S.projects.filter(p => p.archived)) : open;
  const cnt = k => open.filter(p => k === 'all' || p.status === k).length, list = all.filter(p => st === 'all' || st === 'arch' || p.status === st).sort((a, b) => (a.status === 'done') - (b.status === 'done') || b.created - a.created), N = shownN('pj', 24);
  const n = Q.countBy(S, Q.readFilter({}), ctx(), 'f'), week = Q.match(S, Q.readFilter({ due: 'week' }), ctx()).length, tabs = [['all', 'Tất cả'], ['run', 'Đang chạy'], ['plan', 'Lên kế hoạch'], ['accept', 'Chờ nghiệm thu'], ['done', 'Hoàn thành']]; if (cnt('pause')) tabs.splice(4, 0, ['pause', 'Tạm dừng']); if (arch) tabs.push(['arch', 'Lưu trữ']);
  return `<div class="grid g3 g3n">${statLink('#/projects?st=run', 'Đang chạy', live.filter(p => p.status !== 'done').length, 'dự án chưa nghiệm thu', '#ea7a0c', 'folder')}${statLink('#/tasks?role=all&due=week', 'Việc 7 ngày tới', week, 'đến hạn trong tuần', STC.doing, 'clock')}${statLink('#/tasks?role=all&f=late', 'Quá hạn', n.late, `việc trễ · ${n.rework} việc cần sửa`, '#dc2626', 'alarm')}</div>
  <div class="toolbar"><span class="sfield">${I('search')}<input class="inp" id="pq" type="search" aria-label="Tìm dự án" placeholder="Tên, mã dự án, người phụ trách…" value="${esc(q.q || '')}"></span><select class="inp" data-pf="team" aria-label="Lọc theo nhóm">${teamOpts(team)}</select>
  <div class="tabs" role="group" aria-label="Trạng thái dự án">${tabs.map(([k, l]) => `<button data-pst="${k}" aria-pressed="${st === k}" class="${st === k ? 'on' : ''}">${l}<span>${k === 'arch' ? arch : cnt(k)}</span></button>`).join('')}</div></div>
  <div class="pgrid">${list.slice(0, N).map(projectCard).join('') || (S.projects.length ? empty('folder', 'Không có dự án phù hợp', 'Thử bỏ bớt bộ lọc hoặc đổi từ khóa') : `<div class="empty">${I('folder', 32)}<b>Chưa có dự án nào</b><span>${$('#newB').disabled ? 'Dự án bạn tham gia sẽ hiện ở đây.' : 'Giao dự án đầu tiên, trưởng phòng sẽ nhận việc lập kế hoạch.'}</span>${$('#newB').disabled ? '' : `<div class="acts"><button type="button" class="btn pri" data-click="newB">${I('plus')} Giao dự án</button></div>`}</div>`)}</div>${moreBtn('pj', N, list.length, 24)}${['all', 'done', 'arch'].includes(st) ? olderBar() : ''}`;
}
function vProject() {
  const p = W.P(arg); if (!p) return olderBar(true) || empty('search', 'Không tìm thấy dự án', S.real ? 'Dự án không còn, hoặc bạn không có quyền xem' : ''); if (q.tab) { ptab = q.tab; q.tab = ''; }
  const tm = TEAM[p.team], ts = W.tasksOf(p.id), st = W.stagesOf(p), plan = ts.find(t => t.k === 'plan'), acc = ts.find(t => t.k === 'accept');
  const quickP = p.kind === 'quick', tabs = [['kanban', 'Kanban'], ['list', 'Danh sách'], ['gantt', 'Tiến độ'], ['out', 'Thành phẩm'], ...(S.real ? [['plan', quickP ? 'Yêu cầu' : 'Kế hoạch'], ['res', 'Kết quả']] : []), ['act', 'Hoạt động']]; if (!tabs.some(x => x[0] === ptab)) ptab = 'kanban';
  const steps = [{ n: quickP ? 'Giao việc' : 'Giao dự án', who: p.owner, s: 'done' }, ...(quickP ? [] : [{ n: 'Lập kế hoạch', who: p.lead, s: plan ? plan.status : 'new' }]), ...st.map((s, i) => { const t = [...ts].reverse().find(x => x.stage === i); return { n: s.name, who: t ? t.assignee : s.assignee || (p.plan || [])[i], s: t ? t.status : 'todo' }; }), ...(quickP ? [] : [{ n: 'Nghiệm thu', who: p.owner, s: acc ? acc.status : 'todo' }])];
  const stepper = `<div class="stepper">${steps.map((s, i) => `<div class="stp ${s.s === 'done' ? 'done' : ['doing', 'review', 'rework', 'new'].includes(s.s) && s.s !== 'todo' ? 'cur' : ''}"><div class="n"><i>${s.s === 'done' ? I('check', 13) : i + 1}</i></div><b>${esc(s.n)}</b><small>${s.who ? esc(nm(s.who)) : '—'}${s.s !== 'todo' && s.s !== 'done' ? ' · ' + ST[s.s] : ''}</small></div>`).join('')}</div>`;
  let body = '';
  if (ptab === 'kanban') body = kanbanCols(ts);
  if (ptab === 'list') body = `<div class="card"><div class="list">${ts.map(taskRow).join('')}</div></div>`;
  if (ptab === 'gantt') { const t0 = p.created, t1 = Math.max(p.due, S.clock, ...ts.map(t => t.done || t.due)) + W.DAY / 2, X = v => ((v - t0) / (t1 - t0) * 100).toFixed(2);
    body = `<div class="card cb gantt"><div class="gr"><span></span><div class="small mut" style="display:flex;justify-content:space-between"><span>${fday(t0)}</span><span>${fday((t0 + t1) / 2)}</span><span>${fday(t1)}</span></div></div>${ts.map(t => { const a = t.started || t.created, b = t.done || Math.max(S.clock, a + 36e5); return `<div class="gr" data-t="${t.id}" style="cursor:pointer"><span class="lbl">${av(t.assignee, 20)} ${esc(W.stageName(t))}</span><div class="gtrack"><i style="left:${X(a)}%;width:${Math.max(1.5, X(b) - X(a))}%;background:${STC[t.status]}">${t.rev ? '↩' + t.rev : ''}</i><span class="gnow" style="left:${X(S.clock)}%"></span><span class="gnow" style="left:${X(t.due)}%;background:#94a3b8;width:1px"></span></div></div>`; }).join('')}<div class="small mut">Vạch đỏ: thời điểm hiện tại · vạch xám: hạn của từng việc</div></div>`; }
  if (ptab === 'out') body = `<div class="ogrid">${ts.filter(t => t.out).map(outCard).join('') || empty('box', 'Chưa có thành phẩm', 'Thành phẩm xuất hiện khi nhân viên nộp việc')}</div>`;
  if (ptab === 'plan') body = FL.plans(p); if (ptab === 'res') body = FL.results(p);
  if (ptab === 'act') body = `<div class="card"><div class="feed">${S.feed.filter(f => f.ref && (f.ref.p === p.id || (f.ref.t && (W.T(f.ref.t) || {}).pid === p.id))).map(feedItem).join('') || empty('feed', 'Chưa có hoạt động')}</div></div>`;
  return `<div class="card phd" style="--c:${tm.color};margin-bottom:14px"><div class="phero" title="${esc(GEN.coverCredit ? GEN.coverCredit(CV(p)) : '')}">${cvi(CV(p))}<div class="phin">${ring(W.progress(p), '#fff', 64)}<div style="flex:1;min-width:220px"><div class="small mut">${p.code} · ${esc(tm.name)} · ${esc(W.TPL[p.tpl].name)}</div><h2 style="margin:2px 0;font-size:20px">${esc(p.topic)}</h2><div class="small" style="display:flex;gap:6px;align-items:center">${I('target', 14)} ${esc(p.goal)}</div></div>
   <div class="people" style="grid-template-columns:repeat(2,minmax(150px,1fr))"><div>${av(p.owner)}<span><small>Người giao</small>${esc(nm(p.owner))}</span></div><div>${av(p.lead)}<span><small>Trưởng nhóm</small>${esc(nm(p.lead))}</span></div></div>
   ${healthChip(p)}</div></div><div class="cb">${stepper}${PO ? PO.line(p, true) : ''}</div></div>
  <div class="toolbar"><div class="tabs" id="ptab">${tabs.map(([k, l]) => `<button data-k="${k}" class="${ptab === k ? 'on' : ''}">${l}</button>`).join('')}</div><span class="mut small" style="margin-left:auto">Hạn dự án: ${fdate(p.due)}</span>${BA ? BA.again(p) : ''}${S.real ? FL.projBtns(p) : ''}</div>${body}`;
}
function kanbanCols(ts) {
  const by = { new: [], doing: [], review: [], rework: [], done: [] }; ts.forEach(t => by[t.status].push(t));
  by.done.sort((a, b) => b.done - a.done);
  return `<div class="kb">${Object.entries(by).map(([s, l]) => { const N = shownN('kb-' + s, s === 'done' ? 12 : 40);
    return `<section class="col" data-key="col-${s}" data-s="${s}" style="--k:${STC[s]}" aria-label="${ST[s]}: ${l.length} việc"><header>${ST[s]}<em>${l.length}</em></header>${l.slice(0, N).map(taskCard).join('')}${moreBtn('kb-' + s, N, l.length, 40) || (l.length ? '' : '<p class="kbn">Không có việc</p>')}</section>`; }).join('')}</div>`;
}
/* ---------- one filter for list, board, calendar and workload: it lives in the address, so it survives switching view, reload and sharing ---------- */
const DEF = { tasks: () => ({ role: isBoss() ? 'all' : 'mine', f: 'open' }), kanban: () => ({}), calendar: () => ({}), workload: () => ({ f: 'open' }) };
const defOf = r => (DEF[r] || (() => ({})))(), flt = () => Q.readFilter(q, defOf(route));
const found = () => Q.queryTasks(S, flt(), ctx());
const fset = o => { const n = { ...flt(), ...o }; if ('team' in o && n.who && o.team && (PERSON[n.who] || {}).team !== o.team) n.who = ''; lists = {}; goQuiet('#/' + route + Q.writeFilter(n, defOf(route))); };
const optL = (l, v, first) => (first != null ? `<option value="">${first}</option>` : '') + l.map(([k, t]) => `<option value="${esc(k)}" ${k === v ? 'selected' : ''}>${esc(t)}</option>`).join('');
const teamOpts = v => optL(W.TEAMS.map(t => [t.id, t.short]), v, 'Tất cả nhóm'), manOpts = (ids, v, first) => optL([...new Set(v ? [v, ...ids] : ids)].filter(id => PERSON[id]).map(id => [id, (MKEY[id] || nm(id)) + ' · ' + PERSON[id].title]), v, first);
let roleMemo = null; /* who assigns and who reviews, recomputed only when the task list changes */
const givers = () => { if (!roleMemo || roleMemo.s !== S.tasks || roleMemo.n !== S.tasks.length) roleMemo = { s: S.tasks, n: S.tasks.length, by: [...new Set(S.tasks.map(t => t.creator))], rv: [...new Set(S.tasks.map(t => t.reviewer).filter(Boolean))] }; return roleMemo; };
function filterBar(cur, xls) {
  const f = flt(), d = defOf(cur), g = givers(), who = f.team ? W.members(f.team) : W.PEOPLE.filter(p => p.team), more = ['by', 'rv', 'due'].filter(k => f[k]).length + (cur !== 'tasks' && f.f !== (d.f || 'any') ? 1 : 0) + (f.s !== 'due' ? 1 : 0);
  const chip = (k, l, v) => `<button type="button" class="fchip" data-foff="${k}">${l}: <b>${esc(v)}</b>${I('x', 12)}<span class="vh">, bỏ điều kiện này</span></button>`;
  const chips = [f.q && chip('q', 'Từ khóa', f.q), f.role !== (d.role || 'all') && chip('role', 'Vai trò', Q.ROLES[f.role]), f.team && chip('team', 'Nhóm', (TEAM[f.team] || {}).short || f.team), f.who && chip('who', 'Người làm', nm(f.who)), f.by && chip('by', 'Người giao', nm(f.by)), f.rv && chip('rv', 'Người duyệt', nm(f.rv)), f.due && chip('due', 'Hạn', Q.DUES[f.due]), f.per && chip('per', 'Đã xong', f.per === 'all' ? 'trừ việc từ bản cũ' : Q.PERIODS[f.per][0]), cur !== 'tasks' && f.f !== (d.f || 'any') && chip('f', 'Trạng thái', Q.FLAGS[f.f])].filter(Boolean);
  return `<div class="fbar"><span class="sfield">${I('search')}<input class="inp" id="fq" type="search" value="${esc(f.q)}" placeholder="Mã việc, dự án, người…" aria-label="Tìm công việc"></span>
   <select class="inp" data-f="role" aria-label="Vai trò của tôi">${optL(Object.entries(Q.ROLES), f.role)}</select><select class="inp" data-f="team" aria-label="Lọc theo nhóm">${teamOpts(f.team)}</select><select class="inp" data-f="who" aria-label="Lọc theo người thực hiện">${manOpts(who.map(p => p.id), f.who, 'Mọi người làm')}</select>
   <details class="fmore" data-key="fmore"><summary class="btn">${I('list', 15)} Lọc thêm${more ? ` <b>${more}</b>` : ''}</summary><div class="card fpop"><label class="f"><span>Người giao</span><select class="inp" data-f="by">${manOpts(g.by, f.by, 'Mọi người giao')}</select></label><label class="f"><span>Người duyệt</span><select class="inp" data-f="rv">${manOpts(g.rv, f.rv, 'Mọi người duyệt')}</select></label><label class="f"><span>Hạn chót</span><select class="inp" data-f="due">${optL(Object.entries(Q.DUES), f.due, 'Mọi hạn')}</select></label>
    ${cur !== 'tasks' ? `<label class="f"><span>Trạng thái</span><select class="inp" data-f="f">${optL(Object.entries(Q.FLAGS), f.f)}</select></label>` : ''}${cur === 'tasks' || cur === 'kanban' ? `<label class="f"><span>Sắp xếp</span><select class="inp" data-f="s">${optL(Object.entries(Q.SORTS), f.s)}</select></label>` : ''}</div></details>
   <button class="btn" data-xls="${xls || cur}">${I('file', 15)} Xuất Excel</button></div>${chips.length ? `<div class="fchips">${chips.join('')}<button type="button" class="fchip clr" data-foff="*">Bỏ hết</button></div>` : ''}`;
}
function vKanban() {
  const ts = found();
  return `${taskBar('kanban')}${filterBar('kanban')}<p class="mut small fnote"><b>${ts.length}</b> việc khớp bộ lọc<span class="nomob"> · kéo thẻ sang cột khác để nhận việc, nộp, duyệt hoặc trả sửa</span></p>${kanbanCols(ts)}`;
}
function vMy() {
  const T3 = [['do', 'Tôi thực hiện'], ['rv', 'Tôi duyệt'], ['give', 'Tôi giao']], tab = T3.some(x => x[0] === q.tab) ? q.tab : 'do', c = ctx(), of = (role, f) => Q.queryTasks(S, Q.readFilter({ role, f }), c);
  const open = of(tab, 'open'), done = of(tab, 'done'), a = shownN('mo', 40), b = shownN('md', 15);
  return `<div class="toolbar"><div class="tabs" role="group" aria-label="Vai trò của tôi">${T3.map(([k, l]) => `<button data-go="#/my?tab=${k}" aria-pressed="${tab === k}" class="${tab === k ? 'on' : ''}">${l}<span>${k === tab ? open.length : of(k, 'open').length}</span></button>`).join('')}</div>
  <a class="btn sm" style="margin-left:auto" href="#/tasks?role=${tab}&f=open">${I('list', 14)} Mở trong Công việc</a></div>
  <div class="card" style="margin-bottom:14px"><div class="ch">Đang mở <span class="mut">${open.length}</span></div><div class="list">${open.slice(0, a).map(taskRow).join('') || empty('checks', 'Không có việc đang mở', 'Bạn đã xử lý hết phần việc của mình')}</div>${moreBtn('mo', a, open.length, 40)}</div>
  <div class="card"><div class="ch">Đã xong <span class="mut">${done.length}</span></div><div class="list">${done.slice(0, b).map(taskRow).join('') || empty('history', 'Chưa có việc hoàn thành')}</div>${moreBtn('md', b, done.length, 30)}</div>`;
}
/* ---------- review desk: the queue on the left, one full submission on the right ---------- */
const narrow = matchMedia('(max-width: 960px)'); narrow.addEventListener('change', () => { if (route === 'approvals') render(); });
let apAt = 0;
const reviewQueue = () => { const all = q.all === '1' && isBoss(), l = Q.match(S, Q.readFilter({ role: all ? 'all' : 'rv', f: 'review', q: q.q, team: q.team }), ctx()); return l.sort((a, b) => isLate(b) - isLate(a) || a.submitted - b.submitted || Q.byCode(a, b)); };
function vApprovals() {
  const all = q.all === '1' && isBoss(), list = reviewQueue(), N = shownN('ap', 30), nAll = isBoss() ? Q.match(S, Q.readFilter({ f: 'review' }), ctx()).length : 0, one = narrow.matches;
  let i = list.findIndex(t => t.id === q.pick); if (i < 0) i = Math.min(apAt, list.length - 1); apAt = Math.max(0, i); const cur = list[i];
  const row = t => { const on = !one && t === cur; return `<button type="button" class="apr${on ? ' on' : ''}${isLate(t) ? ' is-late' : ''}" data-key="ap-${t.id}" ${one ? `data-t="${t.id}"` : `data-pick="${t.id}" aria-current="${on}"`}>${av(t.by || t.assignee, 30)}<span class="tt"><b>${TT(t)}</b><small>${esc(nm(t.by || t.assignee))} nộp v${t.rev + 1} · chờ ${span(S.clock - t.submitted)}${all ? ' · duyệt: ' + esc(nm(t.reviewer)) : ''}</small></span><span class="apd">${dueTxt(t)}</span></button>`; };
  const none = q.q || q.team ? empty('search', 'Không có bản nào khớp bộ lọc', 'Bỏ từ khóa hoặc chọn nhóm khác') : empty('checks', 'Bạn đã duyệt hết', 'Bản nộp mới sẽ hiện ở đây');
  return `<div class="toolbar"><span class="sfield">${I('search')}<input class="inp" id="apq" type="search" value="${esc(q.q || '')}" placeholder="Tìm bản chờ duyệt…" aria-label="Tìm bản chờ duyệt"></span><select class="inp" data-apt aria-label="Lọc theo nhóm">${teamOpts(q.team || '')}</select>
   ${isBoss() ? `<div class="tabs" role="group" aria-label="Phạm vi"><button data-go="#/approvals" aria-pressed="${!all}" class="${all ? '' : 'on'}">Chờ tôi duyệt<span>${today().n.review}</span></button><button data-go="#/approvals?all=1" aria-pressed="${all}" class="${all ? 'on' : ''}">Toàn công ty<span>${nAll}</span></button></div>` : `<span class="mut small"><b>${list.length}</b> bản chờ bạn duyệt</span>`}</div>
  ${list.length ? `<div class="aps"><section class="card apl" aria-label="Danh sách chờ duyệt">${list.slice(0, Math.max(N, i + 1)).map(row).join('')}${moreBtn('ap', Math.max(N, i + 1), list.length, 30)}</section>${one ? '' : reviewPanel(cur, i, list.length)}</div>` : `<div class="card">${none}</div>`}`;
}
function reviewPanel(t, i, n) {
  const p = W.P(t.pid), nx = nextStage(t), fb = t.rev ? feedback(t) : null, can = canReview(t);
  const older = S.real ? null : fb;
  return `<section class="card rvp" data-key="rvp-${t.id}-${t.rev}" aria-label="Bản đang xem"><header><div><h2>${TT(t)}</h2><p><b>${esc(nm(t.by || t.assignee))}</b> nộp bản v${t.rev + 1} lúc ${fdate(t.submitted)} · ${dueFull(t)}</p></div><span class="mut small">${i + 1}/${n}</span><button class="btn sm" data-t="${t.id}">Chi tiết ${I('arrow', 14)}</button></header>
   <div class="rvb">${older ? `<div class="fbk" role="note"><b>${I('undo', 15)} Góp ý lần trước của ${esc(nm(fb.who))}</b><p>${richText(fb.text)}</p></div>` : ''}${outBody(t)}
    <details class="rvc"><summary>Các bước đã làm · ${t.checklist.filter(c => c.ok).length}/${t.checklist.length}</summary><ul>${t.checklist.map(c => `<li class="${c.ok ? 'ok' : ''}">${I(c.ok ? 'check' : 'x', 14)} ${esc(c.t)}</li>`).join('')}</ul></details></div>
   <footer>${can ? `<label class="vh" for="rvN">Góp ý cho người làm</label><textarea class="inp" id="rvN" data-note="${t.id}" data-draft="note-${t.id}" rows="2" placeholder="Góp ý cho ${esc(nm(t.by || t.assignee))} (bắt buộc khi yêu cầu sửa)…">${esc(DRAFT.get('note-' + t.id))}</textarea><div class="acts"><span class="mut small">${nx ? `Duyệt xong mở bước <b>${esc(nx)}</b>` : ''}</span><button class="btn bad" data-rw="${t.id}">${I('undo')} Yêu cầu sửa</button><button class="btn ok" data-ap="${t.id}" data-sub="${t.id}.${t.rev + 1}">${I('check')} Duyệt bản v${t.rev + 1}</button></div>` : `<span class="mut small">Người duyệt: ${esc(nm(t.reviewer))}</span>`}</footer></section>`;
}
/* the submitted work itself. In the simulation it is an example written by the machine, and it says so */
const outBody = t => S.real ? FL.reviewBody(t) : `<div class="outw"><span class="demo">${I('spark', 13)} Thành phẩm minh họa</span><div class="out">${GEN.gen(t)}</div></div>`;
const outKind = t => (t.k === 'plan' ? 'Kế hoạch' : t.k === 'accept' ? 'Nghiệm thu' : W.stageName(t));
function outCard(t) {
  const p = W.P(t.pid), tm = TEAM[t.team], vis = !S.real && ['thumb', 'kv', 'post'].includes(t.k), icons = { edit: 'film', record: 'film', shoot: 'film', storyboard: 'film', script: 'file', idea: 'bulb', seo: 'search', publish: 'trend', report48: 'chart', quick: 'zap', adsreport: 'trend', enroll: 'trend', livereport: 'trend', insight: 'trend', plan: 'map', accept: 'flag', code: 'code', test: 'flask', release: 'zap', media: 'coins', budget: 'coins', jd: 'users', interview: 'users', onboard: 'users', source: 'users', stream: 'zap', run: 'zap', design: 'pen', req: 'list', outline: 'list', lessons: 'bulb', landing: 'cube' };
  return `<div class="card oc" tabindex="0" data-t="${t.id}"><div class="pv" style="background:radial-gradient(120% 120% at 0% 0%,${tm.color}2e,transparent 60%),var(--panel2)">${vis ? '' : cvi(CV(p, 2), 'cvi pvbg')}${vis ? `<canvas class="thumb" width="640" height="360" data-t="${esc(p.topic)}" data-c="${tm.color}" data-v="${t.k === 'kv' ? 3 : 0}" data-img="${CV(p, t.k === 'post' ? 1 : 0)}" data-s="1"></canvas>` : `<span class="pvi" style="--c:${tm.color}">${I(icons[t.k] || 'file', 30)}</span>`}<span class="k">${esc(outKind(t))}</span></div>
   <div class="b"><b>${esc(p.topic)}</b><small>${esc(tm.short)} · ${esc(nm(t.assignee))} · bản v${t.out.rev + 1}</small><small>${stc(t.status)} ${fdate(t.out.at)}</small></div></div>`;
}
function vOutputs() {
  const team = q.team || '', ws = Q.fold(q.q).split(/\s+/).filter(Boolean), base = S.tasks.filter(t => t.out && (!team || t.team === team) && ws.every(w => Q.fold([t.code, outKind(t), W.P(t.pid).code, W.P(t.pid).topic, nm(t.assignee)].join(' ')).includes(w)));
  const kinds = new Map(); base.forEach(t => { const k = outKind(t); kinds.set(k, (kinds.get(k) || 0) + 1); }); const list = base.filter(t => !q.kind || outKind(t) === q.kind).sort((a, b) => b.out.at - a.out.at || Q.byCode(b, a)), N = shownN('ot', 24);
  return `<div class="toolbar"><span class="sfield">${I('search')}<input class="inp" id="otq" type="search" value="${esc(q.q || '')}" placeholder="Tìm thành phẩm…" aria-label="Tìm thành phẩm"></span><select class="inp" data-pf="team" aria-label="Lọc theo nhóm">${teamOpts(team)}</select><select class="inp" data-pf="kind" aria-label="Loại thành phẩm">${optL([...kinds].sort((a, b) => a[0].localeCompare(b[0], 'vi')).map(([k, n]) => [k, `${k} (${n})`]), q.kind || '', 'Mọi loại')}</select><span class="mut small"><b>${list.length}</b> thành phẩm</span></div>
  <div class="ogrid">${list.slice(0, N).map(outCard).join('') || `<div class="card" style="grid-column:1/-1">${empty('box', 'Chưa có thành phẩm phù hợp', 'Thành phẩm hiện ở đây khi nhân viên nộp việc')}</div>`}</div>${moreBtn('ot', N, list.length, 24)}`;
}
function vWorkflow() {
  return `<div class="card cb" style="margin-bottom:16px"><h3 style="margin:0 0 8px">Mô hình giao việc từ trên xuống</h3><div class="flow" style="font-size:13px"><span>${I('crown',14)} Chủ tịch / Giám đốc giao dự án</span><i>→</i><span>${I('map',14)} Trưởng nhóm lập kế hoạch, phân công</span><i>→</i><span>${I('file',14)} Nhân viên làm & nộp thành phẩm</span><i>→</i><span>${I('pen',14)} Trưởng nhóm duyệt hoặc trả sửa</span><i>→</i><span>${I('arrow',14)} Tự chuyển sang bước kế tiếp</span><i>→</i><span>${I('flag',14)} Giám đốc nghiệm thu</span><i>→</i><span>${I('chart',14)} Báo cáo kết quả</span></div>
  <p class="mut small" style="margin:10px 0 0">Mỗi công việc có 4 vai trò như Bitrix24: <b>Người giao</b>, <b>Người thực hiện</b>, <b>Người duyệt</b> và người theo dõi. Trạng thái: Chờ nhận → Đang làm → Chờ duyệt → (Cần sửa) → Hoàn thành.</p></div>
  <div class="grid g2e">${Object.entries(W.TPL).map(([k, t]) => `<div class="card cb"><h3 style="margin:0 0 4px;display:flex;gap:8px;align-items:center"><span style="color:var(--accT)">${I(TPLI[k] || 'folder', 18)}</span>${esc(t.name)}</h3><div class="small mut" style="margin-bottom:10px">Áp dụng: ${W.TEAMS.filter(x => x.tpl === k).map(x => esc(x.short)).join(', ')} · KPI: ${esc(t.kpi)}</div>
   <div class="stepper">${[{ name: 'Kế hoạch', role: 'lead' }, ...t.stages, { name: 'Nghiệm thu', role: 'owner' }].map((s, i) => `<div class="stp"><div class="n"><i>${i + 1}</i></div><b>${esc(s.name)}</b><small>${esc({ lead: 'Trưởng nhóm', owner: 'Giám đốc', bt: 'Biên tập / Sáng tạo', edit: 'Edit / Thiết kế', qtk: 'Vận hành / Phân tích', hr: 'HR', kt: 'Kế toán', hcl: 'Hành chính' }[s.role] || s.role)}${s.h ? ' · ~' + s.h + 'h' : ''}</small></div>`).join('')}</div></div>`).join('')}</div>`;
}
function personNode(id) { const p = PERSON[id], open = S.tasks.filter(t => t.assignee === id && t.status !== 'done'), dn = S.tasks.filter(t => t.assignee === id && t.status === 'done');
  return `<div class="pn" tabindex="0" data-person="${id}">${av(id, 34)}<div><b>${esc(p.name)}</b><small>${esc(p.title)}</small></div><div class="ld">${open.length ? `<b style="color:${STC.doing}">${open.length}</b> đang mở` : 'Rảnh'}<br>${dn.length} đã xong</div></div>`; }
function vOrg() {
  const team = t => `<details class="tb" ${q.team === t.id ? 'open' : ''}><summary style="--c:${t.color}"><span class="oth">${cvi(GEN.teamCover ? GEN.teamCover(t.id) : '')}</span>${personNode(t.lead)}<div><b>${esc(t.name)}</b><div class="small mut">Tầng ${t.fl} · ${W.members(t.id).length} người · ${W.teamStats(t.id).active} việc đang mở</div></div><a class="btn sm" style="margin-left:auto" data-go="#/kanban?team=${t.id}">Kanban ${I('arrow', 14)}</a></summary><div class="mem">${W.members(t.id).filter(p => p.role !== 'lead').map(p => personNode(p.id)).join('')}</div></details>`;
  return `<div class="org"><div class="orow">${personNode('ct')}</div><div class="orow">${personNode('gd')}${['ads', 'std', 'tec', 'acd'].map(k => personNode(TEAM[k].lead)).join('')}</div>
  <h3 style="margin:6px 0 0">3S Media · dưới quyền Giám đốc ${esc(nm('gd'))}</h3>${['th', 'gm', 'd2', 'kd', 'nt', 'hc'].map(k => team(TEAM[k])).join('')}<h3 style="margin:6px 0 0">Công ty thành viên · báo cáo Chủ tịch ${esc(nm('ct'))}</h3>${['ads', 'std', 'tec', 'acd'].map(k => team(TEAM[k])).join('')}${['3S Media', '3S Studio', '3S Ads', '3S Tech', '3S Group'].map(c => `<h3 style="margin:6px 0 0">${c === '3S Group' ? 'Khối chức năng tập đoàn' : c + ' · phòng ban mở rộng'}</h3>` + W.XTEAMS.filter(t => t.co === c).map(team).join('')).join('')}</div>`;
}
/* ---------- reports: the screen, the numbers you can click and the Excel file all read reportData() ---------- */
/* number and unit never part at the end of a line */
const h1 = x => x == null ? '—' : x < 1 ? Math.round(x * 60) + '\u00a0phút' : x < 48 ? (Math.round(x * 10) / 10).toLocaleString('vi-VN') + '\u00a0giờ' : (Math.round(x / 2.4) / 10).toLocaleString('vi-VN') + '\u00a0ngày';
const rateTd = (r, low) => r.pct == null ? '<td class="nd" title="Chưa có việc nào để tính">—</td>' : `<td class="${low && r.pct < low ? 'late' : ''}">${r.pct}% <small>${r.n}/${r.of}</small></td>`;
function reportData(per) {
  const from = Q.periodFrom(per, S.clock), byT = {}, byP = {}, prjT = {}; W.TEAMS.forEach(t => { byT[t.id] = []; prjT[t.id] = []; }); W.PEOPLE.forEach(p => { byP[p.id] = []; });
  const live = new Set(S.projects.filter(p => !p.archived).map(p => p.id)), here = S.tasks.filter(t => live.has(t.pid)), tasks = here.filter(t => !t.old), /* steps finished in the old copy were never measured in real time */ projects = S.projects.filter(p => !p.archived);
  tasks.forEach(t => { (byT[t.team] || []).push(t); (byP[t.assignee] || []).push(t); }); projects.forEach(p => (prjT[p.team] || []).push(p));
  return { from, taken: here.length - tasks.length, all: Q.measure(tasks, projects, from, S.clock), teams: W.TEAMS.map(t => ({ t, m: Q.measure(byT[t.id], prjT[t.id], from, S.clock) })),
    people: W.PEOPLE.map(p => ({ p, m: Q.measure(byP[p.id], [], from, S.clock) })).filter(x => x.p.team || x.m.given).sort((a, b) => b.m.done - a.m.done || (b.m.onTime.pct || 0) - (a.m.onTime.pct || 0) || a.p.name.localeCompare(b.p.name, 'vi')), projects };
}
function vReports() {
  const per = Q.PERIODS[q.per] ? q.per : '30', d = reportData(per), a = d.all, N = shownN('rp', 15), link = o => '#/tasks?' + new URLSearchParams({ role: 'all', ...o }), done = o => link({ ...o, f: 'done', ...(per === 'all' && !d.taken ? {} : { per }) }), num = (h, v, cls = '') => `<td class="${cls}"><a href="${h}">${v}</a></td>`;
  const cells = (m, o) => `${num(done(o), m.done)}${rateTd(m.completion)}${rateTd(m.onTime, 80)}${rateTd(m.firstPass)}<td>${m.avgRework == null ? '—' : m.avgRework.toFixed(2).replace('.', ',')}</td><td>${h1(m.workH)}</td><td>${h1(m.waitH)}</td>${num(link({ ...o, f: 'open' }), m.open)}${num(link({ ...o, f: 'late' }), m.late + (m.late ? ` <small>${m.overdue.pct}%</small>` : ''), m.late ? 'late' : '')}`;
  const head = `<th title="Việc hoàn thành trong kỳ">Việc xong</th><th title="Việc xong trong kỳ / (việc xong trong kỳ + việc đang mở)">Hoàn thành</th><th title="Việc xong trước hoặc đúng hạn / việc xong trong kỳ">Đúng hạn</th><th title="Việc được duyệt ngay bản đầu / việc đã duyệt">Duyệt lần đầu</th><th title="Số lần trả sửa trung bình của một việc đã xong">Lần sửa TB</th><th title="Tổng thời gian ở trạng thái Đang làm, trung bình">Xử lý TB</th><th title="Tổng thời gian chờ người duyệt, trung bình">Chờ duyệt TB</th><th>Đang mở</th><th title="Việc đang mở đã quá hạn, và tỷ lệ trên số việc đang mở">Quá hạn</th>`;
  return `<div class="toolbar"><div class="tabs" role="group" aria-label="Kỳ báo cáo">${['7', '30', '90', 'all'].map(k => `<button data-go="#/reports?per=${k}" aria-pressed="${per === k}" class="${per === k ? 'on' : ''}">${Q.PERIODS[k][0]}</button>`).join('')}</div><span class="mut small">${d.from ? `${fday(d.from)} – ` : 'Đến '}${fdate(S.clock)}</span><button class="btn" data-xls="reports" style="margin-left:auto">${I('file', 15)} Xuất Excel</button></div>
  <div class="grid g6">${statLink(done({}), 'Việc hoàn thành', a.done, `${a.projDone} dự án nghiệm thu`, STC.done, 'check')}${statCard('Đúng hạn', a.onTime.pct == null ? '—' : a.onTime.pct + '%', a.onTime.pct == null ? 'Chưa có dữ liệu' : `${a.onTime.n}/${a.onTime.of} việc`, STC.doing, 'clock')}${statCard('Duyệt ngay lần đầu', a.firstPass.pct == null ? '—' : a.firstPass.pct + '%', a.firstPass.pct == null ? 'Chưa có dữ liệu' : `${a.firstPass.n}/${a.firstPass.of} việc`, STC.review, 'pen')}${statCard('Xử lý trung bình', h1(a.workH), a.workH == null ? 'Chưa có dữ liệu' : `trên ${a.done} việc xong`, '#64748b', 'history')}${statCard('Chờ duyệt trung bình', h1(a.waitH), a.waitH == null ? 'Chưa có dữ liệu' : `trên ${a.reviewed} việc có duyệt`, '#64748b', 'user')}${statLink(link({ f: 'late' }), 'Đang quá hạn', a.late, a.overdue.pct == null ? 'Không có việc đang mở' : `${a.overdue.pct}% của ${a.open} việc đang mở`, STC.rework, 'alarm')}</div>${per === 'all' ? olderBar(true) : ''}${d.taken ? `<p class="mut small" style="margin:12px 0 0">${d.taken} việc đã xong ở bản cũ không tính vào các số liệu này, vì bản cũ không đo giờ thật.</p>` : ''}
  <div class="card rpt"><div class="ch">Theo nhóm</div><div class="tblw" tabindex="0" role="region" aria-label="Bảng theo nhóm, cuộn ngang được"><table class="dt"><thead><tr><th>Nhóm</th><th>Dự án xong</th>${head}</tr></thead><tbody>${d.teams.map(({ t, m }) => `<tr data-key="rt-${t.id}"><th scope="row"><i style="background:${t.color}"></i>${esc(t.short)}</th><td>${m.projDone}</td>${cells(m, { team: t.id })}</tr>`).join('')}</tbody><tfoot><tr><th scope="row">Toàn công ty</th><td>${a.projDone}</td>${cells(a, {})}</tr></tfoot></table></div></div>
  <div class="card rpt"><div class="ch">Theo nhân sự <span class="mut small">xếp theo số việc hoàn thành</span></div><div class="tblw" tabindex="0" role="region" aria-label="Bảng theo nhân sự, cuộn ngang được"><table class="dt"><thead><tr><th>Nhân sự</th><th>Nhóm</th>${head}</tr></thead><tbody>${d.people.slice(0, N).map(({ p, m }) => `<tr data-key="rp-${p.id}"><th scope="row"><button type="button" class="lk" data-person="${p.id}">${av(p.id, 24)} ${esc(p.name)}</button></th><td>${p.team ? esc(TEAM[p.team].short) : 'Ban lãnh đạo'}</td>${cells(m, { who: p.id })}</tr>`).join('')}</tbody></table></div>${moreBtn('rp', N, d.people.length, 50)}</div>${progReport(d)}${S.real ? kpiReport(d) : ''}`;
}
/* where every open project stands today: the step it is at, who holds it, how much is done, what is late */
const progRows = d => d.projects.filter(p => p.status !== 'done').map(p => { const ts = W.tasksOf(p.id), cur = W.T(p.cur), n = W.stagesOf(p).length, done = ts.filter(t => t.status === 'done').length; return { p, cur, pct: W.progress(p), done, of: p.kind === 'quick' ? 1 : n + 2, late: ts.filter(isLate).length, rev: ts.reduce((a, t) => a + (t.rev || 0), 0), over: p.due < S.clock, stage: p.status === 'pause' ? 'Tạm dừng' : cur ? W.stageName(cur) : W.PSTATUS[p.status], who: cur ? (cur.status === 'review' ? cur.reviewer : cur.assignee) : p.lead }; }).sort((a, b) => b.over - a.over || b.late - a.late || a.p.due - b.p.due);
function progReport(d) {
  const l = progRows(d), N = shownN('rg', 15), late = l.filter(x => x.over || x.late).length;
  return `<div class="card rpt"><div class="ch">Tiến độ dự án đang chạy <span class="mut small">${l.length ? `${l.length} dự án · ${late} có việc trễ hoặc quá hạn` : ''}</span></div>${l.length ? `<div class="tblw" tabindex="0" role="region" aria-label="Bảng tiến độ dự án, cuộn ngang được"><table class="dt"><thead><tr><th>Dự án</th><th>Nhóm</th><th>Đang ở bước</th><th>Người đang giữ</th><th title="Số bước đã xong / tổng số bước, gồm lập kế hoạch và nghiệm thu">Bước xong</th><th>Tiến độ</th><th>Việc trễ</th><th>Lần sửa</th><th>Hạn dự án</th></tr></thead><tbody>${l.slice(0, N).map(x => `<tr data-key="rg-${x.p.id}"><th scope="row"><a href="#/project/${x.p.id}">${esc(x.p.code)} · ${esc(x.p.topic)}</a></th><td>${esc(TEAM[x.p.team].short)}</td><td>${esc(x.stage)}</td><td>${esc(nm(x.who))}</td><td>${x.done}/${x.of}</td><td><span class="rgb"><i class="bar"><i style="width:${x.pct}%"></i></i>${x.pct}%</span></td><td class="${x.late ? 'late' : ''}">${x.late}</td><td>${x.rev}</td><td class="${x.over ? 'late' : ''}">${fdate(x.p.due)}</td></tr>`).join('')}</tbody></table></div>${moreBtn('rg', N, l.length, 50)}` : empty('folder', 'Không có dự án đang chạy')}</div>`;
}
/* the server sends finished projects of the last 120 days; older ones come when asked for, and the page never hides that they exist */
function olderBar(now) { if (!RW || !RW.older || RW.mode !== 'on') return ''; if (now && !RW.old && RW.net) setTimeout(() => RW.loadOld()); return `<p class="mut small oldb" role="status">${!RW.net && (RW.old || now) ? 'Mất kết nối, chưa tải được các dự án cũ hơn 120 ngày.' : RW.old || now ? 'Đang tải các dự án cũ hơn 120 ngày…' : `Còn ${RW.older} dự án xong đã quá 120 ngày chưa hiện ở đây. <button type="button" class="btn sm" data-older>Tải tất cả</button>`}</p>`; }
/* measured results of real projects, metric by metric, never folded into one invented percentage */
const kpiRows = d => d.projects.filter(p => (p.kpis || []).length && (d.from == null || p.status !== 'done' || p.done > d.from)).flatMap(p => p.kpis.map(k => ({ p, k, s: Q.metricState(k, S.clock) })));
function kpiReport(d) {
  const l = kpiRows(d), N = shownN('rk', 30), n = s => l.filter(x => x.s === s).length;
  return `<div class="card rpt"><div class="ch">Kết quả theo chỉ số <span class="mut small">${l.length ? `${n('hit')} đạt · ${n('miss')} chưa đạt · ${n('wait')} chờ đo · ${n('none')} chưa có dữ liệu` : ''}</span></div>${l.length ? `<div class="tblw" tabindex="0" role="region" aria-label="Bảng chỉ số, cuộn ngang được"><table class="dt"><thead><tr><th>Dự án</th><th>Chỉ số</th><th>Mục tiêu</th><th>Thực tế</th><th>Đánh giá</th><th>Nguồn</th><th>Lúc đo</th></tr></thead><tbody>${l.slice(0, N).map(({ p, k, s }) => `<tr data-key="rk-${p.id}-${k.id}"><th scope="row"><a href="#/project/${p.id}?tab=res">${esc(p.code)} · ${esc(p.topic)}</a></th><td>${esc(k.name)}</td><td>${k.target == null ? '—' : (k.dir === 'max' ? '≤ ' : '≥ ') + FL.num(k.target) + ' ' + esc(k.unit || '')}</td><td>${k.actual == null ? '—' : FL.num(k.actual) + ' ' + esc(k.unit || '')}</td><td><span class="dcs ${{ hit: 'ok', miss: 'bad', wait: 'wait' }[s] || ''}">${Q.METRIC[s]}</span></td><td>${esc(k.source || '')}</td><td>${k.measuredAt ? fdate(k.measuredAt) : s === 'wait' ? 'từ ' + fdate(k.dueAt) : ''}</td></tr>`).join('')}</tbody></table></div>${moreBtn('rk', N, l.length, 50)}` : empty('target', 'Chưa có chỉ số nào', 'Đặt chỉ số khi giao dự án, ghi số liệu ở bước báo cáo hoặc trong tab Kết quả của dự án')}</div>`;
}

/* ---------- staff directory: the company edits names and titles itself (also shown in the 3D office) ---------- */
let pedit = '', pq = '';
const canPpl = () => RW ? !!RW.canPeople && RW.canPeople() : W.canPeople(me());
const pplList = () => { const k = vfold(q.q != null ? q.q : pq).trim().split(/\s+/).filter(Boolean); return W.PEOPLE.filter(p => (!q.team || p.team === q.team || (q.team === 'bld' && !p.team)) && k.every(w => (vfold(p.name + ' ' + p.title + ' ' + (p.team ? TEAM[p.team].name + ' ' + TEAM[p.team].short : 'ban lãnh đạo')) + ' ' + p.id).includes(w))); };
function vPeople() {
  const l = pplList(), own = Object.keys(S.names || {}).length, ed = canPpl(), nOpen = {}, hr = !!RW && RW.space === 'ops';
  S.tasks.forEach(t => { if (t.status !== 'done') nOpen[t.assignee] = (nOpen[t.assignee] || 0) + 1; });
  const row = p => { const c = (S.names || {})[p.id], b = W.BASE[p.id], tm = p.team && TEAM[p.team];
    const cell = pedit === p.id ? `<td colspan="2"><div class="pedi"><input class="inp" id="peN" maxlength="40" value="${esc(p.name)}" aria-label="Họ tên"><input class="inp" id="peT" maxlength="60" value="${esc(p.title)}" aria-label="Chức vụ">${hr ? `<input class="inp" id="peH" inputmode="decimal" maxlength="5" style="width:86px" value="${RW.caps[p.id] ?? ''}" placeholder="giờ/tuần" aria-label="Giờ làm mỗi tuần, để trống nếu chưa biết">` : ''}<button class="btn pri sm" data-psave="${p.id}">${I('check', 14)} Lưu</button><button class="btn sm" data-pcancel>Huỷ</button>${c ? `<button class="btn sm" data-preset="${p.id}" title="Trở lại ${esc(b[0])} · ${esc(b[1])}">Tên gốc</button>` : ''}</div></td>`
      : `<td><div class="pnm" tabindex="0" data-person="${p.id}">${av(p.id, 30)}<b>${esc(p.name)}</b>${c ? '<span class="chip" title="Đã sửa so với tên gốc">đã sửa</span>' : ''}</div></td><td>${esc(p.title)}</td>`;
    return `<tr><td class="code2">${p.id}</td>${cell}<td>${tm ? `<span class="code" style="--c:${tm.color}">${esc(tm.short)}</span>` : 'Ban lãnh đạo'}</td><td class="nomob">T${tm ? tm.fl : p.id === 'ct' ? 17 : 16}</td><td class="nomob">${nOpen[p.id] || 0}</td>${hr ? `<td class="nomob">${RW.caps[p.id] ?? '<span class="mut">chưa khai</span>'}</td>` : ''}<td>${ed && pedit !== p.id ? `<button class="btn sm" data-pedit="${p.id}" aria-label="Sửa ${esc(p.name)}">Sửa</button>` : ''}</td></tr>`; };
  return `<div class="toolbar"><span class="sfield">${I('search')}<input class="inp" id="pplQ" type="search" placeholder="Tìm tên, chức vụ, phòng, mã…" aria-label="Tìm nhân sự" value="${esc(q.q != null ? q.q : pq)}" style="width:260px"></span>
   <select class="inp" id="pplT" aria-label="Lọc theo phòng"><option value="">Mọi phòng ban</option><option value="bld" ${q.team === 'bld' ? 'selected' : ''}>Ban lãnh đạo</option>${W.TEAMS.map(t => `<option value="${t.id}" ${q.team === t.id ? 'selected' : ''}>${esc(t.name)}</option>`).join('')}</select>
   <span class="mut small">${l.length} / ${W.PEOPLE.length} người${own ? ` · ${own} người đã sửa` : ''}</span>
   <button class="btn sm" data-xls="people" style="margin-left:auto">${I('file', 14)} Xuất Excel</button>${AC && RW.admin ? `<a class="btn sm" href="#/accounts">${I('user', 14)} Tài khoản</a>` : ''}${ed ? `<button class="btn pri sm" data-ppaste>${I('users', 14)} Dán từ Excel</button>` : ''}</div>
  ${ed ? '' : `<p class="mut small" style="margin:0 0 12px">${RW && RW.space === 'trial' ? 'Vùng thử chỉ đọc danh bạ.' : 'Chỉ Chủ tịch, Giám đốc và Trưởng phòng HCNS sửa được danh bạ.'}</p>`}
  <div class="card" style="overflow:auto"><table class="dt ppl"><thead><tr><th>Mã</th><th>Họ tên</th><th>Chức vụ</th><th>Phòng</th><th class="nomob">Tầng</th><th class="nomob">Việc mở</th>${hr ? '<th class="nomob">Giờ/tuần</th>' : ''}<th></th></tr></thead><tbody>${l.map(row).join('')}</tbody></table>${l.length ? '' : empty('user', 'Không tìm thấy ai phù hợp', 'Thử gõ ít chữ hơn hoặc chọn mọi phòng ban')}</div>`;
}
/* apply here at once, then queue on the company server; 60 people per action */
async function savePeople(list) {
  if (!canPpl()) return toast('Chỉ Chủ tịch, Giám đốc và Trưởng phòng HCNS sửa được danh bạ', 'user');
  if (RW) { const r = await RW.people(list); if (r.error) return toast(esc(FL.errText(r)), 'alarm'); return toast(list.length === 1 ? `Đã lưu <b>${esc(W.nm(list[0][0]))}</b>` : `Đã lưu ${list.length} người`, 'check'); }
  const parts = []; for (let i = 0; i < list.length; i += 60) parts.push(list.slice(i, i + 60));
  parts.forEach(l => W.applyAction({ op: 'people', who: me(), list: l })); persist(); render();
  if (shared()) { for (const l of parts) { const j = await remote('people', { list: l }); if (!j.ok) return; }
    /* a computer still running an older version may be the one that writes the company copy: check that the names arrived */
    setTimeout(async () => { await Sync.pull(); S = W.S; const ok = list.every(([id, n]) => W.PERSON[id].name === (W.cleanText(n, 40) || W.BASE[id][0])); if (!ok) { toast('Tên mới chưa vào dữ liệu chung. Có máy đang mở bản cũ: tải lại trang trên các máy rồi lưu lại', 'alarm'); refresh(); } }, 25000); }
  toast(list.length === 1 ? `Đã lưu <b>${esc(W.nm(list[0][0]))}</b>` : `Đã lưu ${list.length} người`, 'check');
}
/* rows copied from Excel or Google Sheets: "mã, tên, chức vụ", or "tên, chức vụ" in order when a department is chosen */
function parsePeople(txt, team) {
  const out = [], bad = [], rows = txt.split(/\r?\n/).map((ln, i) => ({ i: i + 1, c: ln.split(/\t|;/).map(x => x.trim()) })).filter(r => r.c.some(Boolean));
  if (rows[0] && /^(ma|ma nv|ma nhan su|ho ten|ho va ten|ten|stt)$/.test(vfold(rows[0].c[0]))) rows.shift();
  if (rows.length && rows.every(r => /^\d+[.)]?$/.test(r.c[0]))) rows.forEach(r => r.c.shift()); /* a leading "STT" column */
  /* one valid code anywhere means the first column holds codes: a mistyped code is skipped, never taken for a name */
  const coded = !team || rows.some(r => W.PERSON[(r.c[0] || '').toLowerCase()]), seq = coded ? [] : W.members(team);
  rows.forEach((r, k) => { const c = r.c, id = (c[0] || '').toLowerCase();
    if (coded) { if (W.PERSON[id] && c[1]) out.push([id, c[1], c[2] || W.PERSON[id].title]); else bad.push(r.i); }
    else if (c[0] && seq[k]) out.push([seq[k].id, c[0], c[1] || seq[k].title]); else bad.push(r.i); });
  const chg = out.filter(([id, n, t]) => W.cleanText(n, 40) !== W.PERSON[id].name || W.cleanText(t, 60) !== W.PERSON[id].title);
  return { out, bad, chg };
}
function pasteModal() {
  lastFocus = document.activeElement; $('#modal').classList.remove('pal');
  $('#modal').innerHTML = `<div class="mh"><h2>${I('users', 18)} Dán danh sách từ Excel</h2><button class="icon-btn" style="margin-left:auto" data-x aria-label="Đóng (Esc)">${I('x', 18)}</button></div><div class="mb">
   <ol class="small mut" style="margin:0;padding-left:18px"><li>Bấm <b>Xuất Excel</b>, sửa cột Họ tên và Chức vụ trong tệp đó.</li><li>Chép ba cột <b>Mã, Họ tên, Chức vụ</b> rồi dán vào ô dưới.</li></ol>
   <div class="fld"><label for="ppT">Danh sách của bạn không có cột Mã?</label><select class="inp" id="ppT"><option value="">Có cột Mã</option>${W.TEAMS.map(t => `<option value="${t.id}" ${q.team === t.id ? 'selected' : ''}>Điền lần lượt vào ${esc(t.name)} (${W.members(t.id).length} chỗ)</option>`).join('')}</select></div>
   <div class="fld"><label for="ppI">Danh sách</label><textarea class="inp" id="ppI" rows="8" style="height:170px;padding:10px 12px;resize:vertical" placeholder="cs-0\tNguyễn Thu An\tTrưởng phòng CSKH"></textarea></div>
   <div id="ppO" class="small" aria-live="polite"></div>
   <div class="acts" style="justify-content:flex-end"><button class="btn" data-x>Huỷ</button><button class="btn pri" id="ppG" disabled>${I('check')} Lưu</button></div></div>`;
  $('#modal').classList.add('on'); $('#scrim').classList.add('on'); setTimeout(() => $('#ppI').focus(), 50); let r = null;
  const up = () => { r = parsePeople($('#ppI').value, $('#ppT').value); const has = $('#ppI').value.trim();
    $('#ppO').innerHTML = !has ? '' : `<p style="margin:0 0 6px"><b>${r.chg.length}</b> người sẽ đổi${r.out.length - r.chg.length ? `, ${r.out.length - r.chg.length} người giữ nguyên` : ''}${r.bad.length ? `. <span class="late">Bỏ qua dòng ${r.bad.slice(0, 8).join(', ')}${r.bad.length > 8 ? '…' : ''}: không có mã đúng hoặc thiếu tên</span>` : ''}</p>` + (r.chg.length ? `<table class="dt"><tbody>${r.chg.slice(0, 6).map(([id, n, t]) => `<tr><td class="code2">${id}</td><td>${esc(W.PERSON[id].name)} → <b>${esc(W.cleanText(n, 40))}</b></td><td>${esc(W.cleanText(t, 60))}</td></tr>`).join('')}</tbody></table>${r.chg.length > 6 ? `<p class="mut" style="margin:4px 0 0">và ${r.chg.length - 6} người nữa</p>` : ''}` : '');
    $('#ppG').disabled = !r.chg.length; $('#ppG').innerHTML = `${I('check')} Lưu${r.chg.length ? ' ' + r.chg.length + ' người' : ''}`; };
  $('#ppI').addEventListener('input', up); $('#ppT').addEventListener('change', up); $('#ppG').addEventListener('click', () => { const l = r && r.chg; if (!l || !l.length) return; closeAll(); savePeople(l); });
}
view.addEventListener('click', e => {
  const g = s => e.target.closest(s); let b;
  if ((b = g('[data-pedit]'))) { pedit = b.dataset.pedit; render(); const i = $('#peN'); if (i) { i.focus(); i.select(); } }
  else if (g('[data-pcancel]')) { pedit = ''; render(); }
  else if ((b = g('[data-psave]'))) { const l = [[b.dataset.psave, $('#peN').value, $('#peT').value, ...($('#peH') ? [$('#peH').value.trim().replace(',', '.')] : [])]]; pedit = ''; savePeople(l); }
  else if ((b = g('[data-preset]'))) { const id = b.dataset.preset; pedit = ''; savePeople([[id, ...W.BASE[id]]]); }
  else if (g('[data-ppaste]')) pasteModal();
});
view.addEventListener('keydown', e => { if (!e.target.closest || !e.target.closest('.pedi') || e.target.tagName !== 'INPUT') return;
  if (e.key === 'Enter' && !e.isComposing && e.keyCode !== 229) { e.preventDefault(); view.querySelector('[data-psave]').click(); } else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); pedit = ''; render(); } });

/* ---------- @mentions: "@Tên" (or "@Tên (Nhóm)" when two people share a name) notifies that person ---------- */
let MKEY, MORDER; const mkeys = () => { MKEY = (() => { const cnt = {}; W.PEOPLE.forEach(p => cnt[p.name] = (cnt[p.name] || 0) + 1);
  return Object.fromEntries(W.PEOPLE.map(p => [p.id, cnt[p.name] > 1 ? `${p.name} (${p.team ? TEAM[p.team].short : p.title})` : p.name])); })();
MORDER = W.PEOPLE.map(p => p.id).sort((a, b) => MKEY[b].length - MKEY[a].length); }; mkeys();
const LETTER = /[\p{L}\p{N}]/u;
/* returns [{id, i, n}] for each @mention, longest names first so "@Minh Khôi" is not read as "@Minh" */
function mentionsIn(text) { const s = String(text || ''), used = new Array(s.length).fill(false), out = [];
  MORDER.forEach(id => { const tok = '@' + MKEY[id]; let i = s.indexOf(tok);
    while (i >= 0) { const end = i + tok.length; if (!used[i] && !LETTER.test(s[end] || '')) { for (let k = i; k < end; k++) used[k] = true; out.push({ id, i, n: tok.length }); } i = s.indexOf(tok, i + 1); } });
  return out.sort((a, b) => a.i - b.i); }
const mentionsMe = text => mentionsIn(text).some(m => m.id === me());
/* escaped comment text with mentions highlighted */
function richText(text) { const s = String(text || ''), ms = mentionsIn(s); let out = '', at = 0;
  ms.forEach(m => { out += esc(s.slice(at, m.i)) + `<b class="mtn${m.id === me() ? ' self' : ''}" data-person="${m.id}">${esc(s.slice(m.i, m.i + m.n))}</b>`; at = m.i + m.n; });
  return out + esc(s.slice(at)); }
/* autocomplete under the comment box */
let mx = { on: false, from: 0, sel: 0, list: [] };
function mentionMenu(el) { const inp = el || $('#cmtI'), box = inp && inp.parentElement.querySelector('.mtnl'); if (!inp || !box) return; mx.inp = inp; mx.box = box;
  const v = inp.value, cur = inp.selectionStart, at = v.lastIndexOf('@', cur - 1);
  const qy = at >= 0 && (at === 0 || /\s/.test(v[at - 1])) ? v.slice(at + 1, cur) : null;
  if (qy === null || qy.length > 24 || /\n/.test(qy)) { box.hidden = true; mx.on = false; inp.setAttribute('aria-expanded', 'false'); return; }
  const k = qy.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd');
  const fold = x => x.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd');
  mx = { inp, box, on: true, from: at, sel: 0, list: W.PEOPLE.filter(p => p.id !== me()).map(p => { const n = fold(MKEY[p.id]), r = n.startsWith(k) ? 0 : n.split(/\s+/).some(w => w.startsWith(k)) ? 1 : fold(p.title).includes(k) ? 2 : 9; return [r, p]; })
    .filter(x => x[0] < 9).sort((a, b) => a[0] - b[0]).slice(0, 6).map(x => x[1]) };
  if (!mx.list.length) { box.hidden = true; mx.on = false; inp.setAttribute('aria-expanded', 'false'); return; }
  mentionPaint(); const was = box.hidden; box.hidden = false; inp.setAttribute('aria-expanded', 'true'); if (was) box.scrollIntoView({ block: 'nearest' }); }
function mentionPaint() { mx.box.innerHTML = mx.list.map((p, i) => `<div class="mo${i === mx.sel ? ' on' : ''}" role="option" id="mo${i}" aria-selected="${i === mx.sel}" data-mo="${i}">${av(p.id, 24)}<span><b>${esc(MKEY[p.id])}</b><small>${esc(p.title)}</small></span></div>`).join('');
  mx.inp.setAttribute('aria-activedescendant', 'mo' + mx.sel); }
function mentionPick(i) { const p = mx.list[i], inp = mx.inp; if (!p || !inp) return; const v = inp.value, cur = inp.selectionStart, ins = '@' + MKEY[p.id] + ' ';
  inp.value = v.slice(0, mx.from) + ins + v.slice(cur); const pos = mx.from + ins.length; inp.focus(); inp.setSelectionRange(pos, pos); mx.box.hidden = true; mx.on = false; inp.setAttribute('aria-expanded', 'false'); }
/* ---------- Excel export: a minimal .xlsx (stored zip, inline strings), no library needed ---------- */
const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
const crc32 = b => { let c = 0xFFFFFFFF; for (let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
function zipStore(files) { const enc = new TextEncoder(), parts = [], cen = []; let off = 0;
  const u16 = n => [n & 255, (n >>> 8) & 255], u32 = n => [n & 255, (n >>> 8) & 255, (n >>> 16) & 255, (n >>> 24) & 255];
  files.forEach(([name, text]) => { const nb = enc.encode(name), db = enc.encode(text), c = crc32(db);
    const head = [...u32(0x04034b50), ...u16(20), ...u16(0x0800), ...u16(0), ...u16(0), ...u16(0x21), ...u32(c), ...u32(db.length), ...u32(db.length), ...u16(nb.length), ...u16(0)];
    parts.push(new Uint8Array(head), nb, db);
    cen.push(new Uint8Array([...u32(0x02014b50), ...u16(20), ...u16(20), ...u16(0x0800), ...u16(0), ...u16(0), ...u16(0x21), ...u32(c), ...u32(db.length), ...u32(db.length), ...u16(nb.length), ...u16(0), ...u16(0), ...u16(0), ...u16(0), ...u32(0), ...u32(off)]), nb);
    off += head.length + nb.length + db.length; });
  const cs = cen.reduce((a, b) => a + b.length, 0);
  return new Blob([...parts, ...cen, new Uint8Array([...u32(0x06054b50), ...u16(0), ...u16(0), ...u16(files.length), ...u16(files.length), ...u32(cs), ...u32(off), ...u16(0)])], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }); }
const xe = v => String(v).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '');
const colL = i => { let s = ''; i++; while (i) { const m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = (i - 1 - m) / 26; } return s; };
/* sheets: [{name, rows:[[...]]}] — first row is the header (bold, frozen) */
function xlsx(filename, sheets) {
  const sheetXml = rows => `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>`
    + `<cols>${rows[0].map((_, c) => `<col min="${c + 1}" max="${c + 1}" width="${Math.min(60, Math.max(8, ...rows.slice(0, 200).map(r => String(r[c] ?? '').length + 2)))}" customWidth="1"/>`).join('')}</cols><sheetData>`
    + rows.map((r, ri) => `<row r="${ri + 1}">${r.map((v, ci) => { const ref = colL(ci) + (ri + 1), st = ri ? '' : ' s="1"';
      return typeof v === 'number' && isFinite(v) ? `<c r="${ref}"${st}><v>${v}</v></c>` : `<c r="${ref}" t="inlineStr"${st}><is><t xml:space="preserve">${xe(v ?? '')}</t></is></c>`; }).join('')}</row>`).join('') + `</sheetData></worksheet>`;
  const files = [['[Content_Types].xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${sheets.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}</Types>`],
    ['_rels/.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`],
    ['xl/workbook.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>${sheets.map((s, i) => `<sheet name="${xe(s.name.replace(/[\\/?*[\]:]/g, ' ').slice(0, 31))}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets></workbook>`],
    ['xl/_rels/workbook.xml.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${sheets.map((_, i) => `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}<Relationship Id="rId${sheets.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`],
    ['xl/styles.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF27356B"/><bgColor indexed="64"/></patternFill></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="2"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/></cellXfs></styleSheet>`],
    ...sheets.map((s, i) => [`xl/worksheets/sheet${i + 1}.xml`, sheetXml(s.rows)])];
  const a = document.createElement('a'); a.href = URL.createObjectURL(zipStore(files)); a.download = filename; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
  toast(`Đã xuất <b>${esc(filename)}</b>`, 'file'); }
const fstamp = () => { const d = vn(S.clock); return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`; };
const taskRows = ts => [['Mã việc', 'Bước', 'Dự án', 'Nhóm', 'Người thực hiện', 'Người duyệt', 'Trạng thái', 'Tiến độ (%)', 'Hạn', 'Hoàn thành', 'Đúng hạn', 'Số lần sửa'],
  ...ts.map(t => [t.code, W.stageName(t), W.P(t.pid).code + ' · ' + W.P(t.pid).topic, TEAM[t.team].short, nm(t.assignee), nm(t.reviewer), ST[t.status], Math.round(t.status === 'done' ? 100 : t.progress || 0), fdate(t.due).replace(' ', '/' + vn(t.due).getUTCFullYear() + ' '), t.status === 'done' ? fdate(t.done) : '', t.status === 'done' ? (t.done <= t.due ? 'Có' : 'Trễ') : (isLate(t) ? 'Đang trễ' : ''), t.rev || 0])];

function exportXls(kind) {
  const none = '', pc = r => r.pct == null ? none : r.pct, r1 = x => x == null ? none : Math.round(x * 100) / 100;
  if (kind === 'tasks' || kind === 'kanban' || kind === 'calendar') return xlsx(`3S-Work-Cong-viec-${fstamp()}.xlsx`, [{ name: 'Công việc', rows: taskRows(found()) }]);
  if (kind === 'posts') return xlsx(`3S-Lich-dang-kenh-${fstamp()}.xlsx`, [{ name: 'Lịch đăng', rows: PO.rows() }]);
  if (kind === 'workload') { const rows = [['Nhóm', 'Nhân sự', 'Chức danh', 'Việc đang mở', 'Đang làm', 'Cần sửa', 'Chờ nhận', 'Đã nộp chờ duyệt', 'Phải duyệt', 'Đang trễ', 'Đánh giá', ...(S.real ? ['Đánh giá theo', 'Giờ còn lại', 'Giờ cần trong 7 ngày', 'Giờ làm mỗi tuần', 'Việc chưa ước tính giờ'] : [])]];
    loadData().groups.forEach(g => g.rows.forEach(r => rows.push([g.name, r.p.name, r.p.title, r.n, r.c.doing, r.c.rework, r.c.new, r.c.review, r.rv, r.late, r.lv[1], ...(S.real ? [r.m.byHours ? 'Số giờ' : 'Số việc', r1(r.m.left), r1(r.m.week), r.m.cap ?? none, r.m.blank] : [])])));
    return xlsx(`3S-Work-Khoi-luong-${fstamp()}.xlsx`, [{ name: 'Khối lượng việc', rows }]); }
  if (kind === 'people') return xlsx(`3S-Danh-ba-nhan-su-${fstamp()}.xlsx`, [{ name: 'Nhân sự', rows: [['Mã', 'Họ tên', 'Chức vụ', 'Phòng', 'Công ty', 'Tầng'], ...pplList().map(p => [p.id, p.name, p.title, p.team ? TEAM[p.team].name : 'Ban lãnh đạo', p.team ? TEAM[p.team].co : p.id === 'ct' ? '3S Group' : '3S Media', p.team ? TEAM[p.team].fl : p.id === 'ct' ? 17 : 16])] }]);
  if (kind === 'reports') { const per = Q.PERIODS[q.per] ? q.per : '30', d = reportData(per), H = ['Việc hoàn thành', 'Hoàn thành (%)', 'Đúng hạn (%)', 'Đúng hạn: số việc', 'Duyệt lần đầu (%)', 'TB lần sửa', 'Xử lý TB (giờ)', 'Chờ duyệt TB (giờ)', 'Việc đang mở', 'Quá hạn', 'Quá hạn (%)'], row = m => [m.done, pc(m.completion), pc(m.onTime), m.onTime.n, pc(m.firstPass), r1(m.avgRework), r1(m.workH), r1(m.waitH), m.open, m.late, pc(m.overdue)], prog = new Map(progRows(d).map(x => [x.p.id, x]));
    const teams = [['Nhóm', 'Dự án hoàn thành', ...H], ...d.teams.map(({ t, m }) => [t.name, m.projDone, ...row(m)]), ['Toàn công ty', d.all.projDone, ...row(d.all)]], ppl = [['Nhân sự', 'Chức danh', 'Nhóm', ...H], ...d.people.map(({ p, m }) => [p.name, p.title, p.team ? TEAM[p.team].short : 'Ban lãnh đạo', ...row(m)])];
    const prj = [['Mã dự án', 'Chủ đề', 'Nhóm', 'Trạng thái', 'Người giao', 'Trưởng nhóm', 'Ngày giao', 'Hạn', 'Nghiệm thu', 'Tiến độ (%)', 'Đang ở bước', 'Việc trễ', 'Lần sửa', ...(S.real ? ['Chỉ số'] : ['KPI đạt (%)', 'Nguồn KPI'])], ...d.projects.map(p => [p.code, p.topic, TEAM[p.team].short, W.PSTATUS[p.status], nm(p.owner), nm(p.lead), fday(p.created), fday(p.due), p.done ? fday(p.done) : '', W.progress(p), (prog.get(p.id) || {}).stage || '', (prog.get(p.id) || { late: 0 }).late, W.tasksOf(p.id).reduce((a, t) => a + (t.rev || 0), 0), ...(S.real ? [FL.kpiLine(p)] : [p.result && p.result.kpi != null ? p.result.kpi : none, p.result && p.result.kpi != null ? 'Mô phỏng' : ''])])];
    const kpis = S.real ? [{ name: 'Chỉ số', rows: [['Mã dự án', 'Dự án', 'Chỉ số', 'Đơn vị', 'Mục tiêu', 'Đạt khi', 'Thực tế', 'Đánh giá', 'Nguồn', 'Lúc đo'], ...kpiRows(d).map(({ p, k, s }) => [p.code, p.topic, k.name, k.unit || '', k.target ?? none, k.dir === 'max' ? 'không quá' : 'từ mục tiêu trở lên', k.actual ?? none, Q.METRIC[s], k.source || '', k.measuredAt ? fdate(k.measuredAt) : ''])] }] : [];
    const info = [['Mục', 'Nội dung'], ['Kỳ báo cáo', Q.PERIODS[per][0]], ['Đến', fdate(S.clock)], ['Nguồn', srcInfo().t], ['Hoàn thành', 'Việc xong trong kỳ / (việc xong trong kỳ + việc đang mở)'], ['Đúng hạn', 'Việc xong trước hoặc đúng hạn / việc xong trong kỳ'], ...(d.taken ? [['Việc từ bản cũ', `${d.taken} việc đã xong ở bản cũ không tính vào số liệu, vì bản cũ không đo giờ thật`]] : []), ['Quá hạn', 'Việc đang mở đã quá hạn / việc đang mở'], ['Duyệt lần đầu', 'Việc được duyệt ngay bản đầu / việc đã duyệt trong kỳ'], ['Xử lý TB', 'Tổng thời gian ở trạng thái Đang làm, trung bình mỗi việc xong'], ['Chờ duyệt TB', 'Tổng thời gian chờ người duyệt, trung bình mỗi việc có duyệt'], ['Ô để trống', 'Chưa có dữ liệu để tính, khác với số 0']];
    return xlsx(`3S-Work-Bao-cao-${fstamp()}.xlsx`, [{ name: 'Theo nhóm', rows: teams }, { name: 'Theo nhân sự', rows: ppl }, { name: 'Dự án', rows: prj }, ...kpis, { name: 'Tất cả công việc', rows: taskRows(Q.queryTasks(S, Q.readFilter({}), ctx())) }, { name: 'Cách tính', rows: info }]); }
}

/* ---------- Bitrix-style task bar: view switcher, counters, create ---------- */
const vfold = Q.fold;
function taskBar(cur) {
  const c = ctx(), cnt = h => Q.match(S, Q.readFilter(Object.fromEntries(new URLSearchParams(h.split('?')[1]))), c).length, unread = myNotes().filter(f => f.id > lastRead()).length, role = isBoss() ? 'all' : 'mine';
  const V = [['tasks', 'list', 'Danh sách'], ['kanban', 'kanban', 'Kanban'], ['calendar', 'clock', 'Hạn chót'], ['workload', 'users', 'Khối lượng']], keep = Q.writeFilter(flt(), {}, true);
  const C = [[`#/tasks?role=${role}&f=late`, 'Quá hạn', 'r'], ['#/tasks?role=rv&f=review', 'Chờ tôi duyệt', 'y', '#/approvals'], ['#/tasks?role=do&f=rework', 'Cần sửa', 'r'], ['#/tasks?role=do&f=doing', 'Tôi đang làm', 'b']];
  return `<div class="tbar card"><div class="tbv" role="group" aria-label="Kiểu xem công việc">${V.map(([r, ic, l]) => `<button aria-pressed="${cur === r}" class="${cur === r ? 'on' : ''}" data-go="#/${r}${keep}">${I(ic, 15)}<span>${l}</span></button>`).join('')}</div>
   <div class="tbc" role="group" aria-label="Bộ đếm công việc">${C.map(([h, l, k, to]) => { const n = cnt(h); return `<button class="cnt${n ? ' c-' + k : ''}" data-go="${to || h}"><b>${n}</b>${l}</button>`; }).join('')}<button class="cnt${unread ? ' c-g' : ''}" data-bell><b>${unread}</b>Tin mới</button></div>
   <button class="btn pri sm tbn" data-click="newB" ${$('#newB').disabled ? 'disabled title="Chỉ Chủ tịch hoặc Giám đốc giao dự án"' : ''}>${I('plus', 14)} Giao dự án</button></div>`;
}

/* ---------- workflow steps of one task, top to bottom ---------- */
function taskSteps(t) {
  const sub = t.status === 'review' || t.status === 'done', cl = t.checklist, first = cl.findIndex(c => !c.ok && c.must !== false), lastDoing = t.hist ? [...t.hist].reverse().find(h => h.s === 'doing') : { at: t.status === 'doing' ? t.since : t.started };
  const s = [{ k: 'give', n: 'Giao việc', who: t.creator, at: t.created, s: 'done' },
    { k: 'start', n: t.rev ? `Nhận lại để sửa (lần ${t.rev})` : 'Nhận việc', who: t.assignee, at: lastDoing && lastDoing.at, s: t.status === 'new' || t.status === 'rework' ? 'cur' : 'done' },
    ...cl.map((c, i) => ({ k: 'ck', i, n: c.t, who: t.assignee, s: c.ok || sub ? 'done' : t.status === 'doing' && i === first ? 'cur' : 'todo' })),
    { k: 'submit', n: t.k === 'accept' ? 'Ký nghiệm thu' : 'Nộp thành phẩm', who: t.assignee, at: sub ? t.submitted : null, s: sub ? 'done' : t.status === 'doing' && first < 0 ? 'cur' : 'todo' }];
  if (t.reviewer) s.push({ k: 'review', n: 'Duyệt thành phẩm', who: t.reviewer, s: t.status === 'done' ? 'done' : t.status === 'review' ? 'cur' : 'todo' });
  s.push({ k: 'done', n: t.k === 'accept' ? 'Dự án hoàn thành' : 'Hoàn thành · tự chuyển bước tiếp theo', at: t.done, s: t.status === 'done' ? 'done' : 'todo' });
  return s;
}
const stepPos = t => { const s = taskSteps(t), d = s.filter(x => x.s === 'done').length; return [d, s.length]; };
function stepsHtml(t) {
  const s = taskSteps(t), doing = t.status === 'doing' && canDo(t);
  const act = x => {
    if (x.s !== 'cur') return '';
    if (x.k === 'start' && canDo(t)) return `<button class="btn pri sm" data-a="start">${I('play', 13)} ${t.rev ? 'Nhận lại' : 'Nhận việc'}</button>`;
    if (x.k === 'ck' && doing) return `<button class="btn sm ok" data-ckdo="${x.i}">${I('check', 13)} Xong bước này</button>`;
    if (x.k === 'submit' && doing) return `<button class="btn pri sm" data-a="submit">${I(t.k === 'accept' ? 'flag' : 'send', 13)} ${t.k === 'accept' ? 'Nghiệm thu' : 'Nộp'}</button>`;
    if (x.k === 'review' && canReview(t)) return `<button class="btn ok sm" data-a="approve">${I('check', 13)} Duyệt</button><button class="btn bad sm" data-a="rework">${I('undo', 13)} Trả sửa</button>`;
    return `<span class="small mut">Chờ ${esc(nm(x.who))}</span>`;
  };
  const [d, n] = stepPos(t);
  return `<div class="vsh"><b>Bước ${Math.min(n, d + (t.status === 'done' ? 0 : 1))}/${n}</b><span class="mut small">Làm lần lượt từ trên xuống — xong bước trên mới mở bước dưới. Nộp thành phẩm khi đã xong mọi bước.</span></div>
  <ol class="vsteps">${s.map((x, i) => `<li class="vs ${x.s}${x.k === 'ck' ? ' sub' : ''}"><span class="dot">${x.s === 'done' ? I('check', 12) : i + 1}</span><div class="vb"><b>${esc(x.n)}</b><small>${x.who ? esc(nm(x.who)) : ''}${x.at ? ' · ' + fdate(x.at) : ''}${x.k === 'review' && t.rev ? ` · <span style="color:var(--rework)">đã trả sửa ${t.rev} lần</span>` : ''}</small></div><div class="va">${act(x)}</div></li>`).join('')}</ol>`;
}

/* ---------- task list (Bitrix "Nhiệm vụ") ---------- */
function vTasks() {
  const f = flt(), n = Q.countBy(S, f, ctx(), 'f'), ts = found(), N = shownN('tl', 50), B = BA ? BA.list(ts.slice(0, N)) : { btn: '' };
  return `${taskBar('tasks')}${filterBar('tasks')}<div class="tlt"><div class="tabs sm fst" role="group" aria-label="Trạng thái">${Object.entries(Q.FLAGS).map(([k, l]) => `<button data-fv="f:${k}" aria-pressed="${f.f === k}" class="${f.f === k ? 'on' : ''}">${k === 'any' ? 'Tất cả' : l} <em class="mut">${n[k]}</em></button>`).join('')}</div>${B.btn}</div>
  <div class="card tl${B.on ? ' pks' : ''}"><div class="tlh"><span>Công việc</span><span>Trạng thái</span><span>Các bước</span><span>Hạn chót</span><span>Người giao</span><span>Thực hiện</span></div>
  ${ts.slice(0, N).map(t => { const [d, n] = stepPos(t), p = W.P(t.pid); return `<div class="tlr${isLate(t) ? ' late' : ''}${B.on ? (B.has(t) ? ' pkd' : '') + (B.can(t) ? '' : ' pkn') : ''}" tabindex="0" ${B.on ? `role="checkbox" aria-checked="${B.has(t)}" ${B.can(t) ? '' : 'aria-disabled="true"'} data-pk="${t.id}" data-key="pk-${t.id}"` : `role="button" data-t="${t.id}"`}><span class="tln"><span class="tlth" style="--c:${TEAM[t.team].color}">${cvi(CV(p))}${B.on ? `<i class="pkb">${I('check', 15)}</i>` : ''}</span><small>${t.code} · ${esc(TEAM[t.team].short)}${t.rev ? ` · <b style="color:var(--rework)">v${t.rev + 1}</b>` : ''}</small><b>${esc(W.stageName(t))}</b><small class="mut">${esc(p.code)} · ${esc(p.topic)}</small></span>
    <span>${stc(t.status)}</span><span class="tls"><i class="sb"><i style="width:${Math.round(d / n * 100)}%;background:${STC[t.status]}"></i></i><small>${d}/${n} bước</small></span><span class="small">${dueTxt(t)}</span>
    <span class="tlp">${av(t.creator, 24)}<small>${esc(nm(t.creator))}</small></span><span class="tlp">${av(t.assignee, 24)}<small>${esc(nm(t.assignee))}</small></span></div>`; }).join('') || empty('checks', 'Không có công việc phù hợp', 'Đổi trạng thái hoặc bỏ bớt điều kiện lọc ở trên')}
  ${moreBtn('tl', N, ts.length, 50)}</div>${B.bar || ''}${['any', 'done'].includes(f.f) ? olderBar(f.per === 'all') : ''}`;
}

/* ---------- chat: channels per company, team, project + direct messages ---------- */
const CHAT = { mode: '', msgs: [], top: 0, ready: false, loading: false, lastPoll: 0, err: '' };
const CLOCAL = '3s-chat-local', relR = ts => { const m = (Date.now() - ts) / 6e4; if (m < 1) return 'vừa xong'; if (m < 60) return Math.round(m) + ' phút'; const d = new Date(ts); return `${pad(d.getHours())}:${pad(d.getMinutes())}`; };
const dmId = (a, b) => 'dm:' + [a, b].sort().join('|');
const dmOther = ch => ch.slice(3).split('|').find(x => x !== me()) || me();
const inDm = ch => ch.startsWith('dm:') && ch.slice(3).split('|').includes(me());
const chatKey = () => CHAT.mode === 't' ? '3s-chat-trial' : CLOCAL;
function chatEnsure() { const m = RW ? (RW.space === 'trial' ? 't' : 'o') : shared() ? 's' : 'l'; if (CHAT.mode === m) return; Object.assign(CHAT, { mode: m, msgs: [], top: 0, ready: false, err: '' });
  if (m === 'l' || m === 't') { try { const j = JSON.parse(localStorage.getItem(chatKey()) || 'null'); if (j && Array.isArray(j.msgs)) { CHAT.msgs = j.msgs; CHAT.top = j.top || 0; } } catch (e) {} if (m === 'l' && !CHAT.msgs.length) chatSeed(); CHAT.ready = true; }
  else chatPull(true); }
function chatSeed() { const t0 = Date.now() - 50 * 6e4, add = (ch, who, text, m) => CHAT.msgs.push({ id: ++CHAT.top, at: t0 + m * 6e4, ch, who, text });
  add('all', 'ct', 'Chào cả nhà 3S Group! Từ hôm nay mọi trao đổi công việc gom về đây và các kênh nhóm cho dễ theo dõi nhé.', 0);
  add('all', 'gd', 'Dạ rõ ạ. Các trưởng nhóm nhắc anh em cập nhật tiến độ trên 3S Work mỗi cuối ngày giúp em.', 4);
  W.TEAMS.slice(0, 6).forEach((t, i) => { const lead = W.members(t.id, 'lead')[0] || W.members(t.id)[0]; if (lead) add('team:' + t.id, lead.id, `Kênh nhóm ${t.short}: việc gấp cứ @tên người phụ trách, mình sẽ trả lời trong ngày.`, 10 + i); });
  chatSaveLocal(); }
function chatSaveLocal() { if (!['l', 't'].includes(CHAT.mode)) return; try { localStorage.setItem(chatKey(), JSON.stringify({ msgs: CHAT.msgs.slice(-600), top: CHAT.top })); } catch (e) {} }
async function chatPull(force) {
  if (CHAT.mode === 'o' ? !RW.live() || CHAT.loading : !shared() || CHAT.loading || !Sync.key) return; const now = Date.now();
  if (!force && now - CHAT.lastPoll < (route === 'chat' && !document.hidden ? 4000 : document.hidden ? 45000 : 15000)) return;
  CHAT.loading = true; CHAT.lastPoll = now;
  try { const j = CHAT.mode === 'o' ? await RW.chatGet(CHAT.top) : await (await fetch('/api/work/chat?who=' + me() + (CHAT.top ? '&since=' + CHAT.top : ''), { headers: { 'x-work-key': Sync.key }, cache: 'no-store' })).json();
    if (!j.ok) CHAT.err = j.error || 'error';
    else { CHAT.err = ''; const fresh = (j.msgs || []).filter(m => m.id > CHAT.top); if (fresh.length) { const first = !CHAT.ready; CHAT.msgs.push(...fresh); CHAT.top = fresh[fresh.length - 1].id; if (CHAT.msgs.length > 2500) CHAT.msgs = CHAT.msgs.slice(-2000); chatNew(fresh, first); } CHAT.ready = true; }
  } catch (e) { CHAT.err = 'offline'; } finally { CHAT.loading = false; }
}
/* read marks: per role, per channel; on first use everything already there counts as read */
const crKey = () => '3s-chat-read-' + CHAT.mode + '-' + me(); /* local and shared chats have separate message ids */
const crGet = () => { if (!CHAT.ready) return { _b: Infinity }; try { const j = JSON.parse(localStorage.getItem(crKey()) || 'null'); if (j) return j; } catch (e) {} const j = { _b: CHAT.top }; try { localStorage.setItem(crKey(), JSON.stringify(j)); } catch (e) {} return j; };
const crSet = (ch, id) => { const j = crGet(); if ((j[ch] || 0) >= id) return; j[ch] = id; try { localStorage.setItem(crKey(), JSON.stringify(j)); } catch (e) {} };
const chatRead = ch => { const l = CHAT.msgs.filter(m => m.ch === ch && typeof m.id === 'number'); if (l.length) crSet(ch, l[l.length - 1].id); };
function myChannels() {
  const id = me(), P = PERSON[id] || {}, boss = id === 'ct' || id === 'gd', out = [{ ch: 'bot', name: 'Trợ lý 3S', ic: 'spark', sub: 'Hỏi nhanh về việc, dự án, nhân sự', g: '' }, { ch: 'all', name: 'Toàn tập đoàn', ic: 'building', g: '' }];
  W.TEAMS.filter(t => boss || t.id === P.team || t.owner === id || t.lead === id).forEach(t => out.push({ ch: 'team:' + t.id, name: 'Nhóm ' + t.short, ic: 'users', color: t.color, img: GEN.teamCover ? GEN.teamCover(t.id) : '', g: 'Nhóm' }));
  S.projects.filter(p => p.status !== 'done' && (id === 'ct' || p.owner === id || p.lead === id || S.tasks.some(t => t.pid === p.id && (t.assignee === id || t.reviewer === id)))).slice(-25).reverse()
    .forEach(p => out.push({ ch: 'p:' + p.id, name: p.code + ' · ' + p.topic, ic: 'folder', color: TEAM[p.team].color, img: CV(p), g: 'Dự án' }));
  const dms = new Map(); CHAT.msgs.forEach(m => { if (inDm(m.ch)) dms.set(m.ch, m.at); }); if (arg && inDm(arg) && !dms.has(arg)) dms.set(arg, Date.now());
  [...dms.entries()].sort((a, b) => b[1] - a[1]).forEach(([ch]) => { const o = dmOther(ch); out.push({ ch, name: nm(o), sub: (PERSON[o] || {}).title, dm: o, g: 'Tin nhắn riêng' }); });
  return out;
}
const chUnread = (ch, rd) => { const b = rd[ch] != null ? rd[ch] : rd._b || 0; return CHAT.msgs.filter(m => m.ch === ch && typeof m.id === 'number' && m.id > b && m.who !== me()).length; };
const chatUnreadAll = () => { if (!CHAT.ready) return 0; const rd = crGet(); return myChannels().reduce((a, c) => a + (c.ch === 'bot' ? 0 : chUnread(c.ch, rd)), 0); };
function chatNew(fresh, first) {
  if (first) return;
  const hit = fresh.filter(m => m.who !== me() && (inDm(m.ch) || mentionsMe(m.text)));
  hit.slice(-2).forEach(m => { if (route === 'chat' && arg === m.ch && !document.hidden) return;
    toast(`${I('msg', 14)} <b>${esc(m.who === 'ai' ? 'Trợ lý AI' : nm(m.who))}</b>: ${esc(m.text.slice(0, 90))}`, 'msg');
    if (document.hidden && !AC && 'Notification' in window && Notification.permission === 'granted' && localStorage.getItem('3s-work-push') === '1') { try { const n = new Notification('💬 ' + (m.who === 'ai' ? 'Trợ lý AI' : nm(m.who)), { body: m.text.slice(0, 140), icon: 'icon-192.png', tag: 'chat-' + m.id }); n.onclick = () => { window.focus(); go('#/chat/' + encodeURIComponent(m.ch)); n.close(); }; } catch (e) {} } });
  if (route === 'chat') chatPaint();
}
const chName = ch => { const c = myChannels().find(x => x.ch === ch); if (c) return c.name; if (ch.startsWith('team:')) return 'Nhóm ' + ((TEAM[ch.slice(5)] || {}).short || ''); if (ch.startsWith('p:')) { const p = W.P(ch.slice(2)); return p ? p.code + ' · ' + p.topic : 'Dự án'; } if (ch.startsWith('dm:')) return nm(dmOther(ch)); return 'Toàn tập đoàn'; };
const whoAv = (w, s) => w === 'ai' || w === 'bot' ? `<span class="av bot" style="--s:${s}px">${I('spark', Math.round(s * .55))}</span>` : av(w, s);
const whoNm = w => w === 'ai' ? 'Trợ lý AI' : w === 'bot' ? 'Trợ lý 3S' : nm(w);
let chatCur = 'bot', chatQ = '';
function vChat() {
  chatEnsure();
  const chs = myChannels(); chatCur = arg && (chs.some(c => c.ch === arg) || inDm(arg)) ? arg : 'bot';
  const people = W.PEOPLE.filter(p => p.id !== me());
  return `<div class="chat${arg ? ' open' : ''}"><aside class="chl card" aria-label="Kênh chat"><div class="chs"><span class="sfield">${I('search')}<input class="inp" id="chq" type="search" placeholder="Tìm kênh, người…" value="${esc(chatQ)}" aria-label="Tìm kênh chat"></span>
    <select class="inp" id="chdm" aria-label="Nhắn tin riêng cho"><option value="">✉️ Nhắn tin riêng cho…</option>${people.map(p => `<option value="${p.id}">${esc(MKEY[p.id])} · ${esc(p.title)}</option>`).join('')}</select></div><div class="chlist" id="chlist">${chatListHtml()}</div></aside>
   <section class="chm card" aria-label="Cuộc trò chuyện"><header class="chh" id="chh">${chatHeadHtml()}</header><div class="msgs" id="msgs" aria-live="polite">${chatMsgsHtml()}</div>
   <form class="chf mtnw" id="chf" autocomplete="off"><textarea class="inp mtni" id="chI" rows="1" placeholder="${chatCur === 'bot' ? 'Hỏi Trợ lý 3S, ví dụ: việc của tôi hôm nay' : 'Nhắn tin · @ để nhắc tên'}" aria-label="Nội dung tin nhắn" maxlength="1000"></textarea><button class="btn pri" id="chS" aria-label="Gửi">${I('send', 16)}</button><div class="mtnl card up" role="listbox" aria-label="Chọn người để nhắc tên" hidden></div></form></section></div>`;
}
function chatListHtml() {
  const rd = crGet(), k = vfold(chatQ); let g = null, out = '';
  myChannels().filter(c => !k || vfold(c.name + ' ' + (c.sub || '')).includes(k)).forEach(c => {
    if (c.g !== g) { g = c.g; if (g) out += `<div class="chg">${esc(g)}</div>`; }
    const n = c.ch === 'bot' ? 0 : chUnread(c.ch, rd), last = c.ch === 'bot' ? null : [...CHAT.msgs].reverse().find(m => m.ch === c.ch);
    out += `<button class="chi${c.ch === chatCur ? ' on' : ''}" data-go="#/chat/${encodeURIComponent(c.ch)}">${c.dm ? av(c.dm, 32) : c.ch === 'bot' ? whoAv('bot', 32) : (c.img ? `<span class="chic img" style="--k:${c.color || 'var(--navy)'}">${cvi(c.img)}</span>` : `<span class="chic" style="--k:${c.color || 'var(--navy)'}">${I(c.ic, 16)}</span>`)}<span class="cht"><b>${esc(c.name)}</b><small>${last ? esc((last.who === me() ? 'Bạn' : whoNm(last.who)) + ': ' + last.text.slice(0, 60)) : esc(c.sub || '')}</small></span>${n ? `<em class="cn">${n > 99 ? '99+' : n}</em>` : last ? `<small class="mut">${relR(last.at)}</small>` : ''}</button>`;
  });
  return out || '<div class="mut small" style="padding:12px">Không có kênh phù hợp</div>';
}
function chatHeadHtml() {
  const ch = chatCur, back = `<button class="icon-btn chb" data-go="#/chat" aria-label="Quay lại danh sách kênh">${I('arrow', 18)}</button>`;
  if (ch === 'bot') return `${back}${whoAv('bot', 36)}<div class="chht"><b>Trợ lý 3S</b><small>Trả lời từ dữ liệu 3S Work · không gửi dữ liệu ra ngoài</small></div><button class="btn sm" data-mcp>${I('code', 14)} Kết nối AI (MCP)</button>`;
  if (ch.startsWith('dm:')) { const o = dmOther(ch); return `${back}${av(o, 36)}<div class="chht"><b>${esc(nm(o))}</b><small>${esc((PERSON[o] || {}).title || '')}${PERSON[o] && PERSON[o].team ? ' · ' + esc(TEAM[PERSON[o].team].short) : ''}</small></div><button class="btn sm" data-person="${o}">Hồ sơ</button>`; }
  if (ch.startsWith('p:')) { const p = W.P(ch.slice(2)); if (p) { const cur = W.T(p.cur); return `${back}<span class="chic img" style="--k:${TEAM[p.team].color}">${cvi(CV(p))}</span><div class="chht"><b>${esc(p.code + ' · ' + p.topic)}</b><small>${esc(W.PSTATUS[p.status])}${cur ? ' · đang ở bước ' + esc(W.stageName(cur)) + ' (' + esc(nm(cur.assignee)) + ')' : ''}</small></div><button class="btn sm" data-go="#/project/${p.id}">Mở dự án</button>`; } }
  const tm = ch.startsWith('team:') ? TEAM[ch.slice(5)] : null;
  return `${back}${tm ? `<span class="chic img" style="--k:${tm.color}">${cvi(GEN.teamCover ? GEN.teamCover(tm.id) : '')}</span>` : `<span class="chic" style="--k:var(--navy)">${I('building', 18)}</span>`}<div class="chht"><b>${esc(chName(ch))}</b><small>${tm ? W.members(tm.id).length + ' thành viên' : W.PEOPLE.length + ' nhân sự · kênh chung'}</small></div>${tm ? `<button class="btn sm" data-go="#/kanban?team=${tm.id}">Kanban nhóm</button>` : ''}`;
}
function chatMsgsHtml() {
  const ch = chatCur;
  if (ch === 'bot') { const b = botLoad(); return b.l.map(m => m.who === 'bot' ? `<div class="mg"><div class="msg bot">${whoAv('bot', 30)}<div class="mb2"><small><b>Trợ lý 3S</b> · ${relR(m.at)}</small><div class="bub">${m.html}</div></div></div></div>` : `<div class="mg mine"><div class="msg"><div class="mb2"><div class="bub">${esc(m.text)}</div></div></div></div>`).join(''); }
  if (!CHAT.ready) return `<div class="empty">${I('msg', 28)}<b>Đang tải tin nhắn…</b>${CHAT.err ? `<span>Lỗi: ${esc(CHAT.err)}</span>` : ''}</div>`;
  let pre = '';
  if (ch.startsWith('p:')) { const pid = ch.slice(2), ev = S.feed.filter(f => f.ref && (f.ref.p === pid || (f.ref.t && (W.T(f.ref.t) || {}).pid === pid))).slice(0, 4);
    if (ev.length) pre = `<details class="pev"><summary>${I('history', 14)} Hoạt động gần nhất của dự án (${ev.length})</summary>${ev.map(f => `<div class="small"><b>${esc(nm(f.who))}</b> ${f.text} · <span class="mut">${rel(f.at)}</span></div>`).join('')}</details>`; }
  const l = CHAT.msgs.filter(m => m.ch === ch); if (!l.length) return pre + `<div class="empty">${I('msg', 28)}<b>Chưa có tin nhắn</b><span>Gửi lời chào đầu tiên${ch.startsWith('dm:') ? ' tới ' + esc(nm(dmOther(ch))) : ' cho cả kênh'}.</span></div>`;
  let out = pre, day = '', prev = null;
  l.forEach(m => { const d = new Date(m.at), dk = `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`;
    if (dk !== day) { day = dk; prev = null; out += `<div class="dsep"><span>${dk === fstampR(Date.now()) ? 'Hôm nay' : dk}</span></div>`; }
    const mine = m.who === me(), cont = prev && prev.who === m.who && m.at - prev.at < 5 * 6e4; prev = m;
    out += `<div class="mg${mine ? ' mine' : ''}${cont ? ' cont' : ''}"><div class="msg">${mine || cont ? '' : whoAv(m.who, 30)}<div class="mb2">${cont || mine ? '' : `<small><b>${esc(whoNm(m.who))}</b> · ${esc((PERSON[m.who] || {}).title || (m.who === 'ai' ? 'qua MCP' : ''))}</small>`}<div class="bub${m.failed ? ' fail' : ''}" title="${fdate(m.at)}">${richText(m.text)}</div>${mine || !cont ? `<small class="mt">${m.pending ? 'Đang gửi…' : m.failed ? 'Chưa gửi được' : relR(m.at)}</small>` : ''}</div></div></div>`; });
  return out;
}
const fstampR = ts => { const d = new Date(ts); return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`; };
function chatPaint() {
  if (route !== 'chat') return; const box = $('#msgs'); if (!box) return;
  const atEnd = box.scrollHeight - box.scrollTop - box.clientHeight < 80, html = chatMsgsHtml();
  if (box.dataset.h !== String(html.length) + chatCur) { box.innerHTML = html; box.dataset.h = String(html.length) + chatCur; GEN.paintThumbs && 0; if (atEnd) box.scrollTop = box.scrollHeight; }
  const ls = $('#chlist'); if (ls) { const h = chatListHtml(); if (ls.dataset.h !== h) { ls.innerHTML = h; ls.dataset.h = h; } }
  if (!document.hidden) chatRead(chatCur); chatBadge();
}
function chatBadge() { const n = chatUnreadAll(); ['#cC', '#chatN'].forEach(s => { const el = $(s); if (!el) return; el.textContent = n ? (n > 99 ? '99+' : n) : ''; el.hidden = !n; el.classList.toggle('hot', n > 0); }); }
async function chatSend(text) {
  const ch = chatCur; text = String(text || '').trim().slice(0, 1000); if (!text) return;
  if (ch === 'bot') return botAsk(text);
  if (['l', 't'].includes(CHAT.mode)) { CHAT.msgs.push({ id: ++CHAT.top, at: Date.now(), ch, who: me(), text }); chatSaveLocal(); chatPaint(); if (CHAT.mode === 'l') chatSim(ch, text); return; }
  const tmp = { id: 'tmp', at: Date.now(), ch, who: me(), text, pending: true }; CHAT.msgs.push(tmp); chatPaint();
  let ok = false;
  try { if (CHAT.mode === 'o') { const j = await RW.chatPost(ch, text); ok = j.ok; if (!ok) toast(esc(FL.errText(j)), 'alarm'); } else { const r = await fetch('/api/work/chat', { method: 'POST', headers: { 'content-type': 'application/json', 'x-work-key': Sync.key }, body: JSON.stringify({ ch, who: me(), text }) }), j = await r.json(); ok = j.ok; if (!ok) toast('Chưa gửi được tin nhắn: ' + esc(j.error || ''), 'alarm'); } }
  catch (e) { toast('Mất kết nối, chưa gửi được tin nhắn', 'alarm'); }
  if (ok) { CHAT.msgs = CHAT.msgs.filter(m => m !== tmp); await chatPull(true); } else { tmp.pending = false; tmp.failed = true; }
  chatPaint();
}
/* local simulation only: colleagues answer direct messages and @mentions */
const SIMR = ['Dạ, em nhận rồi ạ 👍', 'Ok, em xử lý ngay trong hôm nay.', 'Em đang làm dở, chiều nay gửi bản đầu ạ.', 'Rõ rồi, để em cập nhật trên 3S Work luôn.', 'Em cần thêm 1 ngày được không ạ?', 'Đã xong phần này, nhờ duyệt giúp em nhé.'];
function chatSim(ch, text) { const to = ch.startsWith('dm:') ? [dmOther(ch)] : mentionsIn(text).map(m => m.id).filter(x => x !== me()).slice(0, 2);
  to.forEach((w, i) => setTimeout(() => { if (CHAT.mode !== 'l') return; CHAT.msgs.push({ id: ++CHAT.top, at: Date.now(), ch, who: w, text: SIMR[(text.length + i + w.length) % SIMR.length] }); chatSaveLocal(); chatPaint(); if (route !== 'chat' || arg !== ch) chatNew([CHAT.msgs[CHAT.msgs.length - 1]], false); }, 1400 + i * 1300 + Math.random() * 1200)); }

/* ---------- Trợ lý 3S: answers from the live data, in the browser ---------- */
let BOT = null;
const botKey = () => '3s-bot-' + (S.real ? S.space + '-' : '') + me();
function botLoad() { if (BOT && BOT.me === me()) return BOT; let l = []; try { l = JSON.parse(localStorage.getItem(botKey()) || '[]'); } catch (e) {} if (!Array.isArray(l) || !l.length) l = [{ at: Date.now(), who: 'bot', html: botHello() }]; BOT = { me: me(), l }; return BOT; }
const botSave = () => { try { localStorage.setItem(botKey(), JSON.stringify(BOT.l.slice(-60))); } catch (e) {} };
function botAsk(text) { const b = botLoad(); b.l.push({ at: Date.now(), who: me(), text }); let html; try { html = botAnswer(text); } catch (e) { html = 'Xin lỗi, em gặp lỗi khi tra dữ liệu. Thử hỏi lại giúp em nhé.'; } b.l.push({ at: Date.now(), who: 'bot', html }); botSave(); chatPaint(); const box = $('#msgs'); if (box) box.scrollTop = box.scrollHeight; }
const bChips = a => `<div class="bq">${a.map(x => `<button type="button" data-bq="${esc(x)}">${esc(x)}</button>`).join('')}</div>`;
const bList = (ts, n = 8) => ts.length ? `<div class="bl">${ts.slice(0, n).map(t => `<button type="button" class="bt" data-t="${t.id}"><span><b>${t.code}</b> ${esc(W.stageName(t))}<small>${esc(W.P(t.pid).topic)} · ${esc(nm(t.assignee))}</small></span><span class="br">${stc(t.status)}<small>${dueTxt(t)}</small></span></button>`).join('')}</div>${ts.length > n ? `<small class="mut">… và ${ts.length - n} việc khác — <a data-go="#/tasks">xem tất cả</a></small>` : ''}` : '';
const BOTQ = ['Việc của tôi hôm nay', 'Việc nào đang trễ hạn?', 'Việc chờ tôi duyệt', 'Ai đang rảnh?', 'Lịch đăng tuần này', 'Tổng quan công ty', 'Dự án đang chạy'];
function botHello() { return `Chào <b>${esc(nm(me()))}</b>, em là Trợ lý 3S. Em đọc trực tiếp dữ liệu 3S Work để trả lời nhanh: việc của bạn, việc trễ, chờ duyệt, ai đang rảnh, tình hình nhóm, dự án, hoặc một mã việc như <b>CV-0123</b>.${bChips(BOTQ)}`; }
function botAnswer(raw) {
  const f = vfold(raw).replace(/[?!.,;:]+/g, ' ').replace(/\s+/g, ' ').trim(), id = me(), open = S.tasks.filter(t => t.status !== 'done'), byDue = (a, b) => a.due - b.due, has = (...w) => w.some(x => f.includes(x));
  const boss = id === 'ct' || id === 'gd';
  if (!f || /^(help|giup|tro giup|huong dan|lam duoc gi|ban lam duoc gi|menu)/.test(f)) return `Em có thể trả lời các câu như:${bChips([...BOTQ, 'Nhóm Gaming thế nào?', 'Việc của Hùng', 'Kết nối AI (MCP)'])}`;
  if (/^(xin chao|chao|hello|hi|alo)\b/.test(f)) return botHello();
  let m = f.match(/\bcv ?-? ?(\d{1,5})\b/);
  if (m) { const t = S.tasks.find(x => x.code === 'CV-' + m[1].padStart(4, '0')); if (!t) return `Em không thấy việc <b>CV-${esc(m[1])}</b>. Có thể việc đã cũ và được dọn khỏi dữ liệu.`;
    const st = taskSteps(t), cur = st.find(x => x.s === 'cur'), [d, n] = stepPos(t);
    return `<b>${t.code} · ${esc(W.stageName(t))}</b> — ${esc(W.P(t.pid).topic)}<br>${stc(t.status)} · ${dueTxt(t)} · đã xong <b>${d}/${n}</b> bước${cur ? `<br>Bước hiện tại: <b>${esc(cur.n)}</b> (${esc(nm(cur.who))})` : ''}<br>Thực hiện: ${esc(nm(t.assignee))}${t.reviewer ? ' · Duyệt: ' + esc(nm(t.reviewer)) : ''}${t.rev ? ` · đã sửa ${t.rev} lần` : ''}${bList([t], 1)}`; }
  m = f.match(/\bda ?-? ?(\d{1,4})\b/);
  if (m) { const p = S.projects.find(x => x.code === 'DA-' + m[1].padStart(3, '0')); if (!p) return `Em không thấy dự án <b>DA-${esc(m[1])}</b>.`; return botProject(p); }
  if (PO && (has('lich dang', 'len song', 'dang video', 'kenh youtube', 'xep lich') || W.CHANNELS.some(c => f.includes(vfold(c.name))))) return PO.answer(f);
  if (has('mcp', 'ket noi ai', 'claude', 'chatgpt', 'cursor')) return `Bạn có thể cho Claude (hoặc AI khác hỗ trợ MCP) đọc dữ liệu 3S Work. Bấm nút bên dưới để xem địa chỉ kết nối và câu lệnh.<div class="bq"><button type="button" data-mcp>${I('code', 13)} Hướng dẫn kết nối MCP</button></div>`;
  if (has('tao du an', 'giao du an', 'du an moi', 'tao viec', 'giao viec')) return boss ? `Bấm để mở khung giao dự án mới. Dự án sẽ tự chia thành các bước theo quy trình mẫu của nhóm.<div class="bq"><button type="button" data-click="newB">${I('plus', 13)} Giao dự án mới</button>${BA && BA.canMany() ? `<button type="button" data-bx="many">${I('list', 13)} Giao cả loạt từ danh sách</button>` : ''}</div>` : 'Chỉ Chủ tịch hoặc Giám đốc giao dự án mới. Bạn có thể nhắn trưởng nhóm trong kênh nhóm để đề xuất nhé.';
  const tm = W.TEAMS.find(t => new RegExp('(^| )(nhom |team )?' + vfold(t.short).replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '( |$)').test(f));
  const rl = String(raw).toLowerCase().normalize('NFC'), pm = MORDER.map(x => [x, MKEY[x].toLowerCase().normalize('NFC')]).find(([x, n]) => x !== id && n.length > 1 && new RegExp('(^|[^\\p{L}])' + n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?![\\p{L}])', 'u').test(rl));
  if (pm && !has('cua toi')) { const p = pm[0], l = open.filter(t => t.assignee === p).sort(byDue), rv = open.filter(t => t.reviewer === p && t.status === 'review');
    return `<b>${esc(nm(p))}</b> · ${esc(PERSON[p].title)}${PERSON[p].team ? ' · ' + esc(TEAM[PERSON[p].team].short) : ''}: ${l.length} việc đang mở${l.filter(isLate).length ? `, <b style="color:var(--rework)">${l.filter(isLate).length} trễ</b>` : ''}${rv.length ? `, ${rv.length} việc phải duyệt` : ''}.${bList(l) || (rv.length ? '' : '<br>Hiện người này đang rảnh.')}<div class="bq"><button type="button" data-go="#/chat/${encodeURIComponent(dmId(id, p))}">${I('msg', 13)} Nhắn riêng</button><button type="button" data-person="${p}">Hồ sơ</button></div>`; }
  if (tm) { const st = W.teamStats(tm.id), l = open.filter(t => t.team === tm.id), late = l.filter(isLate), free = W.members(tm.id).filter(p => !open.some(t => t.assignee === p.id)).length;
    return `<b>${esc(tm.name)}</b>: ${st.projects} dự án đang chạy, ${st.projDone} đã nghiệm thu · ${l.length} việc đang mở (${l.filter(t => t.status === 'doing').length} đang làm, ${l.filter(t => t.status === 'review').length} chờ duyệt) · ${late.length ? `<b style="color:var(--rework)">${late.length} trễ hạn</b>` : 'không có việc trễ'} · ${free} người đang rảnh.${late.length ? bList(late.sort(byDue), 5) : ''}<div class="bq"><button type="button" data-go="#/kanban?team=${tm.id}">Kanban nhóm</button><button type="button" data-go="#/chat/${encodeURIComponent('team:' + tm.id)}">Kênh chat nhóm</button></div>`; }
  if (has('qua tai')) { const l = W.PEOPLE.filter(p => p.team).map(p => [p, open.filter(t => t.assignee === p.id)]).filter(([, o]) => o.length >= 5 || o.filter(isLate).length >= 2);
    return l.length ? `${l.length} người đang quá tải (từ 5 việc mở hoặc từ 2 việc trễ):<ul>${l.slice(0, 10).map(([p, o]) => `<li><a data-person="${p.id}">${esc(p.name)}</a> · ${esc(TEAM[p.team].short)} — ${o.length} việc, ${o.filter(isLate).length} trễ</li>`).join('')}</ul>` : 'Không ai quá tải lúc này 👍'; }
  if (has('ranh', 'trong viec', 'ai trong', 'nhan viec moi')) { const myT = (PERSON[id] || {}).team, l = W.PEOPLE.filter(p => p.team && (boss || p.team === myT) && !open.some(t => t.assignee === p.id || t.reviewer === p.id));
    return l.length ? `${l.length} người đang rảnh${boss ? '' : ' trong nhóm bạn'}:${W.TEAMS.filter(t => l.some(p => p.team === t.id)).map(t => `<div style="margin-top:6px"><b>${esc(t.short)}</b>: ${l.filter(p => p.team === t.id).slice(0, 12).map(p => `<a data-person="${p.id}">${esc(p.name)}</a>`).join(', ')}</div>`).join('')}` : 'Mọi người đều đang có việc.'; }
  const mineOnly = !boss || has('cua toi', 'toi ', 'cua em', 'minh');
  if (has('tre', 'qua han', 'cham')) { const l = open.filter(isLate).filter(t => !mineOnly || t.assignee === id || t.reviewer === id).sort(byDue);
    return l.length ? `${mineOnly ? 'Việc liên quan đến bạn' : 'Toàn công ty'} có <b style="color:var(--rework)">${l.length} việc trễ hạn</b>:${bList(l)}` : `${mineOnly ? 'Bạn' : 'Công ty'} không có việc nào trễ hạn 🎉`; }
  if (has('duyet')) { const l = open.filter(t => t.status === 'review' && (t.reviewer === id || (boss && !has('cua toi', 'toi duyet') && id === 'ct' && false))).sort(byDue);
    return l.length ? `Có <b>${l.length}</b> việc đang chờ bạn duyệt:${bList(l)}<div class="bq"><button type="button" data-go="#/approvals">Mở trang Chờ tôi duyệt</button></div>` : 'Không có việc nào chờ bạn duyệt.'; }
  if (has('sua', 'tra ve')) { const l = open.filter(t => t.status === 'rework' && t.assignee === id).sort(byDue); return l.length ? `Bạn có <b>${l.length}</b> việc bị trả về cần sửa:${bList(l)}` : 'Bạn không có việc nào cần sửa.'; }
  if (has('tong quan', 'bao cao', 'tinh hinh', 'kpi', 'thong ke', 'cong ty')) { const late = open.filter(isLate).length, done7 = S.tasks.filter(t => t.status === 'done' && S.clock - t.done < 7 * W.DAY);
    return `<b>Tình hình ${S.real ? 'chung' : '3S Group'}</b> (giờ công ty ${fdate(S.clock)}):<ul><li>${S.projects.filter(p => p.status !== 'done').length} dự án đang chạy, ${S.projects.filter(p => p.status === 'done').length} đã nghiệm thu</li><li>${open.length} việc đang mở: ${open.filter(t => t.status === 'doing').length} đang làm, ${open.filter(t => t.status === 'review').length} chờ duyệt, ${open.filter(t => t.status === 'rework').length} cần sửa</li><li>${late ? `<b style="color:var(--rework)">${late} việc trễ hạn</b>` : 'Không có việc trễ hạn'}</li><li>${done7.length} việc xong trong 7 ngày, ${done7.length ? `đúng hạn ${pctTxt(Q.onTime(done7))}` : 'chưa có số liệu đúng hạn'}</li></ul>${bChips(['Việc nào đang trễ hạn?', 'Ai đang quá tải?', 'Dự án đang chạy'])}`; }
  if (has('du an')) { const k = f.replace(/.*du an( dang chay| cua toi| nao)?/, '').trim(), l = S.projects.filter(p => p.status !== 'done' && (boss || p.owner === id || p.lead === id || S.tasks.some(t => t.pid === p.id && t.assignee === id)) && (!k || vfold(p.topic).includes(k)));
    if (l.length === 1) return botProject(l[0]);
    return l.length ? `${l.length} dự án đang chạy${boss ? '' : ' có bạn tham gia'}:<ul>${l.slice(-10).reverse().map(p => `<li><a data-go="#/project/${p.id}">${p.code} · ${esc(p.topic)}</a> — ${W.progress(p)}% · ${esc(TEAM[p.team].short)}</li>`).join('')}</ul>` : 'Không có dự án đang chạy phù hợp.'; }
  if (has('viec', 'hom nay', 'can lam', 'lam gi', 'cua toi', 'nhiem vu')) { const l = open.filter(t => t.assignee === id).sort(byDue), rv = open.filter(t => t.status === 'review' && t.reviewer === id);
    return l.length || rv.length ? `Bạn đang có <b>${l.length}</b> việc mở${l.filter(isLate).length ? `, <b style="color:var(--rework)">${l.filter(isLate).length} trễ</b>` : ''}${rv.length ? ` và <b>${rv.length}</b> việc chờ bạn duyệt` : ''}. Gấp nhất trước:${bList(l)}${rv.length ? bChips(['Việc chờ tôi duyệt']) : ''}` : `Bạn không có việc nào đang mở. ${boss ? 'Xem tình hình chung?' : ''}${bChips(['Tổng quan công ty'])}`; }
  const k = f.length > 2 ? f : '', hits = k ? open.filter(t => vfold(t.title).includes(k)).sort(byDue) : [];
  if (hits.length) return `Em tìm thấy ${hits.length} việc có “${esc(raw.trim())}”:${bList(hits)}`;
  return `Em chưa hiểu câu này. Bạn thử hỏi theo mẫu nhé:${bChips(BOTQ)}`;
}
function botProject(p) { const ts = W.tasksOf(p.id), cur = W.T(p.cur);
  return `<b>${p.code} · ${esc(p.topic)}</b> — ${esc(TEAM[p.team].name)}<br>${esc(W.PSTATUS[p.status])} · tiến độ <b>${W.progress(p)}%</b>${S.real ? '' : ` · sức khỏe ${W.health(p)}`} · hạn ${fdate(p.due)}${cur && p.status !== 'done' ? `<br>Đang ở bước <b>${esc(W.stageName(cur))}</b> — ${esc(nm(cur.assignee))} (${ST[cur.status]})` : ''}${p.result ? `<br>Kết quả: đạt ${p.result.kpi}% KPI` : ''}<br><small class="mut">${ts.filter(t => t.status === 'done').length}/${ts.length} việc đã xong</small><div class="bq"><button type="button" data-go="#/project/${p.id}">Mở dự án</button><button type="button" data-go="#/chat/${encodeURIComponent('p:' + p.id)}">Kênh chat dự án</button></div>`; }

/* ---------- MCP connection help ---------- */
function mcpModal() {
  lastFocus = document.activeElement; $('#modal').classList.remove('pal'); const url = location.origin + '/api/mcp';
  $('#modal').innerHTML = `<div class="mh"><h2>${I('code', 18)} Kết nối AI với 3S Work (MCP)</h2><button class="icon-btn" style="margin-left:auto" data-x aria-label="Đóng (Esc)">${I('x', 18)}</button></div><div class="mb" style="display:grid;gap:12px">
   ${Sync && Sync.reason === 'no_api' ? '<p style="margin:0"><b>Trang này không có máy chủ, nên địa chỉ dưới đây chưa dùng được.</b> Hãy đưa dự án lên Cloudflare Workers trước.</p>' : ''}
   <p style="margin:0">3S Work có cổng <b>MCP</b> để Claude và các AI hỗ trợ MCP đọc dữ liệu thật: tổng quan, tìm việc, chi tiết việc, dự án, khối lượng việc, đọc kênh chat, và gửi tin vào kênh chung / kênh nhóm dưới tên “Trợ lý AI”. AI <b>không</b> sửa được việc, dự án hay tin nhắn riêng.</p>
   <div><small class="mut">Địa chỉ máy chủ MCP</small><div class="code-in"><code>${esc(url)}</code><button class="btn sm" data-copy="${esc(url)}">Chép</button></div></div>
   <div><small class="mut">Claude Code — chạy trong Terminal, thay &lt;MÃ CÔNG TY&gt; bằng mã của bạn</small><div class="code-in"><code>claude mcp add --transport http 3s-work ${esc(url)} --header "x-work-key: &lt;MÃ CÔNG TY&gt;"</code><button class="btn sm" data-copy='claude mcp add --transport http 3s-work ${esc(url)} --header "x-work-key: <MÃ CÔNG TY>"'>Chép</button></div></div>
   <p class="small mut" style="margin:0">Các công cụ khác (Cursor, VS Code…): khai báo máy chủ MCP kiểu HTTP với địa chỉ trên và header <code>x-work-key</code> (hoặc <code>Authorization: Bearer …</code>). Mã công ty là mã bạn nhập khi bật dữ liệu chung — chỉ đưa cho người được phép xem toàn bộ dữ liệu.</p>
   <p class="small mut" style="margin:0">Ví dụ câu hỏi sau khi kết nối: “Tóm tắt việc trễ hạn của nhóm Gaming”, “Ai đang quá tải tuần này?”, “Gửi lên kênh chung lời nhắc cập nhật tiến độ”.</p></div>`;
  $('#modal').classList.add('on'); $('#scrim').classList.add('on'); setTimeout(() => $('#modal [data-x]').focus(), 30);
}

/* ---------- calendar: deadlines by month ---------- */
let calM = 0, calD = null;
const DOWS = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];
const dayKey = ts => { const d = vn(ts); return d.getUTCFullYear() * 10000 + d.getUTCMonth() * 100 + d.getUTCDate(); };
function vCalendar() {
  const now = vn(S.clock), base = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + calM, 1)), y = base.getUTCFullYear(), mo = base.getUTCMonth(), start = new Date(base); start.setUTCDate(1 - ((base.getUTCDay() + 6) % 7));
  const l0 = found(), by = {}; l0.forEach(t => (by[dayKey(t.due)] = by[dayKey(t.due)] || []).push(t));
  const order = t => (isLate(t) ? 0 : t.status === 'done' ? 3 : t.status === 'review' ? 1 : 2);
  Object.values(by).forEach(l => l.sort((a, b) => order(a) - order(b) || a.due - b.due));
  const today = dayKey(S.clock), sel = calD || today, cells = [];
  for (let i = 0; i < 42; i++) { const d = new Date(start); d.setUTCDate(start.getUTCDate() + i); const k = d.getUTCFullYear() * 10000 + d.getUTCMonth() * 100 + d.getUTCDate(), l = by[k] || [], open = l.filter(t => t.status !== 'done');
    cells.push(`<button class="cd${d.getUTCMonth() !== mo ? ' out' : ''}${k === today ? ' now' : ''}${k === sel ? ' sel' : ''}" data-day="${k}" data-key="cd-${k}" aria-pressed="${k === sel}" aria-label="${d.getUTCDate()}/${d.getUTCMonth() + 1}: ${open.length} việc chưa xong">
     <span class="dn">${d.getUTCDate()}</span>${open.slice(0, 3).map(t => `<span class="cc${isLate(t) ? ' lt' : ''}" style="--c:${TEAM[t.team].color}">${esc(W.stageName(t))}</span>`).join('')}${open.length > 3 ? `<span class="more">+${open.length - 3} việc</span>` : ''}${l.length > open.length ? `<span class="okd">${l.length - open.length} xong</span>` : ''}
     ${open.length ? `<span class="dots">${open.slice(0, 5).map(t => `<i style="background:${isLate(t) ? '#ef4444' : TEAM[t.team].color}"></i>`).join('')}</span>` : ''}</button>`); }
  const list = by[sel] || [], N = shownN('cl', 40), mOpen = l0.filter(t => t.status !== 'done' && Math.floor(dayKey(t.due) / 100) === y * 100 + mo).length;
  return `${taskBar('calendar')}${filterBar('calendar')}<div class="toolbar"><div class="calnav"><button class="btn sm" data-cal="-1" aria-label="Tháng trước">‹</button><b>Tháng ${mo + 1}/${y}</b><button class="btn sm" data-cal="1" aria-label="Tháng sau">›</button><button class="btn sm" data-cal="0">Hôm nay</button></div>
   <span class="mut small">${mOpen} việc chưa xong có hạn trong tháng</span></div>
  <div class="card cal"><div class="cw">${DOWS.map(d => `<span>${d}</span>`).join('')}</div><div class="cg">${cells.join('')}</div></div>
  <div class="card" style="margin-top:14px"><div class="ch">${I('clock')} Hạn ngày ${pad(sel % 100)}/${pad(Math.floor(sel / 100) % 100 + 1)}/${Math.floor(sel / 10000)} <span class="mut">${list.length}</span></div><div class="list">${list.slice(0, N).map(taskRow).join('') || empty('clock', 'Không có việc đến hạn ngày này', 'Chọn một ngày khác trên lịch')}</div>${moreBtn('cl', N, list.length, 40)}</div>`;
}

/* ---------- workload: who is overloaded, who is free ---------- */
/* counts tasks, not hours: the page says so, because no hours are recorded in the simulation */
function loadData() {
  const f = flt(), c = ctx(), open = Q.match(S, { ...f, f: f.f === 'any' || f.f === 'done' ? 'open' : f.f }, c), rvs = Q.match(S, { ...f, f: 'review', who: '', role: 'all' }, c), by = {}, rv = {};
  open.forEach(t => (by[t.assignee] = by[t.assignee] || []).push(t)); rvs.forEach(t => { if (t.reviewer) rv[t.reviewer] = (rv[t.reviewer] || 0) + 1; });
  const row = p => { const ts = by[p.id] || [], k = { doing: 0, rework: 0, new: 0, review: 0 }, r = rv[p.id] || 0, m = Q.loadOf(ts, ((RW && RW.caps) || {})[p.id], r, S.clock); ts.forEach(t => { k[t.status]++; });
    return { p, n: m.n, c: k, late: m.late, rv: r, m, lv: [m.lv, { hi: 'Quá tải', lo: 'Đang rảnh', ok: 'Vừa sức' }[m.lv]] }; };
  const sort = l => l.filter(r => !f.who || r.p.id === f.who).sort((a, b) => b.n + b.rv - a.n - a.rv || a.p.name.localeCompare(b.p.name, 'vi'));
  const groups = [{ id: '', name: 'Ban lãnh đạo', color: '#C9A227', rows: sort(W.PEOPLE.filter(p => !p.team).map(row)).filter(r => r.n || r.rv) }, ...W.TEAMS.filter(t => !f.team || t.id === f.team || W.members(t.id).some(p => by[p.id])).map(t => ({ id: t.id, name: t.name, short: t.short, color: t.color, rows: sort(W.members(t.id).map(row)) }))].filter(g => g.rows.length);
  return { groups, open, all: groups.flatMap(g => g.rows) };
}
/* "12/40 giờ trong 7 ngày": what is known, and what is missing said out loud */
const hrs = x => (Math.round(x * 10) / 10).toLocaleString('vi-VN'), loadTxt = m => m.blank ? `${m.blank} việc chưa ước tính giờ` : m.cap ? `${hrs(m.week)}/${hrs(m.cap)} giờ trong 7 ngày tới` : `còn khoảng ${hrs(m.left)} giờ`;
function vLoad() {
  const { groups, open, all } = loadData(), f = flt(), n = k => all.filter(r => r.lv[0] === k).length, mx = Math.max(5, ...all.map(r => r.n + r.rv)), N = shownN('ld', 8), late = all.reduce((a, r) => a + r.late, 0);
  const bar = r => `<div class="lb" role="img" aria-label="${r.n} việc đang mở, ${r.rv} việc chờ người này duyệt">${['doing', 'rework', 'new', 'review'].map(s => r.c[s] ? `<i class="s-${s}" style="width:${r.c[s] / mx * 100}%" title="${ST[s]}: ${r.c[s]}"></i>` : '').join('')}${r.rv ? `<i class="s-rv" style="width:${r.rv / mx * 100}%" title="Chờ người này duyệt: ${r.rv}"></i>` : ''}</div>`;
  const to = (o) => '#/tasks' + Q.writeFilter({ ...f, f: 'open', ...o }, {}, true);
  return `${taskBar('workload')}${filterBar('workload')}
  <div class="grid g3 g3n">${statCard('Đang quá tải', n('hi'), all.some(r => r.m.byHours) ? 'quá số giờ, hoặc từ 5 việc mở, 2 việc trễ' : 'từ 5 việc mở hoặc 2 việc trễ', '#ef4444', 'alarm')}${statCard('Đang rảnh', n('lo'), 'chưa có việc mở nào', '#22c55e', 'user')}${statLink(to({ f: 'late' }), 'Việc đang trễ hạn', late, `trong ${open.length} việc của ${all.length} nhân sự`, '#f59e0b', 'clock')}</div>
  <div class="toolbar"><div class="lgd"><span><i class="s-doing"></i>Đang làm</span><span><i class="s-rework"></i>Cần sửa</span><span><i class="s-new"></i>Chờ nhận</span><span><i class="s-review"></i>Đã nộp, chờ duyệt</span><span><i class="s-rv"></i>Phải duyệt</span></div><span class="mut small" style="margin-left:auto">${!S.real ? 'Tính theo số việc, chưa tính số giờ' : RW.canPeople && RW.canPeople() ? 'Tính theo giờ khi đã khai <a href="#/people">giờ làm mỗi tuần</a> và mọi việc có giờ ước tính, còn lại theo số việc' : 'Tính theo giờ khi đủ số liệu, còn lại theo số việc'}</span></div>
  ${BA ? BA.relief(f.team) : ''}${groups.slice(0, N).map(g => { const free = g.rows.filter(r => r.lv[0] === 'lo').length;
    return `<div class="card ld" data-key="ld-${g.id || 'bld'}" style="margin-bottom:14px;--c:${g.color}"><div class="ch">${esc(g.name)}<span class="mut small" style="margin-left:auto">${free ? free + ' người chưa có việc' : ''}</span></div>
    <div class="list">${g.rows.map(r => `<div class="li lr" tabindex="0" data-key="lr-${r.p.id}" data-person="${r.p.id}">${av(r.p.id, 30)}<div class="tt"><b>${esc(r.p.name)}</b><small>${esc(r.p.title)}${S.real && r.n ? ` · ${loadTxt(r.m)}` : ''}${r.late ? ` · <span class="late">${r.late} việc trễ</span>` : ''}</small></div>${bar(r)}<span class="ln"><a data-go="${to({ who: r.p.id })}" href="${to({ who: r.p.id })}" aria-label="Xem ${r.n} việc đang mở của ${esc(r.p.name)}"><b>${r.n}</b></a>${r.rv ? `<small>+${r.rv} duyệt</small>` : ''}</span><span class="lv lv-${r.lv[0]}">${r.lv[1]}</span></div>`).join('')}</div></div>`; }).join('') || `<div class="card">${empty('users', 'Không có ai khớp bộ lọc')}</div>`}${moreBtn('ld', N, groups.length, 10)}`;
}

/* ---------- notifications: events about my tasks and projects ---------- */
const mineEv = f => { if (f.who === me() || !f.ref) return false; if (S.real) return f.to.includes(me()) || (f.kind === 'comment' && mentionsMe(plainTxt(f.text))); if (f.kind === 'comment' && mentionsMe(plainTxt(f.text))) return true; if (f.ref.t) { const t = W.T(f.ref.t); return !!t && (t.assignee === me() || t.reviewer === me()); } const p = W.P(f.ref.p); return !!p && (p.owner === me() || p.lead === me()); };
const readKey = () => '3s-work-read-' + (S.real ? S.space + '-' : '') + me();
const lastRead = () => { try { return +localStorage.getItem(readKey()) || 0; } catch (e) { return 0; } };
const setRead = id => { try { localStorage.setItem(readKey(), id); } catch (e) {} };
let notesMemo = null; /* recomputed only when the feed, the role or the data copy changes */
const myNotes = () => { const k = (S.feed[0] || {}).id + '|' + me() + '|' + S.tasks.length; if (!notesMemo || notesMemo.k !== k || notesMemo.s !== S) notesMemo = { k, s: S, l: S.feed.filter(mineEv) }; return notesMemo.l; };
let bellSig = '';
const plainTxt = h => { try { return new DOMParser().parseFromString(String(h || ''), 'text/html').body.textContent || ''; } catch (e) { return ''; } };
let notifTop = null;
function bellBadge() { const n = myNotes().filter(f => f.id > lastRead()).length, el = $('#bellN'); if (!el) return; el.textContent = n > 99 ? '99+' : n || ''; el.hidden = !n; $('#bellB').setAttribute('aria-label', 'Thông báo' + (n ? ` (${n} chưa đọc)` : '')); }
let bellSeen = 0; /* opening the panel counts as seeing everything listed; it is marked read when the panel closes */
function bellOpen(on) { const p = $('#bellP'); if (on === undefined) on = p.hidden; if (!on && !p.hidden && bellSeen > lastRead()) setRead(bellSeen); p.hidden = !on; $('#bellB').setAttribute('aria-expanded', on); if (on) { bellSeen = S.feed.length ? S.feed[0].id : 0; bellRender(); } bellBadge(); }
function bellRender() { const lr = lastRead(), l = myNotes().slice(0, 40), sys = 'Notification' in window, perm = sys ? Notification.permission : 'denied', pref = localStorage.getItem('3s-work-push') === '1';
  $('#bellP').innerHTML = `<div class="bh"><b>Thông báo</b><span class="mut small">${esc(nm(me()))}</span><button class="btn sm" data-bread style="margin-left:auto">Đã đọc hết</button></div>
   <div class="bl">${l.map(f => `<button class="bi${f.id > lr ? ' un' : ''}" data-bref="${f.ref.t ? 't:' + f.ref.t : 'p:' + f.ref.p}" data-bid="${f.id}"><span class="k" style="--k:${KIND_C[f.kind] || '#64748b'}">${I(KIND_ICON[f.kind] || 'spark', 14)}</span><span class="bt"><span><b>${esc(nm(f.who))}</b> ${f.text}</span><small>${rel(f.at)}</small></span></button>`).join('') || empty('bell', 'Chưa có thông báo', 'Khi có người giao, nộp hay duyệt việc của bạn, tin sẽ hiện ở đây')}</div>
   ${AC && AC.push ? AC.push.foot() : sys ? `<label class="bpush"><input type="checkbox" id="bpush" ${pref && perm === 'granted' ? 'checked' : ''} ${perm === 'denied' ? 'disabled' : ''}> Báo trên máy tính khi đang mở tab khác${perm === 'denied' ? ' <span class="mut">(trình duyệt đang chặn)</span>' : ''}</label>` : ''}`; }
function bellNotify() { if (!shared() || !('Notification' in window) || Notification.permission !== 'granted' || localStorage.getItem('3s-work-push') !== '1') { notifTop = S.feed.length ? S.feed[0].id : 0; return; }
  const top = S.feed.length ? S.feed[0].id : 0; if (notifTop === null || top < notifTop) { notifTop = top; return; }
  const fresh = S.feed.filter(f => f.id > notifTop && mineEv(f)).slice(0, 3); notifTop = top;
  if (document.hidden) fresh.forEach(f => { try { const n = new Notification('3S Work · ' + nm(f.who), { body: plainTxt(f.text), tag: '3s-' + f.id, icon: 'icon-192.png' }); n.onclick = () => { window.focus(); const [k, id] = (f.ref.t ? 't:' + f.ref.t : 'p:' + f.ref.p).split(':'); k === 't' ? openTask(id) : go('#/project/' + id); n.close(); }; } catch (e) {} }); }

/* ---------- task drawer ---------- */
let drawerT = null, dtab = 'out';
let lastFocus = null;
const ckAllowed = (t, i) => { if (S.real) return window.W3SRules.ckAllowed(t.checklist, i, !t.checklist[i].ok); return !W.policy({ op: 'check', i, ok: !t.checklist[i].ok }, me(), t); };
function ckSet(t, i, ok) { if (!canDo(t) || t.status !== 'doing') return toast('Chỉ người thực hiện, khi việc đang làm, mới đánh dấu được.', 'user'); if (!ckAllowed(t, i) || !!t.checklist[i].ok === ok) { toast('Làm lần lượt từ trên xuống: xong bước trên mới tới bước dưới.', 'list'); return openTask(drawerT, true); }
  if (S.real) return FL.send({ op: 'check', t: t.id, ver: t.ver, i, ok }).then(r => { if (r.error) openTask(t.id, true); });
  t.checklist[i].ok = ok; persist(); openTask(drawerT, true); if (shared()) remote('check', { t: t.id, i, ok }); }
/* where the data on screen comes from; `k` is the tag a shared link carries so it never opens a same-numbered task of another copy */
const srcInfo = () => { if (RW) return RW.space === 'trial' ? { k: 'thu', t: 'Thử quy trình · Chỉ trên trình duyệt này', c: 'try' } : RW.src(); const m = Sync ? Sync.mode : 'local'; return !booted && waitsForData() ? { k: 'chung', t: 'Đang tải dữ liệu chung…', c: 'wait' } : m === 'shared' ? (s => ({ k: 'chung', t: 'Dữ liệu chung · Mô phỏng' + (s ? ' · ' + s[1] : ''), c: s ? s[0] : 'ok' }))(Sync.saved()) : m === 'offline' ? { k: 'chung', t: 'Dữ liệu chung · Mất kết nối', c: 'warn' }
  : { k: 'mau', t: 'Dữ liệu mẫu · Trên máy', c: 'loc', more: m === 'need-key' ? 'Chưa nhập mã công ty' : '' }; };
const SRC_NAME = { mau: 'dữ liệu mẫu trên máy', chung: 'dữ liệu chung của công ty', thu: 'vùng Thử quy trình', that: 'dữ liệu vận hành thật' };
const taskHash = (id, base) => { const b = base || baseHash(), k = srcInfo().k; return b + (b.includes('?') ? '&' : '?') + (k === 'chung' ? '' : 'src=' + k + '&') + 'task=' + encodeURIComponent(id); };
const dropTaskUrl = () => { if (q.task) { history.replaceState({ k: visit }, '', baseHash()); delete q.task; delete q.src; } };
function missingTask(id, why) {
  if (!why && RW && RW.older && !RW.old) { RW.loadOld().then(() => { if (q.task === id) RW.old ? taskFromUrl() : missingTask(id, 'Mất kết nối nên chưa tìm được trong các dự án cũ. Hãy thử lại khi có mạng.'); }); return toast('Đang tìm trong các dự án cũ…', 'history'); }
  const s = srcInfo(), key = !!Sync && Sync.mode === 'need-key'; if (!$('#drawer').classList.contains('on')) lastFocus = document.activeElement; drawerT = null;
  const msg = why || (key ? 'Liên kết này thuộc dữ liệu chung của công ty. Nhập mã công ty để mở đúng việc.' : s.k === 'mau' ? 'Dữ liệu mẫu trên máy này không có việc đó. Có thể liên kết đã cũ hoặc thuộc nguồn dữ liệu khác.' : 'Việc này không còn trong ' + SRC_NAME[s.k] + ', hoặc bạn không có quyền xem.');
  $('#drawer').innerHTML = `<div class="dh"><div class="r1"><span class="mut small">${esc(s.t)}</span><span style="margin-left:auto"></span><button class="icon-btn" id="dclose" aria-label="Đóng (Esc)">${I('x', 18)}</button></div><div class="empty">${I('search', 32)}<b>Chưa mở được công việc này</b><span>${msg}</span>${key && !why ? `<button class="btn pri" data-key1>${I('check')} Nhập mã công ty</button>` : ''}</div></div>`;
  $('#drawer').classList.add('on', 'miss'); $('#scrim').classList.add('on'); setTimeout(() => { const c = $('#dclose'); if (c) c.focus(); }, 60);
}
function openTask(id, keep, tab) {
  const t = W.T(id); if (!t) return keep ? undefined : missingTask(id);
  if (!keep) { if (!$('#drawer').classList.contains('on')) lastFocus = document.activeElement; dtab = tab || (t.out && ['review', 'done'].includes(t.status) ? 'out' : 'steps');
    if (q.task !== id) { const st = { k: visit, t: id }, h = taskHash(id); history.state && history.state.t ? history.replaceState(st, '', h) : history.pushState(st, '', h); q.task = id; } }
  drawerT = id; $('#drawer').classList.remove('miss');
  const p = W.P(t.pid), tm = TEAM[t.team], real = S.real, input = !real && t.input && W.T(t.input), tabs = real ? FL.tabs(t) : [['steps', I('flow', 15) + ' Các bước'], ['out', I('box', 15) + ' Thành phẩm'], ['check', I('list', 15) + ' Checklist'], ['cmt', I('msg', 15) + ' Bình luận (' + t.comments.length + ')'], ['hist', I('history', 15) + ' Lịch sử']];
  if (!tabs.some(x => x[0] === dtab)) dtab = 'steps';
  const a = real ? FL.acts(t) : []; if (!real) {
  if (['new', 'rework'].includes(t.status) && canDo(t)) a.push(`<button class="btn pri" data-a="start">${I('play')} ${t.status === 'rework' ? 'Nhận lại để sửa' : 'Nhận việc'}</button>`);
  if (t.status === 'doing' && canDo(t)) a.push(`<button class="btn pri" data-a="submit">${t.k === 'accept' ? I('flag') + ' Nghiệm thu dự án' : I('send') + ' Nộp thành phẩm'}</button>`);
  if (canReview(t)) a.push(`<input class="inp" id="dnote" data-draft="note-${t.id}" value="${esc(DRAFT.get('note-' + t.id))}" aria-label="Góp ý cho người làm" placeholder="Góp ý, bắt buộc khi yêu cầu sửa…" style="flex:1;min-width:160px"><button class="btn ok" data-a="approve">${I('check')} Duyệt & chuyển tiếp</button><button class="btn bad" data-a="rework">${I('undo')} Yêu cầu sửa</button>`);
  if (!a.length && t.status !== 'done') a.push(`<span class="mut small">Đang chờ ${esc(nm(t.status === 'review' ? t.reviewer : t.assignee))} xử lý. Đổi vai trò sang người này (hoặc Chủ tịch) để thao tác.</span>`);
  }
  const fb = t.status === 'rework' || (t.rev && t.status === 'doing') ? feedback(t) : null, top = ($('.db') || {}).scrollTop || 0;
  $('#drawer').innerHTML = `<div class="dcv" style="--c:${tm.color}">${cvi(CV(p, 1))}</div><div class="dh"><div class="r1"><span class="code" style="--c:${tm.color}">${t.code}</span>${stc(t.status)}${t.rev ? `<span class="chip" style="color:#dc2626">Bản v${t.rev + 1}</span>` : ''}${p.status === 'pause' ? '<span class="chip">Dự án tạm dừng</span>' : ''}<span style="margin-left:auto"></span><button class="icon-btn" id="dclose" aria-label="Đóng (Esc)">${I('x', 18)}</button></div>
   <h2>${esc(W.stageName(t))}</h2><div class="small mut"><a data-go="#/project/${p.id}">${p.code} · ${esc(p.topic)}</a> · ${esc(tm.short)} · ${esc(W.TPL[p.tpl].name)}</div>
   <div class="people"><div>${av(t.creator)}<span><small>Người giao</small>${esc(nm(t.creator))}</span></div><div>${av(t.assignee)}<span><small>Thực hiện</small>${esc(nm(t.assignee))}</span></div><div>${t.reviewer ? av(t.reviewer) : ''}<span><small>Người duyệt</small>${esc(t.reviewer ? nm(t.reviewer) : 'Tự nghiệm thu')}</span></div><div>${av(p.owner)}<span><small>Theo dõi</small>${esc(nm(p.owner))}</span></div></div>
   <div style="display:flex;gap:12px;align-items:center;font-size:12.5px"><span>Hạn: <b>${fdate(t.due)}</b> · ${dueTxt(t)}</span><div class="bar" style="flex:1"><i style="width:${Math.round(t.status === 'done' || t.status === 'review' ? 100 : t.progress)}%;background:${STC[t.status]}"></i></div><b>${Math.round(t.status === 'done' || t.status === 'review' ? 100 : t.progress)}%</b></div>${BA ? BA.tools(t) : ''}${PO ? PO.line(p) : ''}</div>
   <div class="db">${fb ? `<div class="fbk" role="note"><b>${I('undo', 15)} ${esc(nm(fb.who))} yêu cầu sửa bản v${t.rev}</b><p>${richText(fb.text)}</p><small class="mut">${fdate(fb.at)}</small></div>` : ''}<div class="dtabs">${tabs.map(([k, l]) => `<button data-dt="${k}" class="${dtab === k ? 'on' : ''}">${l}</button>`).join('')}</div>
   ${real ? FL.body(t, dtab) : `${dtab === 'steps' ? stepsHtml(t) : ''}
   ${dtab === 'out' ? (t.out ? `<div class="out">${GEN.gen(t, videoBox(t))}</div>` : empty('box', 'Chưa nộp thành phẩm', t.status === 'doing' ? 'Đang làm ' + Math.round(t.progress) + '%…' : '')) + (input ? `<details><summary class="small mut" style="cursor:pointer">${I('inbox', 14)} Đầu vào từ bước trước: ${esc(W.stageName(input))} (${esc(nm(input.assignee))})</summary><div class="out" style="margin-top:8px">${GEN.gen(input)}</div></details>` : '') : ''}
   ${dtab === 'check' ? `<div class="cl">${t.checklist.map((c, i) => `<label><input type="checkbox" data-ck="${i}" ${c.ok ? 'checked' : ''} ${canDo(t) && t.status === 'doing' && ckAllowed(t, i) ? '' : 'disabled'}> <span class="mut small">${i + 1}.</span> ${esc(c.t)}</label>`).join('')}<p class="small mut" style="margin:8px 0 0">Đánh dấu lần lượt từ trên xuống. Chỉ bỏ dấu được bước cuối cùng đã xong.</p></div>` : ''}
   ${dtab === 'cmt' ? `<div class="grid" style="gap:10px">${t.comments.map(c => `<div class="cmt">${av(c.who, 28)}<div><small><b>${esc(nm(c.who))}</b> · ${rel(c.at)}</small><p>${richText(c.text)}</p></div></div>`).join('') || '<div class="mut small">Chưa có bình luận</div>'}<div class="acts mtnw"><input class="inp mtni" id="cmtI" data-draft="cmt-${t.id}" value="${esc(DRAFT.get('cmt-' + t.id))}" placeholder="Bình luận với vai trò ${esc(nm(me()))} · gõ @ để nhắc tên" style="flex:1" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="mtnL" autocomplete="off"><button class="btn" id="cmtB">Gửi</button><div class="mtnl card" id="mtnL" role="listbox" aria-label="Chọn người để nhắc tên" hidden></div></div></div>` : ''}
   ${dtab === 'hist' ? `<div class="feed">${t.hist.map(h => `<div class="fi">${av(h.who, 24)}<div><p><b>${esc(nm(h.who))}</b> → ${stc(h.s)}</p><small>${fdate(h.at)}</small></div></div>`).join('')}</div>` : ''}`}</div>${a.length ? `<div class="dact"><div class="acts">${a.join('')}</div></div>` : ''}`;
  if (keep && top) $('.db').scrollTop = top;
  $('#drawer').classList.add('on'); $('#scrim').classList.add('on'); GEN.paintThumbs($('#drawer')); if (!keep) setTimeout(() => { const c = $('#dclose'); if (c) c.focus(); }, 60);
  $('#drawer').dataset.sig = sig(t); $('#drawer').dataset.core = core(t);
}
const sig = t => S.real ? [t.ver, t.nc || 0, RW.detVer ? RW.detVer(t.id) : 0, t.openAt > S.clock].join() : t.status + t.progress.toFixed(0) + t.rev + t.comments.length + (t.video || '') + t.assignee + t.reviewer + t.due;
/* the example video can be replaced by a real one: paste a link, or go back to the example */
const videoBox = t => W.policy({ op: 'video' }, me(), t) ? '' : `<form class="vadd" data-vadd><label class="vh" for="vidI">Liên kết video</label><input class="inp" id="vidI" data-draft="vid-${t.id}" value="${esc(DRAFT.get('vid-' + t.id))}" inputmode="url" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="600" placeholder="Dán liên kết YouTube, Drive, TikTok…"><button class="btn pri" type="submit">Gắn video</button>${t.video ? '<button class="btn" type="button" data-vno>Về video mẫu</button>' : ''}</form>`;
function putVideo(t, v) {
  const url = v ? W.linkOf(v) : ''; if (v && !url) { toast(ERR.bad_url, 'alarm'); const i = $('#vidI'); if (i) i.focus(); return; }
  if (!v && !t.video) return; if (W.policy({ op: 'video' }, me(), t)) return toast(ERR.forbidden, 'user');
  W.setVideo(t, me(), url); DRAFT.set('vid-' + t.id, ''); persist(); openTask(t.id, true); const b = $('#drawer .vpl'); if (b) { b.focus({ preventScroll: true }); b.scrollIntoView({ block: 'nearest' }); }
  toast(!url ? 'Đã quay về video mẫu' : W.film(url) ? 'Đã gắn video. Bấm ▶ để xem' : 'Đã gắn liên kết. Trang này không cho xem tại chỗ, bấm vào hình để mở', 'film'); if (shared()) remote('video', { t: t.id, url });
}
$('#drawer').addEventListener('submit', e => { if (!e.target.closest('[data-vadd]')) return; e.preventDefault(); const t = W.T(drawerT), v = $('#vidI').value.trim(); if (!t) return; if (!v) return $('#vidI').focus(); putVideo(t, v); });
/* the player is made here, from an address W3S.film built, when somebody presses the picture */
document.addEventListener('click', e => {
  const b = e.target.closest('[data-play]'); if (!b) { if (e.target.closest('[data-vno]') && drawerT) putVideo(W.T(drawerT), ''); return; }
  const f = W.film(b.dataset.play); if (!f) return; e.preventDefault(); const x = document.createElement(f.file ? 'video' : 'iframe'); x.className = 'vpf' + (f.tall ? ' tall' : ''); x.title = b.getAttribute('aria-label') || 'Video';
  if (f.file) { x.controls = x.autoplay = x.playsInline = true; x.onerror = () => { const p = document.createElement('p'); p.className = 'vnt bad'; p.textContent = 'Không phát được tệp này tại đây. Hãy mở ở trang gốc.'; x.replaceWith(p); }; }
  else { x.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen; web-share'; x.allowFullscreen = true; x.referrerPolicy = 'strict-origin-when-cross-origin'; x.setAttribute('sandbox', 'allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox allow-presentation allow-forms'); }
  x.src = f.src; b.replaceWith(x); x.focus({ preventScroll: true });
});
/* a dialog opened on top of the task panel closes alone; closing the panel also takes the task out of the address */
function closeAll(keepUrl) {
  const dr = $('#drawer'), md = $('#modal'), over = md.classList.contains('on') && dr.classList.contains('on'); md.classList.remove('on', 'pal', 'wide');
  if (over && keepUrl !== true) { const f = dr.querySelector('.dact button,#dclose,#dclose2'); if (f) f.focus(); return; }
  const id = drawerT || q.task; drawerT = null; dr.classList.remove('on', 'miss'); $('#scrim').classList.remove('on');
  if (keepUrl !== true && q.task) { delete q.task; delete q.src; if (history.state && history.state.t) history.back(); else history.replaceState({ k: visit }, '', baseHash()); }
  const back = lastFocus && document.contains(lastFocus) ? lastFocus : id && view.querySelector(`[data-t="${CSS.escape(id)}"]`); if (back) back.focus({ preventScroll: true }); lastFocus = null;
}
$('#drawer').addEventListener('click', e => {
  const mt = e.target.closest('.mtn[data-person]'); if (mt) return openPerson(mt.dataset.person);
  if (e.target.closest('[data-key1]')) { closeAll(true); return keyModal(); }
  if (e.target.closest('#dclose')) return closeAll();
  const t = W.T(drawerT); if (!t) return; const ckd = e.target.closest('[data-ckdo]'); if (ckd) return ckSet(t, +ckd.dataset.ckdo, true);
  const b = e.target.closest('[data-a],[data-dt],#dclose,#cmtB,[data-go]');
  if (!b) return; if (b.id === 'dclose') return closeAll(); if (b.dataset.go) { closeAll(true); return go(b.dataset.go); }
  if (b.dataset.dt) { dtab = b.dataset.dt; return openTask(drawerT, true); }
  if (b.id === 'cmtB') { const v = $('#cmtI').value.trim(); if (v && S.real) { b.disabled = true; FL.send({ op: 'comment', t: t.id, text: v }).then(r => { if (r.ok) DRAFT.set('cmt-' + t.id, ''); if (drawerT === t.id) openTask(t.id, true); }); return; } if (v) { DRAFT.set('cmt-' + t.id, ''); W.comment(t, me(), v); persist(); openTask(drawerT, true); if (shared()) remote('comment', { t: t.id, text: v }); } return; }
  const note = ($('#dnote') || {}).value; act(b.dataset.a, t, note && note.trim(), b.dataset.sub);
});
$('#drawer').addEventListener('change', e => { const c = e.target.closest('[data-ck]'), t = W.T(drawerT); if (c && t) ckSet(t, +c.dataset.ck, c.checked); });
document.addEventListener('input', e => { if (e.target.classList && e.target.classList.contains('mtni')) mentionMenu(e.target); });
document.addEventListener('mousedown', e => { const o = e.target.closest('[data-mo]'); if (o) { e.preventDefault(); mentionPick(+o.dataset.mo); } });
document.addEventListener('keydown', e => { if (mx.on && mx.inp === e.target && mx.box && !mx.box.hidden) {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); e.stopImmediatePropagation(); mx.sel = (mx.sel + (e.key === 'ArrowDown' ? 1 : -1) + mx.list.length) % mx.list.length; mentionPaint(); return; }
    if (e.key === 'Enter' || e.key === 'Tab') { e.preventDefault(); e.stopImmediatePropagation(); mentionPick(mx.sel); return; }
    if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); mx.box.hidden = true; mx.on = false; return; } } }, true);
document.addEventListener('focusout', e => { if (mx.inp === e.target && mx.box) setTimeout(() => { if (document.activeElement !== mx.inp) { mx.box.hidden = true; mx.on = false; } }, 150); });
$('#drawer').addEventListener('keydown', e => {
  if (e.key === 'Enter' && e.target.id === 'cmtI') { e.preventDefault(); if (e.isComposing || e.keyCode === 229) return; $('#cmtB').click(); } });
$('#scrim').addEventListener('click', () => closeAll());

/* person panel reuses the drawer */
function openPerson(id) {
  const p = PERSON[id], ts = S.tasks.filter(t => t.assignee === id), d = ts.filter(t => t.status === 'done'), boss = p.boss && PERSON[p.boss];
  if (!$('#drawer').classList.contains('on')) lastFocus = document.activeElement; dropTaskUrl(); drawerT = null; $('#drawer').classList.remove('miss'); $('#drawer').innerHTML = `<div class="dh"><div class="r1">${av(id, 48)}<div><h2>${esc(p.name)}</h2><div class="small mut">${esc(p.title)}${p.team ? ' · ' + esc(TEAM[p.team].name) : ''}${boss ? ' · báo cáo cho ' + esc(boss.name) : ''}</div></div><span style="margin-left:auto"></span><button class="icon-btn" id="dclose2" aria-label="Đóng (Esc)">${I('x', 18)}</button></div>
   <div class="ok-kpis"><div><small>Đang mở</small><b>${ts.length - d.length}</b></div><div><small>Đã xong</small><b>${d.length}</b></div><div><small>Đúng hạn</small><b>${d.length ? pctTxt(Q.onTime(d)) : '—'}</b></div><div><small>Duyệt ngay lần đầu</small><b>${d.filter(t => !t.rev).length}</b></div></div>
   <div class="acts"><button class="btn sm" data-as="${id}" ${RW && RW.space === 'ops' ? 'hidden' : ''}>${I('user')} Xem hệ thống với vai trò ${esc(p.name)}</button>${canPpl() ? `<a class="btn sm" href="#/people?q=${encodeURIComponent(id)}" data-pgo>Đổi tên, chức vụ</a>` : ''}</div></div><div class="db"><div class="list card">${ts.slice().reverse().slice(0, 30).map(taskRow).join('') || empty('checks', 'Chưa có việc')}</div></div>`;
  $('#drawer').classList.add('on'); $('#scrim').classList.add('on');
}
$('#drawer').addEventListener('click', e => { if (e.target.closest('#dclose2') || e.target.closest('[data-pgo]')) closeAll(); const as = e.target.closest('[data-as]'); if (as) { setMe(as.dataset.as); closeAll(); } const r = e.target.closest('.li[data-t]'); if (r && !drawerT) openTask(r.dataset.t); });

/* ---------- view event binding ---------- */
/* listeners sit on the page area once; rows can come and go without being wired again */
const soon = {}, later = (k, fn, ms = 200) => { clearTimeout(soon[k]); soon[k] = setTimeout(fn, ms); };
const qset = o => { const n = { ...q, ...o }; delete n.task; delete n.src; const u = new URLSearchParams(); for (const k in n) if (n[k]) u.set(k, n[k]); lists = {}; goQuiet('#/' + route + (arg ? '/' + encodeURIComponent(arg) : '') + (u.toString() ? '?' + u : '')); };
view.addEventListener('input', e => { const el = e.target, v = el.value;
  if (el.id === 'fq') later('q', () => fset({ q: v.trim() }));
  else if (['pq', 'apq', 'otq'].includes(el.id)) later('q', () => qset({ q: v.trim(), pick: '' }));
  else if (el.id === 'pplQ') { pq = v; delete q.q; pedit = ''; later('q', render); }
  else if (el.id === 'chq') { chatQ = v; const l = $('#chlist'); l.innerHTML = chatListHtml(); l.dataset.h = l.innerHTML; }
  else if (el.id === 'chI') { el.style.height = ''; el.style.height = Math.min(140, el.scrollHeight) + 'px'; } });
view.addEventListener('change', e => { const el = e.target, v = el.value;
  if (el.dataset.f) fset({ [el.dataset.f]: v });
  else if (el.dataset.pf) qset({ [el.dataset.pf]: v });
  else if (el.dataset.apt != null) qset({ team: v, pick: '' });
  else if (el.id === 'pplT') { pedit = ''; go('#/people' + (v ? '?team=' + v : '')); }
  else if (el.id === 'chdm' && v) go('#/chat/' + encodeURIComponent(dmId(me(), v))); });
view.addEventListener('submit', e => { if (e.target.id !== 'chf') return; e.preventDefault(); const i = $('#chI'), v = i.value; if (!v.trim()) return; i.value = ''; i.style.height = ''; DRAFT.set(i.dataset.draft, ''); chatSend(v); i.focus(); });
view.addEventListener('keydown', e => { if (e.target.id === 'chI' && e.key === 'Enter' && !e.shiftKey && !e.isComposing && e.keyCode !== 229) { e.preventDefault(); $('#chf').requestSubmit(); } });
document.addEventListener('click', e => { const d = document.querySelector('.fmore[open]'); if (d && !e.target.closest('.fmore')) d.open = false; });
/* kanban drag & drop: moving a card performs the workflow action */
view.addEventListener('dragstart', e => { const c = e.target.closest('.tc'); if (c) { dragging = true; e.dataTransfer.setData('text/plain', c.dataset.t); } });
view.addEventListener('dragend', () => { dragging = false; view.querySelectorAll('.col.drop').forEach(c => c.classList.remove('drop')); });
view.addEventListener('dragover', e => { const c = e.target.closest('.col'); if (c) { e.preventDefault(); if (!c.classList.contains('drop')) { view.querySelectorAll('.col.drop').forEach(x => x.classList.remove('drop')); c.classList.add('drop'); } } });
view.addEventListener('drop', e => { const col = e.target.closest('.col'); if (!col) return; e.preventDefault(); col.classList.remove('drop'); dragging = false; const t = W.T(e.dataTransfer.getData('text/plain')), to = col.dataset.s; if (!t || t.status === to) return;
  const map = { 'new>doing': 'start', 'rework>doing': 'start', 'doing>review': 'submit', 'doing>done': 'submit', 'review>done': 'approve', 'review>rework': 'rework', 'new>review': 'submit' }, k = map[t.status + '>' + to];
  if (!k) return toast(`Không thể chuyển từ “${ST[t.status]}” sang “${ST[to]}” theo quy trình.`); act(k, t); });
/* after the page is drawn: `first` when it is newly opened */
function bindView(first) {
  if (route !== 'chat') return; const box = $('#msgs'); if (box) { if (first || box.scrollHeight - box.scrollTop - box.clientHeight < 160) box.scrollTop = box.scrollHeight; box.dataset.h = String(box.innerHTML.length); }
  chatRead(chatCur); chatBadge(); if (first && arg && matchMedia('(min-width: 761px)').matches) setTimeout(() => { const i = $('#chI'); if (i && document.activeElement === document.body) i.focus(); }, 50);
}
view.addEventListener('click', e => {
  const qa = e.target.closest('[data-qa]'); if (qa) { e.stopPropagation(); return act(qa.dataset.qa, W.T(qa.dataset.id)); }
  const g = e.target.closest('[data-go]'); if (g) { e.stopPropagation(); return go(g.dataset.go); }
  const fo = e.target.closest('[data-foff]'); if (fo) { const k = fo.dataset.foff, d = defOf(route); return k === '*' ? (lists = {}, goQuiet('#/' + route)) : fset({ [k]: k === 'role' ? d.role || 'all' : k === 'f' ? d.f || 'any' : '' }); }
  const fv = e.target.closest('[data-fv]'); if (fv) { const [k, v] = fv.dataset.fv.split(':'); return fset({ [k]: v, ...(v !== 'done' ? { per: '' } : {}) }); }
  const ps = e.target.closest('[data-pst]'); if (ps) return qset({ st: ps.dataset.pst === 'all' ? '' : ps.dataset.pst });
  const pk = e.target.closest('[data-pick]'); if (pk) { const i = $('.rvb'); qset({ pick: pk.dataset.pick }); if (i) i.scrollTop = 0; return; }
  const cn = e.target.closest('[data-cal]'); if (cn) { const v = +cn.dataset.cal; calM = v ? calM + v : 0; if (!v) calD = null; return render(); }
  const cd = e.target.closest('[data-day]'); if (cd) { calD = +cd.dataset.day; delete lists.cl; return render(); }
  const tb1 = e.target.closest('#ptab button,#ftabs button'); if (tb1) { if (tb1.closest('#ptab')) ptab = tb1.dataset.k; else ftab = tb1.dataset.k; lists = {}; return render(); }
  const mo = e.target.closest('[data-more]'); if (mo) { lists[mo.dataset.more] = +mo.dataset.n; return render(); }
  const tb = e.target.closest('[data-td]'); if (tb) { const t = W.T(tb.dataset.id); if (!t) return render(); if (tb.dataset.td === 'start') { act('start', t); return openTask(t.id, false, 'steps'); } return openTask(t.id); }
  const xb = e.target.closest('[data-xls]'); if (xb) { e.stopPropagation(); return exportXls(xb.dataset.xls); }
  if (e.target.closest('[data-bell]')) { e.stopPropagation(); return bellOpen(true); }
  if (e.target.closest('[data-older]')) { RW.loadOld(); return render(); }
  if (e.target.closest('[data-sample]')) return FL.sample(); const pj = e.target.closest('[data-pj]'); if (pj && W.P(arg)) return FL.projAct(W.P(arg), pj.dataset.pj);
  if (e.target.closest('[data-mcp]')) return mcpModal();
  const bq = e.target.closest('[data-bq]'); if (bq) return botAsk(bq.dataset.bq);
  const ck = e.target.closest('[data-click]'); if (ck && !ck.disabled) { const el = document.getElementById(ck.dataset.click); if (el && !el.disabled) el.click(); return; }
  const ap = e.target.closest('[data-ap],[data-rw]'); if (ap) { const id = ap.dataset.ap || ap.dataset.rw, t = W.T(id), n = view.querySelector(`[data-note="${id}"]`); if (q.pick) delete q.pick; act(ap.dataset.ap ? 'approve' : 'rework', t, n && n.value.trim(), ap.dataset.sub); return; }
  const r = e.target.closest('[data-ref]'); if (r) { const [k, id] = r.dataset.ref.split(':'); return k === 't' ? openTask(id) : go('#/project/' + id); }
  const pe = e.target.closest('[data-person]'); if (pe && !e.target.closest('summary .btn')) { if (e.target.closest('summary')) { if (e.target.closest('.pn')) { e.preventDefault(); openPerson(pe.dataset.person); } return; } return openPerson(pe.dataset.person); }
  const t = e.target.closest('[data-t]'); if (t && !e.target.closest('input')) return openTask(t.dataset.t);
  const p = e.target.closest('[data-p]'); if (p) return go('#/project/' + p.dataset.p);
});

/* ---------- top bar ---------- */
if ($('#bellB') && $('#bellP')) { /* guards a stale cached page that has no bell yet */
$('#bellB').addEventListener('click', e => { e.stopPropagation(); bellOpen(); });
$('#bellP').addEventListener('click', async e => { e.stopPropagation();
  if (e.target.closest('[data-pu]')) { bellOpen(false); return AC.push.open(); }
  if (e.target.closest('[data-bread]')) { setRead(S.feed.length ? S.feed[0].id : 0); bellBadge(); bellRender(); return; }
  const b = e.target.closest('[data-bref]'); if (b) { bellOpen(false); const [k, x] = b.dataset.bref.split(':'); if (k === 't') openTask(x); else go('#/project/' + x); return; } });
$('#bellP').addEventListener('change', async e => { if (e.target.id !== 'bpush') return; if (e.target.checked) { let p = Notification.permission; if (p === 'default') p = await Notification.requestPermission(); localStorage.setItem('3s-work-push', p === 'granted' ? '1' : '0'); if (p !== 'granted') toast('Trình duyệt chưa cho phép thông báo', 'bell'); } else localStorage.setItem('3s-work-push', '0'); bellRender(); });
document.addEventListener('click', e => { if (!$('#bellP').hidden && !e.target.closest('#bellP,#bellB')) bellOpen(false); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('#bellP').hidden) { bellOpen(false); $('#bellB').focus(); } }); }
function setMe(id) { if (RW) { if (RW.space !== 'trial') return; RW.me = id; } S.me = id; if (Sync) Sync.me = id; persist(); fillMe(); render(); if (drawerT) openTask(drawerT, true); toast(`Bạn đang xem với vai trò <b>${esc(nm(id))}</b> · ${esc(PERSON[id].title)}`, 'user'); }
function fillMe() {
  const sel = $('#meSel'), opt = p => `<option value="${p.id}" ${p.id === S.me ? 'selected' : ''}>${esc(p.name)} · ${esc(p.title)}</option>`;
  sel.innerHTML = `<optgroup label="Ban lãnh đạo">${opt(PERSON.ct)}${opt(PERSON.gd)}</optgroup>` + W.TEAMS.map(t => `<optgroup label="${esc(t.short)}">${W.members(t.id).map(opt).join('')}</optgroup>`).join('');
  sel.disabled = !!RW && RW.space === 'ops'; $('.me').title = sel.disabled ? 'Tài khoản đang đăng nhập' : 'Xem hệ thống dưới vai trò';
  $('#meAv').innerHTML = av(S.me, 30); const boss = S.real ? !!PERSON[S.me] && FL.may.quick() : ['ct', 'gd'].includes(S.me); $('#newB').disabled = !boss; $('#newB').title = boss ? 'Giao dự án mới' : S.real ? 'Chủ tịch, Giám đốc và Trưởng nhóm giao việc' : 'Chỉ Chủ tịch hoặc Giám đốc được giao dự án'; $('#newB span').textContent = S.real ? 'Giao việc' : 'Giao dự án';
}
$('#meSel').addEventListener('change', e => setMe(e.target.value));
const bossOnly = () => { if (shared() && !['ct', 'gd'].includes(me())) { toast('Chỉ Chủ tịch hoặc Giám đốc được đổi cách vận hành của công ty', 'user'); return true; } return false; };
$('#autoB').addEventListener('click', () => { if (bossOnly()) return; S.auto.on = !S.auto.on; if (shared()) remote('settings', { on: S.auto.on }); persist(); badges(); toast(S.auto.on ? 'Công ty tự vận hành' : 'Đã tạm dừng – mọi việc chờ thao tác thủ công', S.auto.on ? 'play' : 'pause'); });
$('#mineB').addEventListener('click', () => { if (bossOnly()) return; S.auto.mine = !S.auto.mine; if (shared()) remote('settings', { mine: S.auto.mine }); persist(); badges(); toast(S.auto.mine ? 'AI sẽ tự xử lý cả phần việc của bạn' : 'Dự án bạn giao sẽ chờ bạn tự duyệt và nghiệm thu', 'spark'); });
$('#spd').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { if (bossOnly()) return; S.auto.speed = +b.dataset.s; if (shared()) remote('settings', { speed: S.auto.speed }); persist(); badges(); } });
$('#themeB').addEventListener('click', () => { const d = document.documentElement.dataset.theme === 'dark' ? '' : 'dark'; document.documentElement.dataset.theme = d; localStorage.setItem('3s-work-theme', d); });
document.documentElement.dataset.theme = localStorage.getItem('3s-work-theme') || '';
$('#menuB').addEventListener('click', () => { const s = $('#side'); if (s.classList.toggle('on')) (s.querySelector('.nav.on') || s.querySelector('a,button')).focus(); });
/* the open menu covers its own button: a press beside it or Esc closes it */
addEventListener('pointerdown', e => { if (!e.target.closest || !e.target.closest('#side,#menuB')) $('#side').classList.remove('on'); }); addEventListener('keydown', e => { if (e.key === 'Escape' && $('#side').classList.contains('on')) { e.stopImmediatePropagation(); $('#side').classList.remove('on'); $('#menuB').focus(); } }, true);
document.querySelectorAll('.nav[data-r]').forEach(b => b.addEventListener('click', () => go('#/' + b.dataset.r)));

/* new project modal */
$('#newB').addEventListener('click', () => {
  if (S.real) return FL.create();
  lastFocus = document.activeElement; $('#modal').classList.remove('pal');
  const teams = W.TEAMS.filter(t => isBoss() || t.owner === me());
  $('#modal').innerHTML = `<div class="mh"><h2>${I('pin', 18)} Giao dự án mới</h2><button class="icon-btn" style="margin-left:auto" data-x aria-label="Đóng (Esc)">${I('x', 18)}</button></div><div class="mb">${BA ? BA.tabsTop('flow') : ''}
   <div class="fld"><label for="nTeam">Nhóm nhận dự án</label><select class="inp" id="nTeam">${teams.map(t => `<option value="${t.id}">${esc(t.name)} · trưởng nhóm ${esc(nm(t.lead))}</option>`).join('')}</select></div>
   <div class="fld"><label for="nTopic">Tên / chủ đề dự án</label><input class="inp" id="nTopic" list="nTopics" aria-describedby="nTopicErr" placeholder="Ví dụ: ${esc(W.TOPICS.th[0])}"><datalist id="nTopics"></datalist><span class="err" id="nTopicErr" role="alert"></span></div>
   <div class="row2"><div class="fld"><label for="nDays">Thời hạn (ngày)</label><input class="inp" id="nDays" type="number" min="2" max="60" value="10"></div><div class="fld"><label for="nPri">Mức ưu tiên</label><select class="inp" id="nPri"><option value="normal">Bình thường</option><option value="high">Ưu tiên cao</option></select></div></div>
   <div class="row2" id="nAir"><div class="fld"><label for="nCh">Kênh sẽ đăng (có thể chọn sau)</label><select class="inp" id="nCh">${PO ? PO.chOpts('', 'Chọn sau', true) : ''}</select></div><div class="fld"><label for="nAt">Giờ đăng dự kiến</label><input class="inp" id="nAt" type="datetime-local" aria-describedby="nAtErr"><span class="err" id="nAtErr" role="alert"></span></div></div>
   <div class="fld"><label for="nGoal">Mục tiêu / KPI</label><input class="inp" id="nGoal"></div>
   <div class="fld"><label>Quy trình sẽ chạy</label><div class="flow" id="nFlow"></div></div>
   <div class="acts" style="justify-content:flex-end"><button class="btn" data-x>Hủy</button><button class="btn pri" id="nGo">Giao dự án</button></div></div>`;
  const upd = () => { const t = TEAM[$('#nTeam').value], tp = W.TPL[t.tpl]; $('#nTopics').innerHTML = W.TOPICS[t.id].map(x => `<option value="${esc(x)}">`).join(''); $('#nGoal').value = tp.kpi; $('#nAir').hidden = t.tpl !== 'video';
    $('#nFlow').innerHTML = ['Kế hoạch (' + nm(t.lead) + ')', ...tp.stages.map(s => s.name), 'Nghiệm thu (' + nm(isBoss() ? 'ct' : me()) + ')'].map(s => `<span>${esc(s)}</span>`).join(`<i>${I('arrow', 12)}</i>`); };
  $('#nTeam').addEventListener('change', upd); upd();
  $('#nGo').addEventListener('click', () => { const topic = $('#nTopic').value.trim(); if (!topic) { const i = $('#nTopic'); i.setAttribute('aria-invalid', 'true'); $('#nTopicErr').textContent = 'Hãy nhập tên dự án trước khi giao'; i.focus(); i.addEventListener('input', () => { i.removeAttribute('aria-invalid'); $('#nTopicErr').textContent = ''; }, { once: true }); return; }
    const o = { team: $('#nTeam').value, topic, days: +$('#nDays').value || 10, priority: $('#nPri').value, goal: $('#nGoal').value };
    if (!$('#nAir').hidden && ($('#nCh').value || $('#nAt').value)) { const w = W.readPost({ channel: $('#nCh').value, at: FL.fromIn($('#nAt').value) || null }, { channel: '', at: null }, S.clock); if (w.error) { $('#nAtErr').textContent = window.W3SRules.ERR[w.error]; return $(w.error === 'need_channel' ? '#nCh' : '#nAt').focus(); } o.channel = w.channel; o.postAt = w.at; }
    const done = p => { closeAll(); toast(`Đã giao <b>${esc(p.code)}</b> cho ${esc(nm(p.lead))}`, 'pin'); go('#/project/' + p.id); };
    if (shared()) { const b = $('#nGo'), nonce = Math.random().toString(36).slice(2, 12); b.disabled = true; b.textContent = 'Đang giao…';
      Sync.act('create', Object.assign({ nonce }, o)).then(async j => {
        if (!j.ok) { toast(ERR[j.error] || ('Không giao được: ' + j.error), 'alarm'); b.disabled = false; b.textContent = 'Giao dự án'; return; }
        const p = await Sync.created(nonce); S = W.S;
        if (p) done(p); else { closeAll(); render(); toast('Đã gửi lệnh giao dự án, dự án sẽ hiện sau ít giây', 'pin'); } });
      return; }
    const p = W.createProject(Object.assign(o, { owner: me(), manual: true })); persist(); done(p); });
  $('#modal').classList.add('on'); $('#scrim').classList.add('on'); setTimeout(() => $('#nTopic').focus(), 50);
});
$('#modal').addEventListener('click', e => { if (e.target.closest('[data-x]')) closeAll(); if (e.target.closest('[data-nw=many]') && $('#nTeam')) return BA.many({ team: $('#nTeam').value }); const c = e.target.closest('[data-copy]'); if (c) { (navigator.clipboard ? navigator.clipboard.writeText(c.dataset.copy) : Promise.reject()).then(() => toast('Đã chép', 'check'), () => toast('Không chép được, hãy bôi đen để chép', 'alarm')); } });

/* command palette */
function palette() {
  lastFocus = document.activeElement;
  $('#modal').innerHTML = `<div class="pin">${I('search', 18)}<input id="palI" role="combobox" aria-expanded="true" aria-controls="palR" aria-label="Tìm kiếm" autocomplete="off" placeholder="Tìm dự án, công việc, nhân sự, trang…"><kbd>Esc</kbd></div><div class="res" id="palR" role="listbox"></div>
   <div class="ft"><span><kbd>↑</kbd> <kbd>↓</kbd> chọn</span><span><kbd>Enter</kbd> mở</span><span><kbd>G</kbd> rồi <kbd>P</kbd> tới Dự án</span><span><kbd>?</kbd> phím tắt</span></div>`;
  $('#modal').classList.add('on', 'pal'); $('#scrim').classList.add('on');
  let items = [], sel = 0;
  /* every word typed must appear, with or without Vietnamese marks; a code found exactly comes first */
  const run = () => { const v = vfold($('#palI').value).trim(), ws = v.split(/\s+/).filter(Boolean), hit = (...s) => { const x = vfold(s.join(' ')); return ws.every(w => x.includes(w)); };
    const groups = [['Dự án', S.projects.filter(p => hit(p.code, p.topic, TEAM[p.team].short)).slice(-6).reverse().map(p => ({ i: 'folder', l: p.code + ' · ' + p.topic, s: TEAM[p.team].short + ' · ' + W.PSTATUS[p.status], f: () => go('#/project/' + p.id) }))],
      ['Công việc', S.tasks.filter(t => v && hit(t.code, t.title, nm(t.assignee))).sort((a, b) => (vfold(b.code) === v) - (vfold(a.code) === v) || (a.status === 'done') - (b.status === 'done') || b.created - a.created).slice(0, 6).map(t => ({ i: 'checks', l: t.code + ' · ' + W.stageName(t), s: W.P(t.pid).topic, f: () => openTask(t.id) }))],
      ['Nhân sự', W.PEOPLE.filter(p => v && hit(p.name, p.title)).slice(0, 6).map(p => ({ i: 'user', l: p.name, s: p.title, f: () => openPerson(p.id) }))],
      ['Trang', Object.entries(ROUTES).filter(([k, [l]]) => k !== 'project' && hit(l)).map(([k, [l]]) => ({ i: 'arrow', l: l, s: '', f: () => go('#/' + k) }))]];
    items = groups.flatMap(g => g[1]); sel = Math.max(0, Math.min(sel, items.length - 1)); let n = 0;
    $('#palR').innerHTML = groups.filter(g => g[1].length).map(([g, l]) => `<div class="grp">${g}</div>` + l.map(x => { const i = n++; return `<div class="it ${i === sel ? 'on' : ''}" role="option" aria-selected="${i === sel}" data-i="${i}">${I(x.i)}<span>${esc(x.l)}</span><small>${esc(x.s)}</small></div>`; }).join('')).join('') || empty('search', 'Không tìm thấy', 'Thử từ khóa khác');
    const on = $('#palR .it.on'); if (on) on.scrollIntoView({ block: 'nearest' }); };
  const pickI = i => { const x = items[i]; if (!x) return; $('#modal').classList.remove('on', 'pal'); $('#scrim').classList.remove('on'); lastFocus = null; x.f(); };
  $('#palI').addEventListener('input', () => { sel = 0; run(); });
  $('#palI').addEventListener('keydown', e => { if (e.key === 'ArrowDown') { sel++; run(); e.preventDefault(); } if (e.key === 'ArrowUp') { sel = Math.max(0, sel - 1); run(); e.preventDefault(); }
    if (e.key === 'Enter') { e.preventDefault(); if (e.isComposing || e.keyCode === 229) return; pickI(sel); } });
  $('#palR').addEventListener('click', e => { const it = e.target.closest('.it'); if (it) pickI(+it.dataset.i); }); run(); setTimeout(() => $('#palI').focus(), 30);
}
function keysHelp() {
  lastFocus = document.activeElement; $('#modal').classList.remove('pal');
  const r = (l, k) => `<span>${l}</span><span>${k.map(x => `<kbd>${x}</kbd>`).join(' ')}</span>`;
  $('#modal').innerHTML = `<div class="mh"><h2>${I('keyboard', 18)} Phím tắt</h2><button class="icon-btn" style="margin-left:auto" data-x aria-label="Đóng (Esc)">${I('x', 18)}</button></div><div class="mb"><div class="keys">
   ${r('Tìm nhanh mọi thứ', ['Ctrl', 'K'])}${r('Tìm nhanh', ['/'])}${r('Giao dự án mới', ['N'])}${r('Hôm nay', ['G', 'H'])}${r('Tổng quan', ['G', 'O'])}${r('Bảng tin', ['G', 'F'])}${r('Dự án', ['G', 'P'])}${r('Kanban', ['G', 'K'])}${r('Danh sách công việc', ['G', 'V'])}${r('Chat nội bộ', ['G', 'C'])}${r('Việc của tôi', ['G', 'M'])}${r('Lịch hạn chót', ['G', 'L'])}${r('Lịch đăng kênh', ['G', 'D'])}${r('Khối lượng công việc', ['G', 'U'])}${r('Chờ tôi duyệt', ['G', 'A'])}${r('Thành phẩm', ['G', 'T'])}${r('Báo cáo', ['G', 'R'])}${r('Mở thẻ đang chọn', ['Enter'])}${r('Đóng cửa sổ', ['Esc'])}${r('Xem phím tắt', ['?'])}</div>
   <p class="small mut" style="margin:0">Trên Kanban có thể kéo thẻ sang cột khác, hoặc bấm nút thao tác nhanh trên thẻ (Nhận / Nộp / Duyệt) nếu dùng bàn phím hay màn hình cảm ứng.</p></div>`;
  $('#modal').classList.add('on'); $('#scrim').classList.add('on'); setTimeout(() => $('#modal [data-x]').focus(), 30);
}
$('#searchB').addEventListener('click', palette); $('#searchB').addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); palette(); } });
$('#keysB').addEventListener('click', keysHelp);
function trap(e) { const box = $('#modal').classList.contains('on') ? $('#modal') : $('#drawer').classList.contains('on') ? $('#drawer') : null; if (!box) return;
  const f = [...box.querySelectorAll('button,a[href],input,select,textarea,summary,[tabindex]:not([tabindex="-1"])')].filter(x => !x.disabled && x.offsetParent !== null); if (!f.length) return;
  const a = f[0], z = f[f.length - 1], ae = document.activeElement;
  if (!box.contains(ae)) { e.preventDefault(); a.focus(); } else if (e.shiftKey && ae === a) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && ae === z) { e.preventDefault(); a.focus(); } }
const GO = { h: 'today', o: 'overview', f: 'feed', p: 'projects', k: 'kanban', m: 'my', a: 'approvals', t: 'outputs', r: 'reports', w: 'workflow', s: 'org', l: 'calendar', n: 'people', u: 'workload', v: 'tasks', c: 'chat', d: 'posts' };
let gAt = 0;
document.addEventListener('keydown', e => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); return palette(); }
  if (e.key === 'Escape') { closeAll(); return; }
  if (e.key === 'Tab') return trap(e);
  const tg = e.target;
  if ((e.key === 'Enter' || e.key === ' ') && tg.matches && tg.matches('[tabindex="0"][data-t],[tabindex="0"][data-p],[tabindex="0"][data-person]')) { e.preventDefault(); tg.click(); return; }
  if (e.ctrlKey || e.metaKey || e.altKey || e.isComposing || /INPUT|SELECT|TEXTAREA/.test(tg.tagName) || tg.isContentEditable) return;
  if ($('#modal').classList.contains('on') || $('#drawer').classList.contains('on')) return;
  const k = e.key.toLowerCase();
  if (gAt && Date.now() - gAt < 1200 && GO[k]) { gAt = 0; e.preventDefault(); return go('#/' + GO[k]); }
  gAt = 0;
  if (k === 'g') { gAt = Date.now(); return; }
  if (e.key === '/') { e.preventDefault(); return palette(); }
  if (e.key === '?') { e.preventDefault(); return keysHelp(); }
  if (k === 'n' && !$('#newB').disabled) { e.preventDefault(); $('#newB').click(); }
});

/* ---------- live loop ---------- */
let last = performance.now(), lastSave = 0, lastRender = 0;
const LIVE = { today: 1, overview: 1, feed: 1, projects: 1, project: 1, kanban: 1, my: 1, org: 1, calendar: 1, workload: 1, tasks: 1 };
let lastPull = 0;
setInterval(() => {
  const now = performance.now(), dt = Math.min(5000, now - last); last = now;
  if (RW) { S = W.S; S.clock = RW.now(); if (RW.poll) RW.poll(); }
  else if (Sync && Sync.mode === 'offline') { if (now - lastPull > 5000) { lastPull = now; Sync.init().then(m => { if (m !== 'offline') ready(m); }); } }
  else if (!shared()) W.tick(dt);
  else {
    if (Sync.lead) Sync.tick(dt); /* this tab runs the company clock */
    if (now - lastPull > (document.hidden ? 30000 : Sync.lead || Sync.out.some(o => o.st === 'queued') ? 4000 : 8000) && !Sync.busy) { lastPull = now; Sync.pull().then(r => { S = W.S; if (r === 'changed') lastRender = 0; if (r === 'bad_key') keyModal(); }); }
  }
  badges(); chatEnsure(); chatPull(); if (route === 'chat') chatPaint(); else if (now % 2000 < 500) chatBadge();
  if (now - lastSave > 3000) { lastSave = now; persist(); }
  const busy = dragging || (document.activeElement && view.contains(document.activeElement) && /INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName));
  if (LIVE[route] && !busy && !still() && now - lastRender > (RW ? 15000 : S.auto.on ? 2500 : 8000)) { lastRender = now; render(); }
  if (drawerT) { const t = W.T(drawerT); const ae = document.activeElement; if (t && $('#drawer').dataset.sig !== sig(t) && !held() && !(ae && $('#drawer').contains(ae) && /INPUT|TEXTAREA/.test(ae.tagName))) openTask(drawerT, true); }
}, 500);
window.addEventListener('beforeunload', persist);
window.addEventListener('storage', e => { if (e.key === W.KEY && e.newValue) { /* another tab changed data */ } });

/* ---------- shared company data ---------- */
function stripPaint() { const el = $('#spaceS'); if (!el) return; const h = RW ? FL.strip() : ''; if (el.dataset.h !== h) { el.dataset.h = h; el.innerHTML = h; } el.hidden = !h; }
function syncBadge() { const el = $('#syncS'); if (!el) return;
  if (RW) { stripPaint(); const src = srcInfo(); document.querySelectorAll('.srcl').forEach(x => { if (x.textContent !== src.t) x.textContent = src.t; x.dataset.c = src.c; }); el.className = 'sync ' + src.c; el.querySelector('b').textContent = src.t.split(' · ')[0]; el.querySelector('small').textContent = 'Bấm để đổi chế độ làm việc'; return; }
  if (!Sync) return;
  const m = Sync.mode, ago = Sync.lastOk ? Math.round((Date.now() - Sync.lastOk) / 1000) : 0;
  const src = srcInfo(); document.querySelectorAll('.srcl').forEach(x => { x.textContent = src.t; x.dataset.c = src.c; x.title = src.more || ''; });
  el.className = 'sync ' + (m === 'shared' ? (ago > 30 ? 'warn' : 'ok') : m === 'offline' ? 'warn' : 'loc');
  el.querySelector('b').textContent = src.t;
  el.querySelector('small').textContent = m === 'shared' ? (ago > 30 ? 'Mất kết nối ' + ago + ' giây' : 'Đã đồng bộ · ' + (ago < 3 ? 'vừa xong' : ago + ' giây trước') + (Sync.lead ? ' · máy này giữ đồng hồ' : '')) : m === 'offline' ? 'Đang thử kết nối lại…' : m === 'need-key' ? 'Bấm để nhập mã công ty' : Sync.reason === 'no_work_key' ? 'Quản trị chưa bật lưu chung' : 'Lưu trong trình duyệt này'; }
function keyModal() {
  try { sessionStorage.setItem('3s-key-later', '1'); } catch (e) {}
  if (!$('#drawer').classList.contains('on')) lastFocus = document.activeElement; $('#modal').classList.remove('pal');
  $('#modal').innerHTML = `<div class="mh"><h2>${I('users', 18)} Kết nối dữ liệu chung công ty</h2><button class="icon-btn" style="margin-left:auto" data-x aria-label="Đóng (Esc)">${I('x', 18)}</button></div><div class="mb">
   <p class="small mut" style="margin:0">Nhập mã công ty để mọi người cùng xem và làm trên một bộ dự án. Mã do quản trị đặt trên máy chủ Cloudflare (biến <b>WORK_KEY</b>) và chỉ lưu trên trình duyệt này.</p>
   <div class="fld"><label for="kIn">Mã công ty</label><input class="inp" id="kIn" type="password" autocomplete="current-password" aria-describedby="kErr"><span class="err" id="kErr" role="alert"></span></div>
   <div class="acts" style="justify-content:flex-end"><button class="btn" data-x>Dùng dữ liệu mẫu trên máy</button><button class="btn pri" id="kGo">${I('check')} Kết nối</button></div></div>`;
  $('#modal').classList.add('on'); $('#scrim').classList.add('on'); setTimeout(() => $('#kIn').focus(), 50);
  const go1 = async () => { const v = $('#kIn').value.trim(); if (v.length < 6) { $('#kErr').textContent = 'Mã có ít nhất 6 ký tự'; return; }
    const b = $('#kGo'); b.disabled = true; b.textContent = 'Đang kết nối…'; Sync.key = v;
    const r = await Sync.pull(true);
    if (r === 'changed' || r === 'same') { S = W.S; closeAll(true); fillMe(); render(); syncBadge(); taskFromUrl(); planFromUrl(); toast('Đã kết nối dữ liệu chung — mọi người cùng thấy một bộ dự án', 'check'); }
    else { Sync.key = ''; Sync.mode = 'need-key'; b.disabled = false; b.innerHTML = I('check') + ' Kết nối'; $('#kErr').textContent = r === 'bad_key' ? 'Mã không đúng' : 'Không kết nối được máy chủ, thử lại sau'; } };
  $('#kGo').addEventListener('click', go1); $('#kIn').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); if (!e.isComposing && e.keyCode !== 229) go1(); } });
}
$('#syncS').addEventListener('click', () => {
  if (RW) return FL.spaces(); if (!Sync) return;
  if (Sync.mode === 'need-key') return keyModal();
  if (Sync.mode === 'shared') { if (confirm('Ngắt kết nối dữ liệu chung trên trình duyệt này? Bạn sẽ cần nhập lại mã công ty.')) { Sync.key = ''; Sync.mode = 'need-key'; S = W.load(); fillMe(); render(); toast('Đã ngắt kết nối, đang dùng dữ liệu riêng máy này', 'user'); } return; }
  toast(Sync.reason === 'no_work_key' ? 'Quản trị cần đặt biến WORK_KEY (mã công ty) trên máy chủ Cloudflare để bật dữ liệu chung' : 'Trang đang chạy không có máy chủ, dữ liệu chỉ lưu trên máy này', 'users');
});

/* the source of the data is settled first; only then is a linked task looked up, so a slow start never opens a sample task by mistake */
function ready(m) {
  booted = true; S = W.S; fillMe(); render(); syncBadge();
  if (AC) AC.gate(); if (RW && RW.space === 'ops' && m !== 'on') return; if (q.task) taskFromUrl(); else if (q.giao === '1' && m !== 'need-key') planFromUrl(); else if (m === 'need-key' && !sessionStorage.getItem('3s-key-later')) keyModal();
  if (m === 'shared') toast('Đang dùng dữ liệu chung của công ty', 'users');
}
document.addEventListener('click', e => { if (e.target.closest('[data-spaces]')) FL.spaces(); });
document.body.dataset.space = RW ? RW.space : 'sim';
/* a command that waited for the network has now been saved: say so, and only now drop the words kept for it */
const sentLater = it => { const b = it.b, x = { submit: ['sub-' + b.t + '-', 'plan-' + b.t], approve: ['note-' + b.t], rework: ['note-' + b.t], comment: ['cmt-' + b.t], create: ['new-'], quick: ['new-'] }[b.op] || []; RW.drafts(RW.me).forEach(k => { if (x.some(p => k.startsWith('3s-draft-ops-' + RW.me + '-' + p))) localStorage.removeItem(k); }); toast('Đã lưu: ' + esc(it.label), 'check'); };
if (RW) RW.on((k, x) => { S = W.S; if (k === 'status') return stripPaint(); if (k === 'gate') { if (AC) AC.gate(); return stripPaint(); } if (k === 'done') return sentLater(x); fillMe(); if (dragging) return; if (!still()) render(); stripPaint(); if (drawerT && !held()) W.T(drawerT) ? openTask(drawerT, true) : missingTask(drawerT); });
parse(); shown = baseHash(); visit = (history.state && history.state.k) || Date.now(); history.replaceState({ k: visit }, '', location.hash || '#/today');
fillMe(); render(true); syncBadge();
if (RW) RW.init().then(ready, () => ready('local')); else if (Sync) { Sync.canLead = true; Sync.onRefused = o => toast('Một thao tác không được áp dụng: ' + esc((ERR[o.err] || o.err).replace(/^./, c => c.toLowerCase())), 'alarm'); Sync.init().then(ready, () => ready('local')); } else ready('local');
})();
