/* 3S Work: many things in one go. Three tools that share one way of saving:
     many()     a pasted list becomes projects, each with its own channel, hour and deadline
     the list   tick several tasks, then change who does them, who reviews them or when they are due
     relief()   on the workload page: which waiting tasks could move from overloaded people to colleagues with room
   Nothing here has rules of its own. The simulation asks W3S.policy, real work asks work-rules.js through the store, and the server asks again.
   Rows are sent one after another and every row gets its own answer, so a refusal in the middle never hides what was saved. `U` = helpers lent by work-ui.js. */
(function (G) {
'use strict';
G.W3SBatch = U => {
const { W, $, esc, I, av, nm, fdate, toast, TEAM, PERSON, me, view, FL, DRAFT } = U, Q = G.W3SSel, R = G.W3SRules, HOUR = 36e5, DAY = 24 * HOUR, MAX = 20, MOST = 50;
const S = () => W.S, now = () => S().clock, real = () => S().real, who = () => PERSON[me()] || {}, CT = { team: id => TEAM[id] }, store = () => FL.store() || {}, gone = id => !!(real() && store().off && store().off.has(id));
const why = (e, info) => real() ? FL.errText({ error: e, info }) : U.ERR[e] || R.ERR[e] || 'Chưa lưu được. Hãy thử lại.', title = t => { const a = W.stageName(t), b = W.P(t.pid).topic; return a === b ? a : a + ' · ' + b; };
const staff = () => W.PEOPLE.filter(p => p.team).map(p => ({ id: p.id, team: p.team, role: p.role, off: gone(p.id) })), awake = () => { const z = Q.asleep(S()); return S().tasks.filter(t => !z.has(t.pid)); };
const STOP = ['queued', 'login', 'reload', 'other_user', 'offline', 'bad_key', 'net', 'server'];

/* ---------- may this person change it, and if not, why ---------- */
function bar(t, op) {
  const p = t && W.P(t.pid); if (!p) return 'không còn trong danh sách'; if (t.status === 'done') return 'đã xong'; if (p.archived || p.status === 'pause') return 'dự án đang dừng';
  if (op === 'start') return t.assignee !== me() ? 'không phải việc của bạn' : ['new', 'rework'].includes(t.status) ? '' : 'đã nhận rồi';
  if (op === 'assign' && t.status === 'review') return 'đã nộp, đang chờ duyệt'; if (t.k === 'accept' && (op === 'reviewer' || !real())) return op === 'due' && !W.policy({ op }, me(), t) ? '' : 'là bước nghiệm thu';
  return (real() ? R.can.manage(who(), p, CT) && (op === 'due' || !['plan', 'accept'].includes(t.k) || R.can.own(who(), p, CT)) : !W.policy({ op }, me(), t)) ? '' : 'bạn không có quyền đổi';
}
const may = (t, op) => !bar(t, op), OPS = ['assign', 'due', 'reviewer', 'start'];

/* ---------- saving: one after another, one answer each ---------- */
async function run(l, step) {
  const out = []; let stop = ''; const say = (x, r) => { const ok = !!r.ok || r.error === 'nothing'; out.push({ ...x, ok, queued: !!r.queued, error: ok ? '' : r.error, info: r.info }); if (!ok && STOP.includes(r.error)) stop = r.error; if (step) step(out.length); };
  for (const x of l) {
    if (stop) { out.push({ ...x, ok: false, error: stop, late: true }); continue; } const { op, t, to, due, why } = x, b = op === 'start' ? {} : op === 'due' ? { due, why } : { to, why };
    if (real()) { const y = W.T(t); say(x, y ? await store().do({ op, t, ver: y.ver, ...b }) : { error: 'not_found' }); } else if (U.shared()) say(x, await U.send(op, { t, ...b })); else { const e = W.applyAction({ op, who: me(), t, ...b }); say(x, e ? { error: e } : { ok: true }); }
  }
  await settle(); return out;
}
async function settle() { if (!real()) { if (U.shared()) await U.pull(); else U.persist(); } U.render(); U.redraw(); }

/* ---------- the sheet: what will change, row by row, before anything is saved ---------- */
/* o: { ic, title, intro, fields, rows(form, live = is this task still ticked) → [{ t, op, to | due, from, into, err }], verb, ph, done } */
function sheet(o) {
  const off = new Set(), bad = new Map(); let only = null; const need = real(), live = id => !off.has(id) && (!only || only.has(id)), rows = () => o.rows(f, live).filter(r => !only || only.has(r.t.id)), ready = () => rows().filter(r => !r.err && !off.has(r.t.id));
  const f = FL.dlg(o.ic, o.title, `${o.intro ? `<p class="mut small ftop">${o.intro}</p>` : ''}${o.fields || ''}<ul class="bxl" id="bxL" aria-label="Các việc sẽ đổi"></ul>${FL.fld(need ? 'Lý do' : 'Lý do (có thể bỏ trống)', FL.txt('why', o.why || '', { rows: 2, max: 300, ph: o.ph }))}`, { ok: 'Lưu', go: async f => {
    const l = ready(), w = FL.val(f, 'why').trim(); if (!l.length) return { error: 'x', text: 'Chưa có việc nào để đổi. Hãy chọn lại ở trên.' }; if (need && w.length < 3) { f.elements.why.focus(); return { error: 'need_reason' }; }
    const res = await run(l.map(r => ({ op: r.op, t: r.t.id, to: r.to, due: r.due, why: w })), n => { const b = $('#flOk'); if (b) b.textContent = `Đang lưu ${n}/${l.length}…`; }), ok = res.filter(r => r.ok), q = res.filter(r => r.queued), no = res.filter(r => !r.ok && !r.queued);
    [...ok, ...q].forEach(r => pick.ids.delete(r.t)); U.render(); if (!no.length) { toast(`${o.verb} <b>${ok.length + q.length}</b> việc${q.length ? `, ${q.length} việc chờ có mạng sẽ tự gửi` : ''}`, q.length ? 'clock' : 'check'); return { ok: true }; }
    bad.clear(); no.forEach(r => bad.set(r.t, r.late ? 'Chưa gửi: ' + why(r.error, r.info) : why(r.error, r.info))); only = new Set(no.map(r => r.t)); setTimeout(look); return { error: 'x', text: `Đã lưu ${ok.length} việc${q.length ? `, ${q.length} việc chờ có mạng sẽ tự gửi` : ''}, còn ${no.length} việc chưa lưu được. Lý do ghi ở từng dòng, bấm lại để thử riêng các việc này.` };
  } });
  const look = () => { const b = $('#flOk'), l = rows(); if (!b || b.form !== f) return; $('#bxL').innerHTML = l.map(r => { const e = bad.get(r.t.id) || r.err, x = !r.err; return `<li class="${e ? 'bad' : off.has(r.t.id) ? 'off' : ''}"><label><input type="checkbox" data-bxo="${r.t.id}" ${x && !off.has(r.t.id) ? 'checked' : ''} ${x ? '' : 'disabled'}><span><b>${esc(title(r.t))}</b><small>${esc(r.t.code || '')} · ${W.STATUS[r.t.status]}${e ? ` · <em>${esc(e)}</em>` : ''}</small></span></label><span class="bxc">${r.from}${r.into ? `${I('arrow', 13)}<b>${r.into}</b>` : ''}</span></li>`; }).join('');
    const n = ready().length; b.innerHTML = `${I('check')} Đổi ${n} việc`; b.disabled = !n; };
  f.addEventListener('input', e => { if (e.target.dataset.bxo == null && e.target.name !== 'why') { bad.clear(); if (o.sync) o.sync(f); look(); } });
  f.addEventListener('change', e => { const id = e.target.dataset.bxo; if (id) { e.target.checked ? off.delete(id) : off.add(id); look(); const c = f.querySelector(`[data-bxo="${id}"]`); if (c) c.focus(); } });
  if (o.sync) o.sync(f); look(); return f;
}
/* one kind of change for the chosen tasks */
const NAME = { assign: ['user', 'Đổi người làm', 'Đã chuyển'], reviewer: ['check', 'Đổi người duyệt', 'Đã đổi người duyệt của'], due: ['clock', 'Đổi hạn', 'Đã đổi hạn của'] };
function change(op, ids) {
  const all = ids.map(id => W.T(id)).filter(Boolean), l = all.filter(t => may(t, op)), out = {}; all.filter(t => !may(t, op)).forEach(t => { const k = bar(t, op); out[k] = (out[k] || 0) + 1; }); const skip = Object.entries(out).map(([k, n]) => `${n} việc ${k}`).join(', ');
  if (!l.length) return toast(`Không đổi được: ${esc(skip || 'không có việc nào được chọn')}.`, 'user'); const [ic, name, verb] = NAME[op], open = {}; awake().forEach(t => { if (t.status !== 'done') open[t.assignee] = (open[t.assignee] || 0) + 1; });
  const intro = `${l.length > 1 ? `<b>${l.length}</b> việc sẽ đổi cùng lúc.` : esc(title(l[0])) + '.'}${skip ? ` Giữ nguyên ${esc(skip)}.` : ''}${op === 'assign' && l.some(t => t.status === 'doing') ? ' Việc đang làm dở sẽ về Chờ nhận, người mới làm lại từ bước đầu.' : ''}`;
  if (op === 'due') return sheet({ ic, title: name, intro, verb, ph: 'Ví dụ: chờ khách gửi tư liệu', fields: `<div class="row2">${FL.fld('Cách đổi', `<select class="inp" name="how"><option value="add" ${l.length > 1 ? 'selected' : ''}>Lùi thêm mỗi việc</option><option value="set" ${l.length > 1 ? '' : 'selected'}>Đặt cùng một hạn</option></select>`)}<span id="bxN">${FL.fld('Số ngày lùi thêm', FL.txt('n', '1', { type: 'number', attr: 'min="1" max="60" inputmode="numeric"' }))}</span><span id="bxT">${FL.fld('Hạn mới', FL.txt('to', FL.toIn(R.evening(Math.max(now(), l.length > 1 ? 0 : l[0].due) + DAY)), { type: 'datetime-local' }))}</span></div>`,
    sync: f => { const a = FL.val(f, 'how') === 'add'; $('#bxN').hidden = !a; $('#bxT').hidden = a; },
    rows: f => { const a = FL.val(f, 'how') === 'add', n = Math.round(+FL.val(f, 'n')), to = FL.fromIn(FL.val(f, 'to')); return l.map(t => { const due = a ? (n >= 1 && n <= 60 ? Q.onDay(Math.max(Q.dayOf(t.due), Q.dayOf(now())) + n, Q.hourOf(t.due)) : NaN) : to, ok = due > now() && due < now() + 730 * DAY; return { t, op, due, from: fdate(t.due), into: ok ? fdate(due) : '', err: !ok ? (a ? 'Số ngày từ 1 đến 60' : 'Hạn mới phải sau thời điểm hiện tại') : due === t.due ? 'Đúng hạn đang có' : '' }; }); } });
  const teams = [...new Set(l.map(t => t.team))], one = p => `<option value="${p.id}">${esc(p.name)} · ${esc(p.title)}${op === 'assign' ? ` (${open[p.id] ? open[p.id] + ' việc' : 'đang rảnh'})` : ''}</option>`, grp = (n, x) => { x = x.filter(p => !gone(p.id)); return x.length ? `<optgroup label="${esc(n)}">${x.map(one).join('')}</optgroup>` : ''; }, tops = [PERSON.ct, PERSON.gd];
  const near = W.TEAMS.filter(t => teams.includes(t.id)), far = W.TEAMS.filter(t => !teams.includes(t.id)), lead = t => W.members(t.id).filter(p => p.role === 'lead');
  const opts = op === 'assign' ? `<option value="auto">${l.length > 1 ? 'Chia đều cho người cùng chức danh' : 'Người cùng chức danh, ít việc nhất'}</option>${near.map(t => grp(t.name, W.members(t.id))).join('')}${real() ? grp('Ban lãnh đạo', tops) + far.map(t => grp(t.short, W.members(t.id))).join('') : ''}` : `<option value="">Chọn người…</option>${grp('Ban lãnh đạo', tops)}${real() ? near.map(t => grp(t.name, W.members(t.id))).join('') + far.map(t => grp(t.short, W.members(t.id))).join('') : grp('Trưởng nhóm', [...near, ...far].flatMap(lead))}`;
  return sheet({ ic, title: name, intro, verb, ph: op === 'assign' ? 'Ví dụ: người làm nghỉ phép' : 'Ví dụ: người duyệt đi công tác', fields: FL.fld(op === 'assign' ? 'Người làm mới' : 'Người duyệt mới', `<select class="inp" name="to">${opts}</select>`), rows: (f, live) => {
    const v = FL.val(f, 'to'), auto = v === 'auto' ? new Map(Q.shareOut(l.filter(t => live(t.id)).map(t => W.T(t.id) || t), awake(), staff()).map(x => [x.t.id, x.to])) : null; /* only what is ticked is shared out */
    return l.map(t => { if (auto && !live(t.id)) return { t, op, from: esc(nm(t.assignee)), into: '', err: '' }; const to = auto ? auto.get(t.id) : v, cur = op === 'assign' ? t.assignee : t.reviewer, oth = op === 'assign' ? t.reviewer : t.assignee, e = !to ? (auto ? 'Không còn đồng nghiệp nào nhận được việc này' : 'Chưa chọn người') : to === cur ? 'Đang là người này' : to === oth || (op === 'reviewer' && real() && t.status === 'review' && to === t.by) ? 'Người làm và người duyệt phải khác nhau' : real() ? '' : (x => x ? why(x) : '')(W.policy({ op, to }, me(), t)); return { t, op, to, from: esc(nm(cur)), into: to && to !== cur ? esc(nm(to)) : '', err: e }; }); } });
}

/* ---------- the task list: ticking several rows ---------- */
const pick = { on: false, ids: new Set(), me: '' };
const quit = () => { pick.on = false; pick.ids.clear(); };
addEventListener('hashchange', () => { if (pick.on && U.route() !== 'tasks') quit(); });
const allow = t => OPS.some(op => may(t, op));
function list(shown) {
  if (pick.me !== me()) { quit(); pick.me = me(); } for (const id of pick.ids) { const t = W.T(id); if (!t || !allow(t)) pick.ids.delete(id); }
  const free = shown.filter(allow); if (!pick.on) return { on: false, btn: free.length ? `<button type="button" class="btn sm" data-bx="on">${I('checks', 15)} Chọn nhiều</button>` : '' };
  const l = [...pick.ids].map(id => W.T(id)), n = l.length, hid = l.filter(t => !shown.includes(t)).length, left = free.filter(t => !pick.ids.has(t.id)), c = op => l.filter(t => may(t, op)).length;
  const b = (op, ic, x, s) => { const k = c(op); return op === 'start' && !k ? '' : `<button type="button" class="btn" data-bx="${op}" ${k ? '' : 'disabled'} aria-label="${x}${k ? `, ${k} việc` : ', không có việc nào đổi được'}">${I(ic, 15)}<span class="bxf">${x}</span><span class="bxg">${s || x}</span>${k && k < n ? ` (${k})` : ''}</button>`; };
  return { on: true, has: t => pick.ids.has(t.id), can: allow, btn: `<button type="button" class="btn sm" data-bx="off">${I('x', 14)} Thôi chọn</button>`,
    bar: `<div class="bxb card" data-key="bxb" role="region" aria-label="Thao tác với các việc đã chọn"><span class="bxn" role="status"><b>${n ? `Đã chọn ${n} việc` : 'Bấm vào các việc cần đổi'}</b>${hid ? `<small>${hid} việc không hiện trong bộ lọc này</small>` : ''}</span>${left.length ? `<button type="button" class="btn ghost" data-bx="all">Chọn cả ${Math.min(MOST, n + left.length)} việc</button>` : ''}${n ? '<button type="button" class="btn ghost" data-bx="none">Bỏ chọn</button>' : ''}${n ? `<span class="bxa">${b('start', 'play', 'Nhận việc')}${b('assign', 'user', 'Đổi người làm', 'Người làm')}${b('due', 'clock', 'Đổi hạn', 'Hạn')}${b('reviewer', 'check', 'Đổi người duyệt', 'Người duyệt')}</span>` : ''}</div>` };
}
function toggle(id) { const t = W.T(id); if (!t) return U.render(); if (!allow(t)) return toast(`Bạn không đổi được việc này: ${esc(bar(t, 'due') || bar(t, 'assign'))}.`, 'user'); if (pick.ids.has(id)) pick.ids.delete(id); else if (pick.ids.size >= MOST) return toast(`Mỗi lượt đổi tối đa ${MOST} việc.`, 'list'); else pick.ids.add(id); U.render(); }
async function startAll() { const l = [...pick.ids].filter(id => may(W.T(id), 'start')).map(t => ({ op: 'start', t })); if (!l.length) return; const r = await run(l), ok = r.filter(x => x.ok || x.queued).length, no = r.find(x => !x.ok && !x.queued); r.filter(x => x.ok || x.queued).forEach(x => pick.ids.delete(x.t)); U.render(); toast(`Đã nhận <b>${ok}</b> việc${no ? `, ${r.length - ok} việc chưa nhận được: ${esc(why(no.error, no.info))}` : ''}`, no ? 'alarm' : 'play'); }
/* the simulation's task panel; real work has its own tab for this */
const tools = t => { if (real() || t.status === 'done') return ''; const l = ['assign', 'due', 'reviewer'].filter(op => may(t, op)); return l.length ? `<div class="bxt" role="group" aria-label="Đổi người và hạn">${l.map(op => `<button type="button" class="btn sm" data-bx="${op}" data-id="${t.id}">${I(NAME[op][0], 13)} ${NAME[op][1]}</button>`).join('')}</div>` : ''; };

/* ---------- the workload page ---------- */
const plan = team => { const r = Q.balance(awake(), staff().filter(p => !team || p.team === team), real() ? store().caps : null, now(), t => may(t, 'assign')); return { moves: r.moves, stuck: r.stuck.filter(id => awake().some(t => t.assignee === id && may(t, 'due'))) }; };
function relief(team) {
  const { moves, stuck } = plan(team); if (!moves.length && !stuck.length) return ''; const left = id => awake().filter(t => t.assignee === id && t.status !== 'done').length - moves.filter(m => m.from === id).length;
  return `<section class="card bxs" data-key="bxs" aria-label="Gợi ý chia lại việc"><header><h2>${I('spark', 17)} Gợi ý chia lại việc</h2>${moves.length > 1 ? `<button type="button" class="btn sm pri" data-bx="moves">Chuyển cả ${moves.length} việc</button>` : ''}</header>${moves.length ? `<p class="mut small">Chỉ gồm việc chưa ai bắt đầu. Người nhận cùng nhóm, cùng chức danh và đang ít việc hơn.</p><ul>${moves.slice(0, 6).map(m => `<li data-key="bxv-${m.t.id}"><span class="bxw">${av(m.from, 28)}${I('arrow', 14)}${av(m.to, 28)}</span><span class="bxi"><b>${esc(title(m.t))}</b><small>${esc(nm(m.from))} còn ${m.a[1]} việc · ${esc(nm(m.to))} thành ${m.b[1]} việc</small></span><button type="button" class="btn sm" data-bx="move" data-id="${m.t.id}">Chuyển</button></li>`).join('')}</ul>${moves.length > 6 ? `<p class="mut small">Còn ${moves.length - 6} gợi ý nữa, xem đủ khi bấm “Chuyển cả ${moves.length} việc”.</p>` : ''}` : ''}${stuck.map(id => `<p class="bxk" data-key="bxk-${id}">${av(id, 28)}<span><b>${esc(nm(id))}</b> vẫn quá tải với ${left(id)} việc. Phần còn lại đang làm dở, chờ duyệt, hoặc chưa có đồng nghiệp cùng chức danh nào rảnh.</span><button type="button" class="btn sm" data-bx="ease" data-id="${id}">Lùi hạn</button></p>`).join('')}</section>`;
}
function moveSheet(id) {
  const l = plan(U.team()).moves.filter(m => !id || m.t.id === id); if (!l.length) { U.render(); return toast('Khối lượng vừa thay đổi, gợi ý này không còn cần nữa.', 'check'); }
  return sheet({ ic: 'user', title: 'Chia lại việc', intro: `${l.length > 1 ? `<b>${l.length}</b> việc chưa ai bắt đầu` : 'Việc này chưa ai bắt đầu,'} sẽ sang người đang ít việc hơn. Bỏ dấu những việc bạn muốn giữ nguyên.`, verb: 'Đã chuyển', why: real() ? 'Chia lại việc cho đều' : '', ph: 'Ví dụ: chia lại việc cho đều', rows: () => l.map(m => { const t = W.T(m.t.id) || m.t, e = t.assignee !== m.from ? 'Đã đổi người trước đó' : bar(t, 'assign'); return { t, op: 'assign', to: m.to, from: `${esc(nm(m.from))} (${m.a[0]})`, into: `${esc(nm(m.to))} (${m.b[0]})`, err: e }; }) });
}

/* ---------- many projects from a list ---------- */
const teamsOf = () => W.TEAMS.filter(t => real() ? R.can.create(who(), t.id, CT) : !W.policy({ op: 'create', team: t.id }, me())), canMany = team => teamsOf().some(t => !team || t.id === team), VID = t => TEAM[t].tpl === 'video';
const WARN = { twice: () => 'Trùng tên với một dòng ở trên nên sẽ không giao.', past: () => 'Ngày này đã qua, hãy chọn lại.', no_channel: () => 'Có giờ đăng nhưng chưa có kênh, hãy chọn kênh.', running: () => 'Đang có dự án cùng tên chưa xong.', cut: () => 'Tên dài quá 120 ký tự, phần sau bị cắt.', tight: () => 'Sát ngày: các bước trước khi đăng thường cần lâu hơn.', clash: x => `Kênh này đã có “${esc(x.with.topic || x.with.p.topic)}” cách chưa tới 3 giờ.` };
const tabsTop = cur => `<div class="tabs" role="group" aria-label="Cách giao">${(real() ? [['flow', 'Dự án theo quy trình'], ['quick', 'Việc nhanh'], ['many', 'Cả loạt dự án']] : [['flow', 'Một dự án'], ['many', 'Cả loạt dự án']]).map(([k, l]) => `<button type="button" data-nw="${k}" aria-pressed="${cur === k}" class="${cur === k ? 'on' : ''}">${l}</button>`).join('')}</div>`;
function many(o = {}) {
  const teams = teamsOf(); if (!teams.length) return toast('Chỉ Chủ tịch và Giám đốc giao dự án.', 'user'); const t0 = teams.find(t => t.id === o.team) || teams[0], hand = new Map(); let sent = 0;
  const work = () => W.TPL.video.stages.slice(0, 5).reduce((a, s) => a + s.h, 0) * (real() ? DAY / 8 : 2 * HOUR), first = Q.dayOf(now() + work()) + 1, iso = d => new Date(d * DAY).toISOString().slice(0, 10), days = v => /^\d{4}-\d\d-\d\d$/.test(v) ? Date.parse(v + 'T00:00:00Z') / DAY : NaN;
  const f = FL.dlg('pin', 'Giao cả loạt dự án', `${o.plain ? '' : tabsTop('many')}<div class="row2">${FL.fld('Nhóm nhận', `<select class="inp" name="team">${teams.map(t => `<option value="${t.id}" ${t === t0 ? 'selected' : ''}>${esc(t.name)}</option>`).join('')}</select>`)}${real() ? FL.fld('Quản lý dự án', '<span id="mnL"></span>') : ''}${FL.fld('Mức ưu tiên', '<select class="inp" name="pri"><option value="normal">Bình thường</option><option value="high">Ưu tiên cao</option></select>')}</div>
   ${FL.fld('Danh sách dự án, mỗi dòng một tên', FL.txt('list', DRAFT.get('new-list'), { rows: 6, draft: 'new-list', ph: 'Bé học màu sắc cùng gấu Bông\nMèo Mun đi lạc\nVì sao mèo ngủ cả ngày?', attr: 'spellcheck="false"' }), `Tối đa ${MAX} dự án mỗi lượt. Dán thẳng từ Excel cũng được: tên, kênh, ngày, giờ, mục tiêu.`)}
   <div class="bxo" id="mnV">${FL.fld('Kênh sẽ đăng', `<select class="inp" name="ch"><option value="auto">Tự chọn theo chủ đề</option>${W.CHANNELS.map(c => `<option value="${c.id}" ${o.ch === c.id ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}<option value="other" ${o.ch === 'other' ? 'selected' : ''}>Kênh khác</option><option value="">Chọn sau</option></select>`)}${FL.fld('Giờ đăng', '<select class="inp" name="slot"><option value="1">Tự xếp vào ngày kênh còn trống</option><option value="">Chọn sau</option></select>')}${FL.fld('Đăng sớm nhất từ ngày', `<input class="inp" type="date" name="from" value="${iso(first)}" min="${iso(Q.dayOf(now()))}">`)}</div>
   <div class="bxo" id="mnD">${FL.fld('Hạn dự án đầu tiên', `<input class="inp" type="date" name="due" value="${iso(Q.dayOf(now()) + 10)}" min="${iso(Q.dayOf(now()) + 1)}">`)}${FL.fld('Mỗi dự án sau cách', FL.txt('gap', '1', { type: 'number', attr: 'min="0" max="60" inputmode="numeric"' }), 'Số ngày. Ghi 0 để tất cả cùng một hạn.')}</div>
   <div id="mnP" aria-live="polite"></div>`, { ok: 'Giao dự án', wide: true, focus: '[name=list]', go: submit });
  const V = n => FL.val(f, n), video = () => VID(V('team'));
  const rows = () => {
    const l = Q.readList(V('list'), now(), W.CHANNELS).map(r => ({ ...r, ...hand.get(r.topic) })), posts = U.posts();
    return Q.planList(l, { now: now(), video: video(), channel: V('ch'), fit: topic => W.channelFor({ topic, team: V('team') }), slots: !!V('slot'), from: Q.onDay(Math.max(days(V('from')) || first, Q.dayOf(now())), 0), work: work(), due: Q.onDay(days(V('due')) || Q.dayOf(now()) + 10, 17 * HOUR), gap: Math.max(0, Math.min(60, Math.round(+V('gap')) || 0)), posts, busy: S().projects.filter(p => p.status !== 'done' && !p.archived).map(p => p.topic) });
  };
  const good = l => l.filter((x, i) => !x.stop && i < MAX);
  function look() {
    const b = $('#flOk'), l = rows(), n = good(l).length, v = video(); if (!b || b.form !== f) return; $('#mnV').hidden = !v; $('#mnD').hidden = v && !!V('slot') && V('ch') !== ''; f.elements.from.closest('.f').hidden = !V('slot'); const near = good(l).map(x => x.at).filter(Boolean).sort((a, b) => a - b);
    $('#mnP').innerHTML = !l.length ? '' : `<div class="bxh"><b>${n} dự án sẽ giao</b>${near.length ? `<span>lên sóng từ ${U.when(near[0])} đến ${U.when(near[near.length - 1])}</span>` : ''}${l.length > MAX ? `<em>${l.length - MAX} dòng cuối để lại lượt sau</em>` : ''}</div><ol class="bxp">${l.slice(0, MAX).map((x, i) => `<li class="${x.stop ? 'bad' : ''}" data-i="${i}"><span class="bxq"><b>${esc(x.topic)}</b>${x.goal ? `<small>${esc(x.goal)}</small>` : ''}${x.warn.map(k => `<small class="${x.stop ? 'late' : 'warn'}">${WARN[k](x)}</small>`).join('')}</span>${x.warn.includes('twice') ? '' : v ? `<select class="inp" data-mn="channel" aria-label="Kênh của ${esc(x.topic)}"><option value="none">Chọn kênh sau</option>${[...W.CHANNELS, { id: 'other', name: 'Kênh khác' }].map(c => `<option value="${c.id}" ${c.id === x.channel ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select><input class="inp" type="datetime-local" data-mn="at" value="${FL.toIn(x.at)}" aria-label="Giờ đăng của ${esc(x.topic)}">` : `<input class="inp" type="datetime-local" data-mn="due" value="${FL.toIn(x.due)}" aria-label="Hạn của ${esc(x.topic)}">`}<button type="button" class="icon-btn" data-mnx="${x.ln}" aria-label="Bỏ dòng ${esc(x.topic)}">${I('x', 15)}</button></li>`).join('')}</ol>`;
    b.innerHTML = `${I('pin')} ${n ? `Giao ${n} dự án` : 'Giao dự án'}`; b.disabled = !n;
  }
  const leads = () => { const t = TEAM[V('team')]; if (real()) $('#mnL').innerHTML = FL.people('lead', t.id, t.lead); }, take = lns => { const s = new Set(lns), v = V('list').split(/\r\n|\r|\n/).filter((x, i) => !s.has(i)).join('\n'); /* a heading row left alone is nothing to keep */ f.elements.list.value = Q.readList(v, now(), W.CHANNELS).length ? v : ''; DRAFT.set('new-list', f.elements.list.value); };
  let wait = 0; f.addEventListener('input', e => { if (e.target.dataset.mn) return; clearTimeout(wait); wait = setTimeout(look, e.target.name === 'list' ? 160 : 0); });
  f.addEventListener('change', e => { const k = e.target.dataset.mn; if (e.target.name === 'team') { leads(); hand.clear(); return look(); } if (!k) return; const i = +e.target.closest('li').dataset.i, x = rows()[i]; if (!x) return look(); const v = e.target.value; hand.set(x.topic, { ...hand.get(x.topic), [k]: k === 'channel' ? v : k === 'at' ? (v ? FL.fromIn(v) : null) : v ? FL.fromIn(v) : undefined }); look(); const n = f.querySelector(`li[data-i="${i}"] [data-mn=${k}]`); if (n) n.focus(); });
  f.addEventListener('click', e => { const x = e.target.closest('[data-mnx]'); if (x) { take([+x.dataset.mnx]); look(); f.elements.list.focus(); return; } const w = e.target.closest('[data-nw]'); if (w && w.dataset.nw !== 'many') real() ? FL.create(w.dataset.nw) : U.one(); });
  async function submit() {
    const l = good(rows()), team = V('team'), pri = V('pri'), v = video(), done = [], bad = []; if (!l.length) return { error: 'x', text: 'Chưa có dự án nào giao được. Hãy xem lại các dòng ở trên.' }; let stop = '', wait = 0; f.elements.list.readOnly = true;
    for (const x of l) {
      if (stop) { bad.push([x, stop]); continue; } const b = { team, topic: x.topic, priority: pri, due: x.due, goal: x.goal || W.TPL[TEAM[team].tpl].kpi, ...(v && x.channel ? { channel: x.channel, postAt: x.at || null } : {}) }; let r;
      if (real()) r = await store().do({ op: 'create', lead: V('lead'), tpl: TEAM[team].tpl, ...b }); else if (U.shared()) r = await U.send('create', { ...b, days: Math.max(2, Math.min(60, Math.ceil((x.due - now()) / DAY))), nonce: Math.random().toString(36).slice(2, 12) }); else r = W.createProject({ ...b, owner: me(), manual: true }) ? { ok: true } : { error: 'bad_op' };
      if (r.ok || r.queued) { done.push(x); if (r.queued) wait++; } else bad.push([x, r.error, r.info]); if (STOP.includes(r.error)) stop = r.error; const k = $('#flOk'); if (k) k.textContent = `Đang giao ${done.length + bad.length}/${l.length}…`;
    }
    sent += done.length - wait; f.elements.list.readOnly = false; take(done.map(x => x.ln)); await settle(); const T = esc(TEAM[team].name), late = wait ? `, ${wait} dự án chờ có mạng sẽ tự gửi` : '', msg = `Đã giao <b>${sent}</b> dự án cho ${T}${late}`, got = `Đã giao ${done.length - wait} dự án${late}`;
    if (bad.length || V('list').trim()) { setTimeout(look); if (!bad.length) { toast(msg, 'pin'); return { error: 'x', text: `${got}. Các dòng còn lại vẫn ở trên để bạn xem lại hoặc giao tiếp.` }; } return { error: 'x', text: `${got}. Còn ${bad.length} dự án chưa giao được (“${bad[0][0].topic}”: ${why(bad[0][1], bad[0][2]).replace(/\.$/, '')}). Bấm lại để thử riêng các dòng còn lại.` }; }
    U.closeAll(); toast(msg, wait ? 'clock' : 'pin'); U.go(v && l.some(x => x.at) ? '#/posts?team=' + team + '&w=' + iso(Q.monday(Math.min(...l.map(x => x.at || Infinity)))) : '#/projects?team=' + team); return { ok: true };
  }
  leads(); look(); return f;
}
/* a project page: the same team and channel, ready for the next names */
const again = p => p.kind !== 'quick' && !p.archived && canMany(p.team) ? `<button type="button" class="btn sm" data-bx="again" data-id="${p.id}">${I('plus', 14)} Giao thêm cho nhóm này</button>` : '';

/* ---------- presses ---------- */
document.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('[data-bx]'); if (!b) { const r = e.target.closest && e.target.closest('.tlr[data-pk]'); if (r) toggle(r.dataset.pk); return; }
  const k = b.dataset.bx, id = b.dataset.id; e.preventDefault(); if (k === 'on') { pick.on = true; pick.me = me(); return U.render(); } if (k === 'off') { quit(); return U.render(); } if (k === 'none') { pick.ids.clear(); return U.render(); }
  if (k === 'all') { for (const t of U.shown()) if (allow(t) && pick.ids.size < MOST) pick.ids.add(t.id); return U.render(); }
  if (k === 'start') return startAll(); if (OPS.includes(k)) return change(k, id ? [id] : [...pick.ids]); if (k === 'moves' || k === 'move') return moveSheet(id);
  if (k === 'ease') return change('due', awake().filter(t => t.assignee === id && t.status !== 'done' && may(t, 'due')).map(t => t.id)); if (k === 'many') return many({ team: b.dataset.team }); if (k === 'again') { const p = W.P(id); return p && many({ team: p.team, ch: p.tpl === 'video' ? (W.postOf(p) || {}).channel : '', plain: true }); }
});
document.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches && e.target.matches('.tlr[data-pk]')) { e.preventDefault(); toggle(e.target.dataset.pk); } });
return { list, tools, relief, many, again, canMany, tabsTop, change, pick };
};
})(window);
