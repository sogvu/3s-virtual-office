/* 3S Work: the publishing calendar. Which video goes out on which of the company's channels, on what day and at what hour.
   The dates themselves come from W3S.postOf (work-core.js), their state and the free hours from work-selectors.js, and what may be changed from
   the rules, so the simulation, the trial area and real work all show the same page. `U` = helpers lent by work-ui.js. */
(function (G) {
'use strict';
G.W3SPosts = U => {
const { W, $, esc, I, nm, toast, empty, TEAM, me, view, CV, cvi, FL } = U, Q = G.W3SSel, R = G.W3SRules, HOUR = 36e5, DAY = 24 * HOUR;
const S = () => W.S, now = () => S().clock, pad = n => String(n).padStart(2, '0'), at0 = ts => new Date(ts + Q.TZ), dayTs = d => Q.onDay(d, 0);
const DOW = ['Chủ Nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'], DS = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'], dow = d => at0(dayTs(d)).getUTCDay();
const dm = ts => `${pad(at0(ts).getUTCDate())}/${pad(at0(ts).getUTCMonth() + 1)}`, hm = ts => `${pad(at0(ts).getUTCHours())}:${pad(at0(ts).getUTCMinutes())}`, iso = ts => at0(ts).toISOString().slice(0, 10);
const dayName = d => { const n = d - Q.dayOf(now()); return n === 0 ? 'Hôm nay' : n === 1 ? 'Ngày mai' : n === -1 ? 'Hôm qua' : DOW[dow(d)]; }, when = ts => `${hm(ts)} · ${dayName(Q.dayOf(ts))} ${dm(ts)}`;
const YT = '<i class="ytp" aria-hidden="true"></i>', ICO = { live: 'check', ready: 'send', make: 'play', risk: 'alarm', miss: 'alarm', none: 'clock' };
const mark = c => c && c !== 'other' ? YT : I('film', 14), chName = c => c ? W.channelName(c) : 'Chưa rõ kênh', state = x => `<span class="pst s-${x.st}">${I(ICO[x.st], 12)}${Q.POST[x.st]}</span>`;
const step = x => x.live || x.p.status === 'done' ? '' : x.p.status === 'pause' ? 'Dự án tạm dừng' : x.cur ? W.stageName(x.cur) + ' · ' + nm(x.cur.assignee) : '';

/* ---------- what there is ---------- */
const item = p => { const x = W.postOf(p); return x && { ...x, id: p.id, p, st: Q.postState(x, now()) }; };
const items = () => S().projects.filter(p => !p.archived).map(item).filter(Boolean);
const CT = { team: id => TEAM[id] }, who = () => W.PERSON[me()] || {}, boss = p => R.can.manage(who(), p, CT);
const may = p => S().real ? R.can.post(who(), p, CT, W.T(p.cur)) : !W.policy({ op: 'post', p: p.id }, me());
const mine = x => [x.p.owner, x.p.lead, ...(S().real ? (x.p.stages || []).map(s => s.assignee) : []), ...W.tasksOf(x.id).map(t => t.assignee)].includes(me());
const byTime = (a, b) => a.at - b.at || (a.id < b.id ? -1 : 1), waits = x => !x.live && x.p.status !== 'done' && (x.st === 'none' || x.st === 'miss');
const pick = q => { const l = items(); return { all: l, list: l.filter(x => (!q.team || x.p.team === q.team) && (!q.ch || x.channel === q.ch) && (q.mine !== '1' || mine(x))) }; };
/* the address keeps the Monday of the week that is shown, so a reload, Back from another page and a sent link all give the same week */
const weekOf = q => { const d = /^\d{4}-\d\d-\d\d$/.test(q.w || '') ? Date.parse(q.w + 'T00:00:00Z') / DAY : NaN, m = Q.monday(now()); return Number.isFinite(d) && Math.abs(d - m) < 800 ? d - (d + 3) % 7 : m; };

/* ---------- pieces ---------- */
const pic = p => cvi(CV(p, 1));
function card(x, long) {
  const ok = !x.live && may(x.p), t = x.at ? hm(x.at) : '';
  return `<div class="vk s-${x.st}${long ? ' long' : ''}" role="button" tabindex="0" data-post="${x.id}" data-key="vk-${x.id}" ${ok ? 'draggable="true"' : ''} aria-label="${esc(`${t ? t + ', ' : ''}${x.p.topic}, ${chName(x.channel)}, ${Q.POST[x.st]}`)}"><span class="vki">${pic(x.p)}${t ? `<em>${t}</em>` : ''}</span><span class="vkt"><b>${esc(x.p.topic)}</b>${long && x.at ? `<small class="vkc">${mark(x.channel)}${esc(chName(x.channel))}</small>` : ''}${state(x)}${long && step(x) ? `<small>${esc(step(x))}</small>` : ''}</span></div>`;
}
const wide = matchMedia('(min-width: 1180px)'); wide.addEventListener('change', () => { if (U.route() === 'posts') U.render(); });
const chOpts = (v, first, all) => `<option value="">${first}</option>${W.CHANNELS.map(c => `<option value="${c.id}" ${v === c.id ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}${all ? `<option value="other" ${v === 'other' ? 'selected' : ''}>Kênh khác</option>` : ''}`;

/* ---------- the page ---------- */
function page() {
  const q = U.q(), t0 = now(), day0 = Q.dayOf(t0), mon = weekOf(q), days = Array.from({ length: 7 }, (_, i) => mon + i), { all, list } = pick(q), on = x => x.at != null && Q.dayOf(x.at) >= mon && Q.dayOf(x.at) < mon + 7;
  const wk = list.filter(on).sort(byTime), wait = list.filter(waits).sort((a, b) => (b.st === 'miss') - (a.st === 'miss') || a.p.due - b.p.due), n = k => wk.filter(x => x.st === k).length, canAny = all.some(x => !x.live && may(x.p));
  const bar = `<div class="toolbar pcb"><div class="calnav"><button type="button" class="btn sm" data-pw="-7" aria-label="Tuần trước">‹</button><b>${dm(dayTs(mon))} – ${dm(dayTs(mon + 6))}</b><button type="button" class="btn sm" data-pw="7" aria-label="Tuần sau">›</button>${mon === Q.monday(t0) ? '' : '<button type="button" class="btn sm" data-pw="0">Tuần này</button>'}</div>
   <select class="inp" data-pf="ch" aria-label="Lọc theo kênh">${chOpts(q.ch, 'Tất cả kênh', true)}</select><select class="inp" data-pf="team" aria-label="Lọc theo nhóm">${U.teamOpts(q.team || '')}</select><button type="button" class="btn sm" data-pmine aria-pressed="${q.mine === '1'}">${I('user', 14)} Video của tôi</button>
   <span class="pcr">${U.canMany() ? `<button type="button" class="btn" data-bx="many" data-team="${q.team || ''}">${I('list', 15)} Giao cả loạt</button>` : ''}${canAny ? `<button type="button" class="btn pri" data-post="">${I('plus', 15)} Xếp lịch</button>` : ''}<button type="button" class="btn" data-xls="posts">${I('file', 15)} Xuất Excel</button></span></div>`;
  if (!all.length) return `<div class="card">${empty('film', 'Chưa có dự án video nào', S().real ? 'Giao một dự án theo quy trình “Sản xuất video YouTube”, video sẽ hiện ở đây để xếp kênh và giờ đăng.' : 'Khi có dự án video, lịch đăng sẽ hiện ở đây.')}</div>`;
  const cnt = [[wk.length, 'video trong tuần', ''], [n('live'), 'đã đăng', 'live'], [n('ready'), 'sẵn sàng', 'ready'], [n('make'), 'đang làm', 'make'], [n('risk') + n('miss'), 'cần chú ý', 'risk'], [wait.filter(x => x.st === 'none').length, 'chưa xếp lịch', 'none']].filter((x, i) => !i || x[0]);
  const sum = `<p class="psum" role="status">${cnt.map(([v, l, k]) => `<span class="${k ? 's-' + k : ''}"><b>${v}</b> ${l}</span>`).join('')}</p>`;
  const tray = wait.length ? `<section class="card ptr" aria-label="Video cần xếp lịch"><header><h2>Cần xếp lịch <span>${wait.length}</span></h2>${wide.matches && wait.some(x => may(x.p)) ? '<p class="mut small">Kéo thẻ xuống ô ngày và kênh, hoặc bấm vào thẻ để chọn giờ.</p>' : ''}</header><div class="ptl" data-scrollx tabindex="0" role="group" aria-label="Danh sách video cần xếp lịch">${wait.map(x => card(x, true)).join('')}</div></section>` : '';
  return bar + sum + tray + (wide.matches ? grid(days, wk, list, q, day0) : agenda(days, wk, q, day0));
}
function grid(days, wk, list, q, day0) {
  const rows = [...W.CHANNELS.map(c => c.id), ...(list.some(x => x.channel === 'other') ? ['other'] : []), ...(wk.some(x => !x.channel) ? [''] : [])].filter(c => !q.ch || c === q.ch);
  return `<div class="card pgd"><table class="pg"><thead><tr><th scope="col"><span class="vh">Kênh</span></th>${days.map(d => `<th scope="col" class="${d === day0 ? 'now' : d < day0 ? 'past' : ''}"><span>${DS[dow(d)]}</span> <b>${pad(at0(dayTs(d)).getUTCDate())}</b>${d === day0 ? '<span class="vh"> (hôm nay)</span>' : ''}</th>`).join('')}</tr></thead><tbody>${rows.map(c => { const l = wk.filter(x => x.channel === c);
    return `<tr class="${l.length ? '' : 'nil'}"><th scope="row"><span class="pch">${mark(c)}<span><b>${esc(chName(c))}</b><small>${l.length ? l.length + ' video' : 'Chưa có video'}</small></span></span></th>${days.map(d => `<td data-day="${d}" data-ch="${c}" class="${d === day0 ? 'now' : d < day0 ? 'past' : ''}">${l.filter(x => Q.dayOf(x.at) === d).map(x => card(x)).join('')}${d >= day0 && c ? `<button type="button" class="vka" tabindex="-1" data-post="" data-day="${d}" data-ch="${c}" aria-label="Xếp video lên ${esc(chName(c))}, ${dayName(d)} ${dm(dayTs(d))}">${I('plus', 14)}</button>` : ''}</td>`).join('')}</tr>`; }).join('')}</tbody></table></div>`;
}
/* phones and narrow screens: one day under the other, then the channels that have nothing this week */
function agenda(days, wk, q, day0) {
  const nil = W.CHANNELS.filter(c => (!q.ch || q.ch === c.id) && !wk.some(x => x.channel === c.id)); let gap = [];
  const out = [], flush = () => { if (gap.length) out.push(`<p class="pno">${gap.length === 1 ? `${dayName(gap[0])} ${dm(dayTs(gap[0]))}` : `${dm(dayTs(gap[0]))} – ${dm(dayTs(gap[gap.length - 1]))}`}: không có video</p>`); gap = []; };
  for (const d of days) { const l = wk.filter(x => Q.dayOf(x.at) === d); if (!l.length && d !== day0) { gap.push(d); continue; } flush();
    out.push(`<section class="card pda${d === day0 ? ' now' : ''}" aria-label="${dayName(d)} ${dm(dayTs(d))}"><h2>${dayName(d)} <span>${d === day0 || Math.abs(d - day0) === 1 ? DOW[dow(d)] + ', ' : ''}${dm(dayTs(d))}</span></h2>${l.map(x => card(x, true)).join('') || '<p class="mut small">Không có video lên sóng hôm nay.</p>'}</section>`); }
  flush(); return `<div class="pag">${out.join('')}</div>${nil.length ? `<p class="pnil"><b>Kênh chưa có video tuần này:</b> ${nil.map(c => `<span>${YT}${esc(c.name)}</span>`).join('')}</p>` : ''}`;
}

/* ---------- saving ---------- */
async function save(p, channel, at) {
  if (S().real) { const r = await U.store().do({ op: 'post', p: p.id, ver: p.ver, channel, at, ...(!boss(p) && p.cur ? { t: p.cur } : {}) }); return r.error === 'nothing' ? { ok: true, same: true } : r; }
  const no = W.policy({ op: 'post', p: p.id }, me()) || W.setPost(p, me(), channel, at); if (no === 'nothing') return { ok: true, same: true }; if (no) return { error: no };
  U.persist(); U.render(); U.redraw(); if (U.shared()) U.remote('post', { p: p.id, channel, at }); return { ok: true };
}
const told = (r, p, channel, at) => { if (r.ok && !r.same) toast(at ? `Đã xếp lịch <b>${esc(p.topic)}</b>: ${esc(chName(channel))}, ${when(at)}` : `Đã lưu kênh của <b>${esc(p.topic)}</b>`, 'check'); return r; };

/* ---------- one video: see and change ---------- */
function open(id, to) {
  const l = items(), free = l.filter(x => !x.live && x.p.status !== 'done' && may(x.p)).sort((a, b) => waits(b) - waits(a) || (a.at || a.p.due) - (b.at || b.p.due)), x = id ? l.find(y => y.id === id) : free[0], pickOne = !id || (to && to.pick);
  if (!x) return id ? undefined : toast('Mọi video đều đã đăng, hoặc bạn chưa có video nào để xếp lịch.', 'film');
  const p = x.p, ok = may(p), day = to && to.day, rest = l.filter(y => y.id !== x.id), sug = W.channelFor(p), first = (to && to.ch) || x.channel || (sug === 'other' ? '' : sug);
  const facts = `${pickOne ? FL.fld('Video', `<select class="inp" name="vid">${free.map(y => `<option value="${y.id}" ${y.id === x.id ? 'selected' : ''}>${esc(y.p.topic)}${y.at ? ` (${hm(y.at)} ${dm(y.at)})` : ''}</option>`).join('')}</select>`) : ''}<div class="phe"><span class="vki">${pic(p)}</span><div>${pickOne ? '' : `<b>${esc(p.topic)}</b>`}<small class="mut">${p.code ? esc(p.code) + ' · ' : ''}${esc(TEAM[p.team].short)}${step(x) ? ' · ' + esc(step(x)) : ''}</small>${state(x)}<a href="#/project/${p.id}" data-x>Mở dự án ${I('arrow', 13)}</a></div></div>`;
  const show = `<ul class="kv"><li><span>Kênh</span><b>${esc(chName(x.channel))}</b></li><li><span>${x.live ? 'Đã đăng lúc' : 'Giờ đăng'}</span><b>${x.at ? when(x.at) : 'Chưa xếp'}</b></li></ul>${x.url ? `<a class="btn" href="${esc(x.url)}" target="_blank" rel="noopener noreferrer nofollow">${I('play', 15)} Xem video đã đăng</a>` : ''}`;
  if (!ok) return FL.dlg('clock', 'Lịch đăng', facts + show + `<p class="mut small">Người giao dự án, trưởng nhóm và người làm bước SEO hoặc đăng video đổi được lịch này.</p>`);
  const chF = FL.fld('Kênh', `<select class="inp" name="ch">${chOpts(first, 'Chọn kênh…', true)}</select>`, !p.channel && !(to && to.ch) && first && first === sug ? 'Gợi ý theo chủ đề, bạn đổi được.' : '');
  if (x.live) return FL.dlg('clock', 'Lịch đăng', facts + show + chF, { ok: 'Lưu kênh', go: async f => told(await save(W.P(p.id), FL.val(f, 'ch'), null), p, FL.val(f, 'ch')) });
  let own = !!x.at && !day; const start = c => { const ok1 = Q.freeSlots(rest, c, Math.max(now() + HOUR, x.ends || 0), 3); return ok1; };
  const at1 = day ? Q.slotOn(rest, first, day, x.at ? Q.hourOf(x.at) : null, now()) : x.at || start(first)[0];
  const f = FL.dlg('clock', x.at ? 'Đổi lịch đăng' : 'Xếp lịch đăng', `${facts}${chF}<div class="row2">${FL.fld('Ngày', `<input class="inp" type="date" name="d" value="${at1 ? iso(at1) : ''}" min="${iso(now())}">`)}${FL.fld('Giờ (Việt Nam)', `<input class="inp" type="time" name="h" value="${at1 ? hm(at1) : '19:00'}">`)}</div><div class="psg" id="poS"></div><div class="plw" id="poW" role="status"></div>`,
    { ok: `${I('check')} Lưu lịch`, left: x.at ? '<button type="button" class="btn bad" data-poff>Bỏ lịch</button>' : '', focus: pickOne ? '[name=vid]' : '[name=ch]', go: async f => { const c = FL.val(f, 'ch'), t = get(); if (Number.isNaN(t)) return { error: 'bad_post' }; return told(await save(W.P(p.id), c, t), p, c, t); } });
  const get = () => { const d = FL.val(f, 'd'), h = FL.val(f, 'h'); return d ? h ? FL.fromIn(d + 'T' + h) : NaN : null; }, put = ts => { f.elements.d.value = iso(ts); f.elements.h.value = hm(ts); };
  const look = () => { const c = FL.val(f, 'ch'), t = get(), w = [], s = c ? start(c) : [];
    $('#poS').innerHTML = s.length ? `<span>Giờ còn trống của kênh:</span>${s.map(a => `<button type="button" class="btn sm" data-slot="${a}" aria-pressed="${a === t}">${DS[dow(Q.dayOf(a))]} ${dm(a)}, ${hm(a)}</button>`).join('')}` : '';
    if (t != null) { const k = Q.clash(rest, c, t); if (t <= now()) w.push('Giờ này đã qua.'); else if (x.ends > t) w.push(`Các bước trước khi đăng ${S().real ? 'có hạn tới' : 'dự kiến xong lúc'} ${when(x.ends)}, muộn hơn giờ đăng.`); if (k) w.push(`Kênh này đã có “${k.p.topic}” lúc ${when(k.at)}. Hai video nên cách nhau ít nhất 3 giờ.`); if (t > p.due) w.push(`Giờ đăng sau hạn dự án (${dm(p.due)}).`); }
    $('#poW').innerHTML = w.length ? `<b>${I('alarm', 15)} Nên xem lại</b><ul>${w.map(y => `<li>${esc(y)}</li>`).join('')}</ul>` : ''; };
  f.addEventListener('input', e => { if (e.target.name === 'd' || e.target.name === 'h') own = true; look(); });
  f.addEventListener('change', e => { if (e.target.name === 'vid') return open(e.target.value, { ...to, pick: true }); if (e.target.name === 'ch' && !own) { const c = FL.val(f, 'ch'), a = day ? Q.slotOn(rest, c, day, null, now()) : start(c)[0]; if (c && a) put(a); } look(); });
  f.addEventListener('click', async e => { const s = e.target.closest('[data-slot]'); if (s) { own = true; put(+s.dataset.slot); look(); return $('#poS [aria-pressed=true]') && $('#poS [aria-pressed=true]').focus(); }
    if (e.target.closest('[data-poff]')) { const r = await save(W.P(p.id), x.channel, null); if (r.error) { $('#flE').textContent = R.ERR[r.error] || 'Chưa lưu được. Hãy thử lại.'; return; } U.closeAll(); toast(`Đã bỏ lịch đăng của <b>${esc(p.topic)}</b>`, 'check'); } });
  look(); return f;
}

/* ---------- mouse: drag a card onto a day of a channel ---------- */
let moving = ''; const clear = () => view.querySelectorAll('.pg td.drop').forEach(c => c.classList.remove('drop')), cell = e => { const c = moving && e.target.closest && e.target.closest('.pg td[data-day]'); return c && c.dataset.ch && +c.dataset.day >= Q.dayOf(now()) ? c : null; };
view.addEventListener('dragstart', e => { const c = e.target.closest && e.target.closest('.vk[draggable=true]'); if (!c) return; moving = c.dataset.post; U.drag(true); e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', 'post:' + moving); view.classList.add('pmv'); });
view.addEventListener('dragend', () => { if (!moving) return; moving = ''; clear(); view.classList.remove('pmv'); U.drag(false); U.render(); });
view.addEventListener('dragover', e => { if (!moving) return; const c = cell(e); if (!c) return clear(); e.preventDefault(); if (!c.classList.contains('drop')) { clear(); c.classList.add('drop'); } });
view.addEventListener('drop', async e => {
  const c = cell(e), id = moving; if (!c) return; e.preventDefault(); clear(); moving = ''; view.classList.remove('pmv'); U.drag(false); const x = items().find(y => y.id === id); if (!x || x.live) return U.render();
  const d = +c.dataset.day, ch = c.dataset.ch, same = x.at && Q.dayOf(x.at) === d && x.channel === ch; if (same) return U.render(); const a = Q.slotOn(items(), ch, d, x.at ? Q.hourOf(x.at) : null, now(), id); if (!a) { U.render(); return toast('Hôm nay không còn giờ nào để đăng. Hãy chọn ngày khác.', 'clock'); }
  const r = told(await save(x.p, ch, a), x.p, ch, a); if (r.error) toast(esc(R.ERR[r.error] || 'Chưa lưu được. Hãy thử lại.'), 'alarm'); U.render();
});
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-post]'); if (!b) return; e.preventDefault(); open(b.dataset.post, b.dataset.day ? { day: +b.dataset.day, ch: b.dataset.ch } : null); });
view.addEventListener('click', e => {
  const w = e.target.closest('[data-pw]'); if (w) { const s = +w.dataset.pw; return U.qset({ w: s && weekOf(U.q()) + s !== Q.monday(now()) ? iso(dayTs(weekOf(U.q()) + s)) : '' }); }
  if (e.target.closest('[data-pmine]')) U.qset({ mine: U.q().mine === '1' ? '' : '1' });
});
document.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches && e.target.matches('.vk[data-post]')) { e.preventDefault(); e.stopPropagation(); open(e.target.dataset.post); } });

/* ---------- on other pages ---------- */
/* project page and task panel: one line */
function line(p, keyed) {
  const x = p && item(p); if (!x || (p.status === 'done' && !x.at)) return ''; const ok = !p.archived && may(p);
  return `<div class="poln s-${x.st}" ${keyed ? `data-key="poln-${p.id}"` : ''}>${mark(x.channel)}<span class="polt"><b>${x.at ? `${esc(chName(x.channel))} · ${when(x.at)}` : x.channel ? esc(chName(x.channel)) + ' · chưa có giờ đăng' : 'Chưa xếp lịch đăng'}</b></span>${state(x)}${x.url ? `<a class="btn sm" href="${esc(x.url)}" target="_blank" rel="noopener noreferrer nofollow">${I('play', 13)} Xem video</a>` : ''}${ok || x.at ? `<button type="button" class="btn sm" data-post="${p.id}">${x.live || !ok ? 'Chi tiết' : x.at ? 'Đổi lịch' : 'Xếp lịch'}</button>` : ''}</div>`;
}
/* Hôm nay: what goes out today, and what should have gone out. Leaders of the company see every channel, everybody else their own videos */
function todayCard() {
  const d = Q.dayOf(now()), all = ['ct', 'gd'].includes(me()), l = items().filter(x => x.at && (Q.dayOf(x.at) === d || x.st === 'miss') && x.p.status !== 'pause' && (all || mine(x))).sort((a, b) => (b.st === 'miss') - (a.st === 'miss') || byTime(a, b)); if (!l.length) return '';
  return `<section class="card tdw pto" aria-label="Lên sóng hôm nay"><header><h2>Lên sóng hôm nay <span>${l.length}</span></h2></header><div>${l.slice(0, 5).map(x => card(x, true)).join('')}</div><a class="tfl" href="#/posts">Xem lịch đăng ${I('arrow', 14)}</a></section>`;
}
const li = x => `<li><a data-post="${x.id}">${when(x.at)} · ${esc(x.p.topic)}</a> — ${esc(chName(x.channel))}, ${Q.POST[x.st].toLowerCase()}</li>`;
/* the assistant: "lịch đăng tuần này", "kênh Level UP đăng gì" */
function answer(f) {
  const c = W.CHANNELS.find(y => f.includes(Q.fold(y.name))), d = Q.dayOf(now()), l = items().filter(x => !c || x.channel === c.id), next = l.filter(x => x.at && !x.live && Q.dayOf(x.at) >= d && Q.dayOf(x.at) < d + 7).sort(byTime), wait = l.filter(waits), out = l.filter(x => x.live && Q.dayOf(x.at) > d - 7), btn = '<div class="bq"><button type="button" data-go="#/posts">Mở Lịch đăng kênh</button></div>';
  return `${c ? `Kênh <b>${esc(c.name)}</b>` : 'Các kênh của công ty'}: ${next.length ? `<b>${next.length}</b> video lên sóng trong 7 ngày tới` : 'chưa có video nào lên sóng trong 7 ngày tới'}${out.length ? `, ${out.length} video đã đăng trong 7 ngày qua` : ''}${wait.length ? `, <b>${wait.length}</b> video cần xếp lịch` : ''}.${next.length ? `<ul>${next.slice(0, 6).map(li).join('')}</ul>` : ''}${btn}`;
}
function rows() {
  const { list } = pick(U.q()), l = [...list.filter(x => x.at).sort(byTime), ...list.filter(x => !x.at && x.p.status !== 'done')], d = ts => `${dm(ts)}/${at0(ts).getUTCFullYear()}`;
  return [['Kênh', 'Ngày', 'Giờ', 'Trạng thái', 'Video', 'Mã dự án', 'Nhóm', 'Đang ở bước', 'Người đang làm', 'Trưởng nhóm', 'Hạn dự án', 'Liên kết'], ...l.map(x => [x.channel ? chName(x.channel) : '', x.at ? d(x.at) : '', x.at ? hm(x.at) : '', Q.POST[x.st], x.p.topic, x.p.code || '', TEAM[x.p.team].short, x.cur && !x.live ? W.stageName(x.cur) : '', x.cur && !x.live ? nm(x.cur.assignee) : '', nm(x.p.lead), d(x.p.due), x.url || ''])];
}
/* beside the menu: videos this person could put on the calendar, and whether one of them has missed its hour */
const badge = () => { const l = items().filter(x => waits(x) && x.p.status !== 'pause' && (['ct', 'gd'].includes(me()) || mine(x)) && may(x.p)); return { n: l.length, miss: l.some(x => x.st === 'miss') }; };
return { page, open, line, todayCard, answer, rows, chOpts, items, badge };
};
})(window);
