/* 3S Work, real operation: notices on this phone or computer, also when 3S Work is closed. The server side is worker/push.mjs, showing them is in sw.js.
   Every device is switched on by the person who uses it, with one press; nothing asks for permission by itself.
   Kept in this browser: `3s-push` = {me, h, at}: who switched it on, the device's number, when the server last confirmed it. */
(function (G) {
'use strict';
G.W3SPush = (U, FL) => {
const { $, esc, I, toast, fdate } = U, O = G.W3SOps, ST = G.W3SStore, KEY = '3s-push', LATER = '3s-push-later', DAY = 864e5, err = e => ST.ERR[e] || 'Chưa làm được. Hãy thử lại.';
Object.assign(ST.ERR, { push_host: 'Trình duyệt này dùng dịch vụ thông báo chưa được hỗ trợ. Hãy dùng Chrome, Edge, Firefox hoặc Safari.', push_gone: 'Thiết bị này không còn nhận được thông báo. Hãy bật lại.', push_wait: 'Vừa gửi thử xong. Đợi vài giây rồi thử lại.', push_fail: 'Dịch vụ thông báo của trình duyệt đang bận. Hãy thử lại sau ít phút.', push_no: 'Trình duyệt chưa cho phép thông báo.', push_slow: 'Trình duyệt chưa kết nối được dịch vụ thông báo. Kiểm tra mạng rồi thử lại.' });
const ua = navigator.userAgent, IOS = /iPhone|iPad|iPod/.test(ua) || (/Mac/.test(ua) && navigator.maxTouchPoints > 1), APP = navigator.standalone === true || matchMedia('(display-mode:standalone)').matches, SW = navigator.serviceWorker, able = !!(SW && G.PushManager && G.Notification && G.isSecureContext);
const read = () => { try { const x = JSON.parse(ST.get(KEY) || 'null'); return x && x.h ? x : null; } catch (e) { return null; } }, keep = x => ST.put(KEY, x ? JSON.stringify(x) : null);
/* chat: open in a real browser · install: iPhone and iPad allow notices only for an app on the Home Screen · none · blocked · off · on */
const state = () => ST.inApp ? 'chat' : !able ? (IOS && !APP ? 'install' : 'none') : Notification.permission === 'denied' ? 'blocked' : Notification.permission === 'granted' && (read() || {}).me === O.me ? 'on' : 'off';
const slow = (p, ms) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error('slow')), ms))]), un = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
const sub = async () => { const r = await SW.getRegistration(); return r ? r.pushManager.getSubscription() : null; }, post = b => O.call('push', { ...b, as: O.me });
const same = (a, b) => !!a && a.byteLength === b.byteLength && new Uint8Array(a).every((x, i) => x === b[i]);

/* what this device has already seen: shared with the service worker, so that a notice read here is not shown again */
const memo = async o => { const c = await caches.open('3s-news'), r = await c.match('memo'), was = r ? await r.json().catch(() => ({})) : {}; await c.put('memo', new Response(JSON.stringify({ ...was, ...o }))); };
/* in front of the person: a window that only lies visible beside another program does not count, there the notice still has to appear */
const front = () => !document.hidden && (document.hasFocus() || matchMedia('(hover:none)').matches), tail = s => s.endpoint.slice(-32);
let last = '';
async function seen(clear) {
  if (state() !== 'on' || !front() || !O.c.lc) return; const k = O.c.lc + '.' + O.c.cc; if (k === last && !clear) return; last = k;
  try { await memo({ l: O.c.lc, c: O.c.cc || 0, n: 0 }); if (navigator.clearAppBadge) navigator.clearAppBadge().catch(() => {}); const r = await SW.getRegistration(); if (r) (await r.getNotifications()).forEach(n => { if (n.tag !== 'test') n.close(); }); } catch (e) {}
}

/* ---------- on and off ---------- */
/* asking comes first, while the press is still fresh: Safari refuses a question that comes later */
async function on() {
  const p = await Notification.requestPermission(); if (p !== 'granted') return 'push_no'; const j = await O.call('push?h='); if (!j.ok) return j.error; const key = un(j.key);
  try { await SW.register('sw.js'); const r = await slow(SW.ready, 20000); let s = await r.pushManager.getSubscription(); if (s && !same(s.options.applicationServerKey, key)) { await s.unsubscribe(); s = null; } if (!s) s = await slow(r.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key }), 20000);
    const a = await post({ act: 'on', url: s.endpoint }); if (!a.ok) { s.unsubscribe().catch(() => {}); return a.error; } keep({ me: O.me, h: a.h, u: tail(s), at: Date.now() }); last = ''; await seen(true); return ''; }
  catch (e) { return e && e.name === 'NotAllowedError' ? 'push_no' : 'push_slow'; }
}
async function drop() { const m = read(); keep(null); try { const s = await sub(); if (s) await s.unsubscribe(); if (navigator.clearAppBadge) navigator.clearAppBadge().catch(() => {}); } catch (e) {} return m ? m.h : ''; }
async function off() { const h = (read() || {}).h; if (h) { const j = await post({ act: 'off', h }); if (!j.ok) return j.error; } await drop(); return ''; }
/* once per visit after signing in. The browser may have renewed the address, the server may have forgotten it, or somebody else used this browser before */
let checked = false;
async function check() {
  if (checked || !able || O.mode !== 'on') return; checked = true; const m = read(); if (!m) return; let s = null; try { s = await sub(); } catch (e) { return; }
  if (m.me !== O.me) { post({ act: 'off', h: m.h }); await drop(); return U.render(); }
  if (!s || Notification.permission !== 'granted') { if (Notification.permission === 'granted') { post({ act: 'off', h: m.h }); keep(null); U.render(); } return; }
  const moved = m.u !== tail(s); if (!moved && Date.now() - m.at < DAY / 2) return seen(); const j = moved ? { ok: true, on: false } : await post({ act: 'still', h: m.h });
  if (j.ok && !j.on) { const a = await post({ act: 'on', url: s.endpoint }); if (a.ok) { keep({ me: O.me, h: a.h, u: tail(s), at: Date.now() }); if (a.h !== m.h) post({ act: 'off', h: m.h }); } else { keep(null); U.render(); } } else if (j.ok) keep({ ...m, at: Date.now() }); seen();
}

/* ---------- the screen ---------- */
const KIND = [['w', 'Việc và duyệt', 'Có việc mới, bản chờ bạn duyệt, việc cần sửa, đổi hạn'], ['c', 'Trao đổi trong việc', 'Bình luận ở việc bạn làm hoặc duyệt'], ['d', 'Tin nhắn riêng', 'Chỉ tin gửi riêng cho bạn, không báo tin nhóm'], ['m', 'Tóm tắt đầu ngày', '8 giờ sáng, thứ Hai đến thứ Sáu, khi còn việc cần làm'], ['q', 'Yên lặng ban đêm', 'Từ 21 giờ đến 7 giờ không báo, sáng hôm sau báo lại']];
const share = '<svg class="i" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 15V3M8 6.5 12 2.8l4 3.7M7 10H5v11h14V10h-2"/></svg>';
const steps = l => `<ol class="pus">${l.map((x, i) => `<li><span class="obn">${i + 1}</span><div>${x}</div></li>`).join('')}</ol>`;
const TELL = { chat: () => '<p>Trang đang mở bên trong ứng dụng chat nên chưa nhận được thông báo. Hãy mở 3S Work bằng Chrome hoặc Safari.</p>', none: () => `<p>Trình duyệt này chưa hỗ trợ thông báo.${IOS ? ' iPhone và iPad cần iOS 16.4 trở lên.' : ' Hãy dùng Chrome, Edge, Firefox hoặc Safari bản mới.'}</p>`,
  install: () => `<p>Trên iPhone và iPad, 3S Work cần nằm ở màn hình chính thì mới báo được.</p>${steps([`Trong Safari, bấm nút Chia sẻ ${share}`, 'Chọn <b>Thêm vào MH chính</b>, rồi bấm Thêm', 'Mở <b>3S Work</b> từ biểu tượng mới và đăng nhập lại bằng khóa truy cập', 'Vào Tài khoản, bấm <b>Bật thông báo</b>'])}<p class="small mut">Cần iOS 16.4 trở lên.</p>`,
  blocked: () => `<p>Bạn đã chặn thông báo của trang này nên 3S Work không hỏi lại được.</p>${steps(IOS ? ['Mở <b>Cài đặt</b> của máy, chọn <b>Thông báo</b>', 'Chọn <b>3S Work</b>, bật <b>Cho phép thông báo</b>', 'Quay lại đây'] : ['Bấm biểu tượng bên trái địa chỉ trang', 'Tìm mục <b>Thông báo</b>, chọn <b>Cho phép</b>', 'Tải lại trang'])}` };
const intro = '<p>Điện thoại hoặc máy tính này sẽ báo khi có việc mới, bản chờ bạn duyệt hoặc tin nhắn riêng, kể cả khi bạn không mở 3S Work.</p>';
async function open() {
  const s = state(), f = FL.dlg('bell', 'Thông báo trên thiết bị này', s === 'on' ? '<p class="mut" role="status">Đang tải…</p>' : TELL[s] ? TELL[s]() : `${intro}<button type="button" class="btn pri" data-pu="on">${I('bell', 16)} Bật thông báo</button><p class="small mut">Trình duyệt sẽ hỏi, hãy chọn Cho phép. Nội dung chỉ hiện khi bạn đang đăng nhập.</p>`);
  f.dataset.push = '1'; f.addEventListener('click', press); f.addEventListener('change', async e => { const o = {}; f.querySelectorAll('[data-po]').forEach(x => { o[x.dataset.po] = x.checked ? 1 : 0; }); const j = await post({ act: 'set', h: (read() || {}).h, o }), x = $('#flE'); if (j.ok) { if (x) x.textContent = ''; } else { if (x) x.textContent = 'Chưa lưu được: ' + err(j.error); e.target.checked = !e.target.checked; } });
  if (s !== 'on') return; const j = await O.call('push?h=' + read().h); if (!document.contains(f)) return; if (!j.ok) { f.firstElementChild.textContent = err(j.error); return; } if (!j.on) { keep(null); U.render(); return open(); }
  const oth = j.list.filter(x => x.h !== read().h), my = j.list.find(x => x.h === read().h);
  f.firstElementChild.outerHTML = `<div class="puh"><span class="dcs ok">Đang bật</span><b>${esc(my.dev)}</b><button type="button" class="btn sm" data-pu="test">Gửi thử</button></div><div class="pul">${KIND.map(([k, t, d]) => `<label><span><b>${t}</b><small class="mut">${d}</small></span><input type="checkbox" role="switch" class="pusw" data-po="${k}" ${j.o[k] ? 'checked' : ''}></label>`).join('')}</div>${oth.length ? `<h3 class="puo">Thiết bị khác của bạn</h3><ul class="obx">${oth.map(x => `<li><div><b>${esc(x.dev)}</b><small class="mut">dùng gần nhất ${fdate(x.at)}</small></div><button type="button" class="btn sm" data-pu="rm" data-h="${x.h}">Ngừng báo</button></li>`).join('')}</ul>` : ''}<div class="acts"><button type="button" class="btn" data-pu="off">Tắt trên thiết bị này</button></div>`; f.querySelector('[data-pu=test]').focus();
}
async function press(e) {
  const b = e.target.closest('[data-pu]'); if (!b) return; const k = b.dataset.pu, x = $('#flE'); if (k === 'open') return open(); if (k === 'later') { ST.put(LATER, Date.now()); return U.render(); }
  b.disabled = true; if (x) x.textContent = ''; const r = k === 'on' ? await on() : k === 'off' ? await off() : await post(k === 'rm' ? { act: 'off', h: b.dataset.h } : { act: 'test', h: (read() || {}).h }).then(j => j.ok ? '' : j.error); if (document.contains(b)) b.disabled = false;
  if (r) { if (r === 'push_gone') { keep(null); U.render(); } if (r === 'push_no' && state() === 'blocked') return open(); return x && document.contains(x) ? x.textContent = err(r) : toast(esc(err(r)), 'alarm'); }
  if (k === 'on') { U.render(); toast('Đã bật thông báo trên thiết bị này', 'bell'); return open(); } if (k === 'off') { U.render(); U.closeAll(); return toast('Đã tắt thông báo trên thiết bị này', 'bell'); } if (k === 'rm') return open(); toast('Đã gửi. Thông báo sẽ hiện trong vài giây.', 'bell');
}
document.addEventListener('click', e => { const b = e.target.closest('[data-pu]'); if (b && !b.closest('[data-push]')) press(e); });

/* one line on "Hôm nay" for whoever has not switched it on; "Để sau" hides it for two weeks */
const strip = () => { const s = state(); return (s === 'off' || s === 'install') && Date.now() - (+ST.get(LATER) || 0) > 14 * DAY ? `<section class="card pun" aria-label="Thông báo">${I('bell', 20)}<div><b>Biết ngay khi có việc mới</b><p>Bật thông báo trên ${matchMedia('(hover:none)').matches ? 'điện thoại' : 'máy'} này, không cần mở 3S Work thường xuyên.</p></div><div class="acts"><button type="button" class="btn sm" data-pu="later">Để sau</button><button type="button" class="btn sm pri" data-pu="open">${s === 'install' ? 'Xem cách bật' : 'Bật thông báo'}</button></div></section>` : ''; };
const foot = () => { const s = state(); return `<div class="bpush">${I('bell', 14)}<span>Báo trên thiết bị này: <b>${s === 'on' ? 'đang bật' : 'chưa bật'}</b></span><button type="button" class="btn sm" data-pu="open">${s === 'on' ? 'Tùy chỉnh' : 'Bật'}</button></div>`; };

/* a push reached this browser while the page is open: fetch at once instead of waiting for the next minute, and say it in the page */
if (SW) SW.addEventListener('message', e => { const m = e.data || {}; if (O.mode !== 'on') return;
  if (m.k === '3s-go') { Promise.race([O.pull(), new Promise(r => setTimeout(r, 4000))]).then(() => { location.hash = m.hash; }); return; } if (m.k !== '3s-news') return; O.pull();
  if (front()) (m.items || []).filter(x => !x.t).slice(0, 2).forEach(x => toast(`<b>${esc(x.title)}</b><br>${esc(x.body.slice(0, 120))}`, 'bell')); });
O.on(k => { if (k === 'data' || k === 'gate') seen(); }); G.addEventListener('focus', () => seen(true)); document.addEventListener('visibilitychange', () => { if (!document.hidden) setTimeout(() => seen(true), 400); });
return { state, open, check, strip, foot, drop, hash: () => (read() || {}).h || '' };
};
})(window);
