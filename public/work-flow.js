/* 3S Work screens for real work (trial area and server): hand in a version, review it next to the one before, agree a plan,
   change people or deadlines with a reason, record measured results. Everything here only asks the store to do something;
   the rules decide, and the page shows what was really saved. `U` = helpers lent by work-ui.js. */
(function (G) {
'use strict';
G.W3SFlow = U => {
const { W, $, esc, I, av, nm, fdate, span, toast, empty, TEAM, PERSON, DRAFT, me, richText } = U, R = G.W3SRules, Q = G.W3SSel, RW = G.W3SStore, HOUR = 36e5, DAY = 24 * HOUR;
const S = () => W.S, now = () => S().clock, store = () => RW.cur, CT = { team: id => W.TEAM[id] }, actor = () => PERSON[me()] || {};
const may = { manage: p => R.can.manage(actor(), p, CT), own: p => R.can.own(actor(), p, CT), create: () => W.TEAMS.some(t => R.can.create(actor(), t.id, CT)), quick: () => W.TEAMS.some(t => R.can.quick(actor(), t.id, CT)), review: t => R.can.review(actor(), t) };
const num = n => n == null ? '—' : (Math.round(n * 100) / 100).toLocaleString('vi-VN'), vn = ts => new Date(ts + 7 * HOUR);
const toIn = ts => ts ? vn(ts).toISOString().slice(0, 16) : '', fromIn = s => s ? Date.parse(s + ':00Z') - 7 * HOUR : NaN;   /* <input type=datetime-local> in company time */
const errText = r => (r.info && r.info.i != null ? `Bước ${r.info.i + 1}: ` : '') + (RW.ERR[r.error] || 'Chưa lưu được. Hãy thử lại.') + (r.info && r.info.left ? ` Còn ${r.info.left} bước.` : '');
const det = t => store().detail(t.id), wait = '<p class="mut small" role="status">Đang tải…</p>';

/* ---------- sending: one command, one answer ---------- */
async function send(cmd, msg, ic) { const r = await store().do(cmd); if (r.error) { if (r.error !== 'nothing') toast(esc(errText(r)), r.queued ? 'clock' : 'alarm'); } else if (msg) toast(msg, ic || 'check'); return r; }
async function act(kind, t, note, sub) {
  if (kind === 'open') return U.openTask(t.id, false, 'out');
  if (kind === 'submit') return t.k === 'plan' ? planEditor(t) : submitForm(t);
  const c = { op: kind, t: t.id, ver: t.ver };
  if (kind === 'start') return send(c, `Đã nhận việc <b>${esc(t.code)}</b>`, 'play');
  if (!may.review(t)) return toast('Bạn không phải người duyệt việc này.', 'user');
  if (kind === 'rework' && !String(note || '').trim()) return U.askReason(t);
  const nx = U.nextStage(t), r = await send({ ...c, note: note || '', sub: sub || t.id + '.' + (t.rev + 1) }, kind === 'approve' ? `Đã duyệt bản v${t.rev + 1}${nx ? `, mở bước <b>${esc(nx)}</b>` : ''}` : `Đã gửi yêu cầu sửa bản v${t.rev + 1}`, kind === 'approve' ? 'check' : 'undo');
  if (r.ok) DRAFT.set('note-' + t.id, ''); return r;
}

/* ---------- dialog ---------- */
let after = null;
function dlg(ic, title, html, o = {}) {
  U.keepFocus(); const m = $('#modal'); m.classList.remove('pal'); m.classList.toggle('wide', !!o.wide);
  m.innerHTML = `<div class="mh"><h2>${I(ic, 18)} ${title}</h2><button type="button" class="icon-btn" style="margin-left:auto" data-x aria-label="Đóng (Esc)">${I('x', 18)}</button></div><form class="mb fl" id="flF" novalidate>${html}<p class="err" id="flE" role="alert"></p>${o.ok ? `<div class="acts fle">${o.left || ''}<button type="button" class="btn" data-x>${o.no || 'Hủy'}</button><button class="btn pri" id="flOk">${o.ok}</button></div>` : ''}</form>`;
  m.classList.add('on'); $('#scrim').classList.add('on'); const f = $('#flF'); after = o.go || null;
  f.addEventListener('submit', async e => { e.preventDefault(); const b = $('#flOk'); if (!after || !b || b.disabled) return; const txt = b.innerHTML; b.disabled = true; b.textContent = 'Đang gửi…'; $('#flE').textContent = '';
    let r; try { r = await after(f); } catch (x) { r = { error: 'x' }; } if (r && r.queued && document.contains(b)) { U.closeAll(); return toast(esc(errText(r)), 'clock'); } /* kept in this browser, sent later; the words stay as a draft until then */
    if (r === false || (r && r.error)) { if (document.contains(b)) { b.disabled = false; b.innerHTML = txt; if (r && r.error) { $('#flE').textContent = typeof r.text === 'string' ? r.text : errText(r); $('#flE').scrollIntoView({ block: 'nearest' }); } } } else if (document.contains(b)) U.closeAll(); });
  setTimeout(() => { const i = o.focus ? $(o.focus) : f.querySelector('input:not([type=hidden]),textarea,select,button'); if (i) i.focus(); }, 40); return f;
}
const chSel = (n, v, first, draft) => `<select class="inp" name="${n}" ${draft ? `data-draft="${draft}"` : ''}><option value="">${first}</option>${[...W.CHANNELS, { id: 'other', name: 'Kênh khác' }].map(c => `<option value="${c.id}" ${c.id === v ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select>`;
const val = (f, n) => { const e = f.elements[n]; return e ? e.value : ''; };
const fld = (label, inner, hint) => `<label class="f"><span>${label}</span>${inner}${hint ? `<small class="mut">${hint}</small>` : ''}</label>`;
const txt = (n, v, o = {}) => `<${o.rows ? 'textarea' : 'input'} class="inp" name="${n}" ${o.rows ? `rows="${o.rows}"` : `value="${esc(v || '')}"`} ${o.type ? `type="${o.type}"` : ''} ${o.draft ? `data-draft="${o.draft}"` : ''} ${o.ph ? `placeholder="${esc(o.ph)}"` : ''} ${o.max ? `maxlength="${o.max}"` : ''} ${o.attr || ''}>${o.rows ? esc(v || '') + '</textarea>' : ''}`;
/* people of the team first; "Người ở nhóm khác…" swaps in the whole company */
const opt = (p, v) => `<option value="${p.id}" ${p.id === v ? 'selected' : ''}>${esc(p.name)} · ${esc(p.title)}</option>`;
function people(name, team, v, extra = []) {
  const gone = store() && store().off, ids = new Set(), l = [...W.members(team), ...extra.map(id => PERSON[id]), PERSON[v]].filter(p => p && (p.id === v || !gone || !gone.has(p.id)) && !ids.has(p.id) && ids.add(p.id));
  return `<select class="inp" name="${name}" data-people="${team}">${v ? '' : '<option value="">Chọn người…</option>'}${l.map(p => opt(p, v)).join('')}<option value="*">Người ở nhóm khác…</option></select>`;
}
$('#modal').addEventListener('change', e => { const s = e.target; if (!s.dataset || !s.dataset.people || s.value !== '*') return;
  s.innerHTML = '<option value="">Chọn người…</option>' + `<optgroup label="Ban lãnh đạo">${[PERSON.ct, PERSON.gd].map(p => opt(p)).join('')}</optgroup>` + W.TEAMS.map(t => `<optgroup label="${esc(t.short)}">${W.members(t.id).filter(p => !(store().off && store().off.has(p.id))).map(p => opt(p)).join('')}</optgroup>`).join(''); s.focus(); });

/* ---------- showing a submission ---------- */
const DEC = { approve: ['ok', 'Đã duyệt'], rework: ['bad', 'Trả sửa'], accept: ['ok', 'Đã nghiệm thu'], '': ['wait', 'Chờ duyệt'] };
/* a video plays right here once somebody presses it; until then nothing is asked of the site that holds it */
const linkBox = (url, same) => { if (!url) return ''; let h = url, tail = ''; const f = W.film(url), scr = f ? window.W3SGen.screen(url, { title: f.on === 'Google Drive' ? 'Bấm để xem tệp tại đây' : 'Bấm để xem video tại đây' }) : ''; try { const u = new URL(url); h = u.hostname; tail = u.pathname + u.search; } catch (e) {} return `${scr}<a class="lnk" href="${esc(url)}" target="_blank" rel="noopener noreferrer nofollow">${I('arrow', 16)}<span><b>Mở bản nộp ở ${esc(h)}</b><small>${esc(tail.length > 90 ? tail.slice(0, 90) + '…' : tail)}</small></span></a>${same ? `<p class="warn small">${I('alarm', 14)} Liên kết giống hệt bản trước. Hãy kiểm tra tệp đã được cập nhật chưa.</p>` : ''}`; };
/* line by line: what was taken out and what was added since the version before */
function diff(a, b) {
  const x = a.split('\n'), y = b.split('\n'); if (x.length * y.length > 160000) return y.map(l => ['=', l]); const n = x.length, m = y.length, L = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) L[i][j] = x[i] === y[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  const o = []; let i = 0, j = 0; while (i < n || j < m) { if (i < n && j < m && x[i] === y[j]) { o.push(['=', y[j]]); i++; j++; } else if (i < n && (j >= m || L[i + 1][j] >= L[i][j + 1])) o.push(['-', x[i++]]); else o.push(['+', y[j++]]); } return o;
}
const diffHtml = (a, b) => `<div class="dff">${diff(a || '', b || '').map(([k, l]) => `<div class="${k === '+' ? 'add' : k === '-' ? 'del' : ''}">${k === '+' ? '<ins>' : k === '-' ? '<del>' : ''}${esc(l) || '&nbsp;'}${k === '+' ? '</ins>' : k === '-' ? '</del>' : ''}</div>`).join('')}</div>`;
function planTable(items, prev) {
  const ch = (x, k, show) => { const o = prev && prev.find(y => y.k === x.k), v = show(x[k]); return o && o[k] !== x[k] ? `<mark title="Bản trước: ${esc(show(o[k]))}">${esc(v)}</mark>` : esc(v); };
  return `<div class="tblw" tabindex="0" role="region" aria-label="Bảng kế hoạch, cuộn ngang được"><table class="dt plt"><thead><tr><th>Bước</th><th>Người làm</th><th>Người duyệt</th><th>Hạn</th><th>Giờ</th></tr></thead><tbody>${items.map((x, i) => `<tr><th scope="row">${i + 1}. ${ch(x, 'name', v => v || '')}${x.criteria ? `<small>${esc(x.criteria)}</small>` : ''}${x.checklist.length ? `<small class="mut">${x.checklist.length} bước phải làm</small>` : ''}</th><td>${ch(x, 'assignee', nm)}</td><td>${ch(x, 'reviewer', nm)}</td><td>${ch(x, 'due', fdate)}</td><td>${x.est ?? '—'}</td></tr>`).join('')}</tbody></table></div>${prev ? `<p class="mut small">Ô tô vàng là chỗ đổi so với bản trước.${prev.filter(y => !items.some(x => x.k === y.k)).map(y => ` Đã bỏ bước “${esc(y.name)}”.`).join('')}</p>` : ''}`;
}
function subBody(t, s, prev) {
  const p = W.P(t.pid), d = s.data || {}, o = [];
  if (s.note) o.push(`<p class="chn"><b>${prev ? 'Đã sửa' : 'Ghi chú'}:</b> ${richText(s.note)}</p>`);
  if (d.items) o.push(planTable(d.items, prev && prev.data ? prev.data.items : null));
  o.push(linkBox(s.url, prev && s.url && prev.url === s.url));
  if (t.k === 'publish' && d.at) o.push(`<p class="small">Đăng lúc <b>${fdate(d.at)}</b>. Đo số liệu từ <b>${fdate(d.at + 48 * HOUR)}</b>.</p>`);
  if (d.values) { const ks = p.kpis || []; o.push(ks.length ? `<ul class="kv">${ks.map(k => `<li><span>${esc(k.name)}</span><b>${d.values[k.id] == null ? 'Chưa có dữ liệu' : num(d.values[k.id]) + ' ' + esc(k.unit)}</b></li>`).join('')}</ul>` : ''); if (d.source) o.push(`<p class="small mut">Nguồn: ${esc(d.source)} · đo lúc ${fdate(d.at)}</p>`); }
  if (s.text) o.push(`<div class="stx">${richText(s.text)}</div>`);
  if (prev && prev.text && s.text && prev.text !== s.text) o.push(`<details class="cmpd"><summary>Xem chỗ đổi so với bản v${prev.v}</summary>${diffHtml(prev.text, s.text)}</details>`);
  return o.filter(Boolean).join('') || '<p class="mut small">Bản này không kèm nội dung.</p>';
}
function verCard(t, s, prev, open) {
  const [c, l] = DEC[s.decision || ''], h = `<b>Bản v${s.v}</b><span class="dcs ${c}">${l}</span><small>${esc(nm(s.by))} nộp ${fdate(s.at)}</small>`, dec = s.decision && s.decision !== 'accept' ? `<div class="dcb ${c}"><b>${esc(nm(s.who))} · ${l.toLowerCase()} lúc ${fdate(s.decidedAt)}</b>${s.reason ? `<p>${richText(s.reason)}</p>` : ''}</div>` : '';
  return open ? `<article class="ver on" data-key="v-${s.id}"><header>${h}</header>${dec}${subBody(t, s, prev)}</article>` : `<details class="ver" data-key="v-${s.id}"><summary>${h}</summary>${dec}${subBody(t, s, prev)}</details>`;
}
/* every version, newest open; earlier ones keep their own content and the reason they were sent back */
function versions(t) { const d = det(t); if (!d) return wait; const l = d.subs.slice().sort((a, b) => b.v - a.v); return l.length ? `<div class="vers">${l.map((s, i) => verCard(t, s, l[i + 1], i === 0)).join('')}</div>` : empty('box', 'Chưa có bản nộp', t.assignee === me() ? 'Làm xong các bước rồi bấm Nộp' : `${esc(nm(t.assignee))} chưa nộp bản nào`); }
/* the review desk: the version being judged, then what was asked last time and the version before it */
function reviewBody(t) {
  const d = det(t); if (!d) return wait; const l = d.subs.slice().sort((a, b) => b.v - a.v), s = l[0], prev = l[1]; if (!s) return wait;
  return `${t.criteria ? `<div class="crt"><b>Tiêu chí hoàn thành</b><p>${richText(t.criteria)}</p></div>` : ''}${prev && prev.reason ? `<div class="fbk" role="note"><b>${I('undo', 15)} ${esc(nm(prev.who))} đã yêu cầu ở bản v${prev.v}</b><p>${richText(prev.reason)}</p></div>` : ''}<article class="ver on"><header><b>Bản v${s.v}</b><span class="dcs wait">Đang chờ duyệt</span></header>${subBody(t, s, prev)}</article>${l.length > 1 ? `<h3 class="vsh2">Các bản trước</h3>${l.slice(1).map((x, i) => verCard(t, x, l[i + 2], false)).join('')}` : ''}`;
}

/* ---------- the task panel ---------- */
const inBox = t => t.input ? `<div class="crt inb"><b>${I('inbox', 15)} Nhận từ bước trước: ${esc(t.input.name)} · bản v${t.input.v} đã duyệt</b>${linkBox(t.input.url)}${t.input.text ? `<details><summary>Xem nội dung</summary><div class="stx">${richText(t.input.text)}</div></details>` : ''}</div>` : '';
const early = t => t.openAt && now() < t.openAt;
function acts(t) {
  const p = W.P(t.pid), a = []; if (p.archived) return ['<span class="mut small">Dự án đã lưu trữ, chỉ xem.</span>']; if (p.status === 'pause') return ['<span class="mut small">Dự án đang tạm dừng.</span>'];
  if (t.assignee === me()) { if (['new', 'rework'].includes(t.status)) a.push(`<button class="btn pri" data-a="start">${I('play')} ${t.status === 'rework' ? 'Nhận lại để sửa' : t.k === 'accept' ? 'Nhận nghiệm thu' : 'Nhận việc'}</button>`);
    if (t.status === 'doing') a.push(early(t) ? `<span class="mut small">Đo được từ ${fdate(t.openAt)} (còn ${span(t.openAt - now())}).</span>` : `<button class="btn pri" data-a="submit">${t.k === 'plan' ? I('list') + ' Soạn kế hoạch' : t.k === 'accept' ? I('flag') + ' Nghiệm thu dự án' : I('send') + ` Nộp bản v${t.rev + 1}`}</button>`); }
  if (may.review(t)) a.push(`<textarea class="inp" id="dnote" rows="1" data-draft="note-${t.id}" aria-label="Góp ý cho người làm" placeholder="Góp ý, bắt buộc khi yêu cầu sửa…">${esc(DRAFT.get('note-' + t.id))}</textarea><button class="btn bad" data-a="rework">${I('undo')} Yêu cầu sửa</button><button class="btn ok" data-a="approve" data-sub="${t.id}.${t.rev + 1}">${I('check')} Duyệt bản v${t.rev + 1}</button>`);
  if (!a.length && t.status !== 'done') a.push(`<span class="mut small">${t.status === 'review' && t.by === me() ? 'Bạn đã nộp. ' : ''}Đang chờ ${esc(nm(t.status === 'review' ? t.reviewer : t.assignee))} ${t.status === 'review' ? 'duyệt' : 'xử lý'}.</span>`);
  return a;
}
const tabs = t => [['steps', I('list', 15) + ' Việc cần làm'], ['out', I('box', 15) + ` Bản nộp${t.rev || t.submitted ? ' (' + (t.status === 'review' || t.status === 'done' ? t.rev + 1 : t.rev) + ')' : ''}`], ['cmt', I('msg', 15) + ` Trao đổi (${t.nc || 0})`], ['hist', I('history', 15) + ' Lịch sử'], ...(t.status !== 'done' && may.manage(W.P(t.pid)) ? [['mng', I('user', 15) + ' Người và hạn']] : [])];
function steps(t) {
  const can = t.assignee === me() && t.status === 'doing', nx = R.ckNext(t.checklist), n = t.checklist.filter(c => c.must !== false), ok = n.filter(c => c.ok).length;
  return `${t.desc ? `<div class="stx">${richText(t.desc)}</div>` : ''}${t.criteria ? `<div class="crt"><b>Tiêu chí hoàn thành</b><p>${richText(t.criteria)}</p></div>` : ''}${inBox(t)}${early(t) ? `<div class="crt"><b>${I('clock', 15)} Chờ đo</b><p>Video đăng lúc ${fdate(t.openAt - 48 * HOUR)}. Số liệu 48 giờ có từ <b>${fdate(t.openAt)}</b>.</p></div>` : ''}
   ${t.checklist.length ? `<div class="ckh"><b>Các bước phải làm</b><span class="mut small">${ok}/${n.length} bước bắt buộc đã xong</span></div><ol class="ckl">${t.checklist.map((c, i) => `<li class="${c.ok ? 'ok' : i === nx ? 'cur' : ''}"><label><input type="checkbox" data-ck="${i}" ${c.ok ? 'checked' : ''} ${can && R.ckAllowed(t.checklist, i, !c.ok) ? '' : 'disabled'}><span>${esc(c.t)}${c.must === false ? ' <em class="mut">(không bắt buộc)</em>' : ''}</span></label>${c.at ? `<small class="mut">${fdate(c.at)}</small>` : ''}</li>`).join('')}</ol>` : '<p class="mut small">Việc này không có các bước bắt buộc.</p>'}
   ${t.status === 'new' && t.assignee === me() ? '<p class="mut small">Bấm Nhận việc để bắt đầu đánh dấu các bước.</p>' : ''}${t.est ? `<p class="mut small">Ước tính ${num(t.est)} giờ làm.</p>` : ''}`;
}
function hist(t) { const d = det(t); if (!d) return wait; const P = W.P(t.pid); return `<div class="feed">${d.log.slice().sort((a, b) => b.id - a.id).map(l => { const f = RW.feedItem(l, () => t, () => P); return `<div class="fi">${av(l.who, 24)}<div><p><b>${esc(nm(l.who))}</b> ${f.text}</p><small>${fdate(l.at)}</small></div></div>`; }).join('') || '<p class="mut small">Chưa có thay đổi nào.</p>'}</div>`; }
function cmts(t) { const d = det(t); return `<div class="grid" style="gap:10px">${!d ? wait : d.comments.map(c => `<div class="cmt">${av(c.who, 28)}<div><small><b>${esc(nm(c.who))}</b> · ${fdate(c.at)}</small><p>${richText(c.text)}</p></div></div>`).join('') || '<div class="mut small">Chưa có trao đổi</div>'}<div class="acts mtnw"><input class="inp mtni" id="cmtI" data-draft="cmt-${t.id}" value="${esc(DRAFT.get('cmt-' + t.id))}" placeholder="Viết trao đổi · gõ @ để nhắc tên" style="flex:1" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="mtnL" autocomplete="off"><button class="btn" id="cmtB">Gửi</button><div class="mtnl card" id="mtnL" role="listbox" aria-label="Chọn người để nhắc tên" hidden></div></div></div>`; }
const manage = t => `<div class="mng">${[['assign', 'Người làm', nm(t.assignee), t.status === 'review' ? 'Đổi được sau khi có quyết định cho bản đang chờ duyệt' : ''], ...(t.k === 'accept' ? [] : [['reviewer', 'Người duyệt', nm(t.reviewer), '']]), ['due', 'Hạn', fdate(t.due), '']].map(([k, l, v, no]) => `<div><span><small class="mut">${l}</small><b>${esc(v)}</b>${no ? `<small class="mut">${no}</small>` : ''}</span><button class="btn sm" data-chg="${k}" ${no ? 'disabled' : ''}>Đổi</button></div>`).join('')}<p class="mut small">Mỗi lần đổi cần lý do. Giá trị cũ, giá trị mới và người đổi được giữ trong Lịch sử.</p></div>`;
const body = (t, tab) => tab === 'out' ? versions(t) : tab === 'cmt' ? cmts(t) : tab === 'hist' ? hist(t) : tab === 'mng' ? manage(t) : steps(t);
const fbOf = t => t.fb ? { who: t.fb.who, at: t.fb.at, text: t.fb.text } : null;
$('#drawer').addEventListener('click', e => { const b = e.target.closest('[data-chg]'), t = b && S().real && W.T(U.cur()); if (t) change(t, b.dataset.chg); });

/* ---------- hand in ---------- */
/* steps not ticked yet can be confirmed here one by one; each is recorded before the version goes in */
const leftOf = t => t.checklist.map((c, i) => [c, i]).filter(([c]) => c.must !== false && !c.ok);
const ckBlock = t => { const l = leftOf(t); return l.length ? `<fieldset class="ckb"><legend>Xác nhận đã làm xong ${l.length} bước còn lại</legend>${l.map(([c, i]) => `<label><input type="checkbox" name="ck" value="${i}"> ${esc(c.t)}</label>`).join('')}</fieldset>` : ''; };
async function finish(t, f, extra) {
  /* the version this form was opened on: somebody else's change in between stops us, and what was typed stays */
  const boxes = [...f.querySelectorAll('[name=ck]')], miss = boxes.filter(b => !b.checked); if (miss.length) return { error: 'need_checklist', info: { left: miss.length } };
  return store().do({ op: 'submit', t: t.id, ver: t.ver, ticks: boxes.map(b => +b.value), ...extra });
}
function submitForm(t) {
  const p = W.P(t.pid), need = t.need || R.needOf(t.k), v = t.rev + 1, D = n => 'sub-' + t.id + '-' + n, dv = n => DRAFT.get(D(n)), fb = fbOf(t);
  const kp = (p.kpis || []), link = (req, hint) => fld('Liên kết tới bản nộp' + (req ? '' : ' (nếu có)'), txt('url', dv('url'), { type: 'url', draft: D('url'), ph: 'https://drive.google.com/…', max: 500, attr: 'inputmode="url" autocomplete="off"' }), hint || 'Google Drive, YouTube, Canva… Hãy mở quyền xem cho người duyệt.');
  const parts = {
    link: () => link(true) + fld('Nội dung đi kèm', txt('text', dv('text'), { rows: 4, draft: D('text'), max: 8000 })),
    either: () => fld('Nội dung', txt('text', dv('text'), { rows: 8, draft: D('text'), max: 8000, ph: 'Dán hoặc viết nội dung ở đây' })) + link(false),
    publish: () => link(true, 'Địa chỉ video đã đăng.') + fld('Giờ đăng thực tế', txt('at', dv('at') || toIn(now()), { type: 'datetime-local', draft: D('at') }), 'Giờ Việt Nam. Số liệu được đo 48 giờ sau mốc này.') + fld('Đã đăng lên kênh', chSel('ch', dv('ch') || p.channel || '', 'Chọn kênh…', D('ch')), p.postAt ? `Lịch đã hẹn: ${esc(p.channel ? W.channelName(p.channel) + ', ' : '')}${fdate(p.postAt)}` : ''),
    report48: () => `${kp.length ? `<div class="kpi2">${kp.map(k => fld(`${esc(k.name)} (${esc(k.unit)})`, txt('k_' + k.id, dv('k_' + k.id), { draft: D('k_' + k.id), attr: 'inputmode="decimal" autocomplete="off"' }), `Mục tiêu ${tgt(k)}`)).join('')}</div>` : ''}${fld('Nguồn số liệu', txt('source', dv('source'), { draft: D('source'), ph: 'YouTube Studio', max: 200 }))}${fld('Đo lúc', txt('at', dv('at') || toIn(now()), { type: 'datetime-local', draft: D('at') }))}${fld('Nhận xét', txt('text', dv('text'), { rows: 4, draft: D('text'), max: 8000 }), 'Chưa có số liệu thì để trống các ô trên và ghi lý do ở đây.')}`,
    accept: () => `${kpiTable(p)}${fld('Kết luận nghiệm thu', txt('text', dv('text'), { rows: 4, draft: D('text'), max: 8000, ph: 'Đã nhận đủ thành phẩm. Phần cần rút kinh nghiệm…' }), 'Nghiệm thu là nhận đủ thành phẩm. Kết quả kinh doanh được ghi riêng theo từng chỉ số.')}`
  }[need] || (() => '');
  const f = dlg(need === 'accept' ? 'flag' : 'send', need === 'accept' ? 'Nghiệm thu dự án' : `Nộp bản v${v}`, `<p class="mut small ftop">${esc(t.name)}${t.name === p.topic ? '' : ' · ' + esc(p.topic)}${t.reviewer ? ` · người duyệt: ${esc(nm(t.reviewer))}` : ''}</p>${fb && t.rev ? `<div class="fbk" role="note"><b>${I('undo', 15)} Cần sửa ở bản v${t.rev}</b><p>${richText(fb.text)}</p></div>` : ''}${t.criteria ? `<div class="crt"><b>Tiêu chí hoàn thành</b><p>${richText(t.criteria)}</p></div>` : ''}${parts()}${t.rev && need !== 'accept' ? fld('Đã sửa những gì so với bản trước', txt('note', dv('note'), { rows: 2, draft: D('note'), max: 1000 })) : ''}${ckBlock(t)}`,
    { ok: need === 'accept' ? `${I('flag')} Nghiệm thu` : `${I('send')} Nộp bản v${v}`, go: async f => {
      const x = { url: val(f, 'url'), text: val(f, 'text'), note: val(f, 'note') }; if (f.elements.ch) x.channel = val(f, 'ch'); if (f.elements.at) x.at = fromIn(val(f, 'at')); if (need === 'report48') { x.values = {}; kp.forEach(k => { x.values[k.id] = val(f, 'k_' + k.id); }); x.source = val(f, 'source'); }
      const r = await finish(t, f, x); if (r.ok) { ['url', 'text', 'note', 'at', 'ch', 'source', ...kp.map(k => 'k_' + k.id)].forEach(n => DRAFT.set(D(n), '')); toast(need === 'accept' ? 'Đã nghiệm thu dự án' : `Đã nộp bản v${v}, chờ ${esc(nm(t.reviewer))} duyệt`, need === 'accept' ? 'flag' : 'send'); } return r; } });
  return f;
}

/* ---------- plan ---------- */
const cctx = () => ({ now: now(), members: id => W.members(id), load: id => S().tasks.reduce((a, t) => a + (t.assignee === id && t.status !== 'done' ? 1 : 0), 0), person: id => PERSON[id], team: id => W.TEAM[id] });
function planEditor(t) {
  const p = W.P(t.pid), key = 'plan-' + t.id, d = det(t), old = d && d.subs.slice().sort((a, b) => b.v - a.v)[0]; let items = null; try { items = JSON.parse(DRAFT.get(key) || 'null'); } catch (e) {}
  if (!Array.isArray(items) || !items.length) items = old && old.data ? structuredClone(old.data.items) : R.draftPlan(p, cctx());
  const ckTxt = l => l.map(c => (c.must === false ? '? ' : '') + c.t).join('\n'), ckRead = s => s.split('\n').map(x => x.trim()).filter(Boolean).map(x => x[0] === '?' ? { t: x.slice(1).trim(), must: false } : { t: x, must: true });
  const row = (x, i) => `<fieldset class="pl" data-i="${i}"><legend class="vh">Bước ${i + 1}</legend><div class="pl1"><span class="pln">${i + 1}</span>${fld('Tên bước', txt('name', x.name, { max: 80 }))}${fld('Người làm', people('assignee', p.team, x.assignee, [p.lead]))}${fld('Người duyệt', people('reviewer', p.team, x.reviewer, [p.lead, p.owner]))}${fld('Hạn', txt('due', toIn(x.due), { type: 'datetime-local' }))}${fld('Giờ làm', txt('est', x.est ?? '', { type: 'number', attr: 'min="0" step="0.5"' }))}<span class="plb"><button type="button" class="icon-btn" data-up aria-label="Đưa bước ${i + 1} lên" ${i ? '' : 'disabled'}>↑</button><button type="button" class="icon-btn" data-dn aria-label="Đưa bước ${i + 1} xuống" ${i < items.length - 1 ? '' : 'disabled'}>↓</button><button type="button" class="icon-btn" data-rm aria-label="Bỏ bước ${i + 1}" ${items.length > 1 ? '' : 'disabled'}>${I('x', 15)}</button></span></div>
    <details ${x.open ? 'open' : ''}><summary>Tiêu chí hoàn thành và ${x.checklist.length} bước phải làm<em class="warn" ${x.criteria ? 'hidden' : ''}> · chưa có tiêu chí</em></summary><div class="pl2">${fld('Tiêu chí hoàn thành', txt('criteria', x.criteria, { rows: 3, max: 600, ph: 'Thế nào thì được duyệt?' }))}${fld('Các bước phải làm, mỗi dòng một bước', txt('checklist', ckTxt(x.checklist), { rows: 3 }), 'Thêm dấu ? đầu dòng nếu không bắt buộc.')}</div></details></fieldset>`;
  const f = dlg('list', t.rev ? `Sửa kế hoạch, bản v${t.rev + 1}` : 'Lập kế hoạch và phân công', `<p class="mut small ftop">${esc(p.topic)} · hạn dự án <b>${fdate(p.due)}</b> · ${esc(nm(p.owner))} duyệt. Kế hoạch gợi ý theo mẫu ${esc(W.TPL[p.tpl].name)}, bạn sửa trước khi gửi.</p>${p.brief ? `<div class="crt"><b>Yêu cầu của người giao</b><p>${richText(p.brief)}</p></div>` : ''}${fbOf(t) && t.rev ? `<div class="fbk" role="note"><b>${I('undo', 15)} Cần sửa ở bản v${t.rev}</b><p>${richText(fbOf(t).text)}</p></div>` : ''}<div id="plL"></div><button type="button" class="btn sm" id="plA">${I('plus', 14)} Thêm bước</button><div id="plW" class="plw" role="status"></div>${t.rev ? fld('Đã sửa những gì so với bản trước', txt('note', DRAFT.get('sub-' + t.id + '-note'), { rows: 2, draft: 'sub-' + t.id + '-note', max: 1000 })) : ''}${t.status === 'doing' ? ckBlock(t) : ''}`,
    { wide: true, no: 'Đóng, giữ bản nháp', ok: `${I('send')} Gửi duyệt kế hoạch`, focus: '#plL input', go: async f => { read(); const r = await finish(t, f, { items, note: val(f, 'note') }); if (r.ok) { DRAFT.set(key, ''); DRAFT.set('sub-' + t.id + '-note', ''); toast(`Đã gửi kế hoạch v${t.rev + 1}, chờ ${esc(nm(t.reviewer))} duyệt`, 'send'); } else if (r.info && r.info.i != null) { const e = f.querySelectorAll('.pl')[r.info.i]; if (e) { e.classList.add('bad'); e.scrollIntoView({ block: 'center' }); } } return r; } });
  const L = $('#plL'), warn = () => { const l = items.filter(x => x.due).length === items.length ? R.planWarnings(p, items) : []; $('#plW').innerHTML = l.length ? `<b>${I('alarm', 15)} Nên xem lại, vẫn gửi được</b><ul>${l.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''; };
  const read = () => { L.querySelectorAll('.pl').forEach((e, i) => { const g = n => e.querySelector(`[name=${n}]`).value; Object.assign(items[i], { name: g('name'), assignee: g('assignee') === '*' ? '' : g('assignee'), reviewer: g('reviewer') === '*' ? '' : g('reviewer'), due: fromIn(g('due')) || null, est: g('est') === '' ? null : +g('est'), criteria: g('criteria'), checklist: ckRead(g('checklist')), open: e.querySelector('details').open }); e.querySelector('summary em').hidden = !!items[i].criteria.trim(); }); DRAFT.set(key, JSON.stringify(items)); warn(); };
  const draw = () => { L.innerHTML = items.map(row).join(''); warn(); }; draw();
  L.addEventListener('input', read); L.addEventListener('change', e => { if (e.target.value !== '*') read(); });
  L.addEventListener('click', e => { const b = e.target.closest('[data-up],[data-dn],[data-rm]'); if (!b) return; read(); const i = +b.closest('.pl').dataset.i; if (b.dataset.rm != null) items.splice(i, 1); else { const j = b.dataset.up != null ? i - 1 : i + 1, dues = [items[i].due, items[j].due]; [items[i], items[j]] = [items[j], items[i]]; items[Math.min(i, j)].due = Math.min(...dues); items[Math.max(i, j)].due = Math.max(...dues); } draw(); read(); });
  $('#plA').addEventListener('click', () => { read(); const z = items[items.length - 1]; items.push({ k: '', name: '', role: '', assignee: '', reviewer: p.lead, est: null, due: Math.max(z.due || 0, now()) + DAY, criteria: '', checklist: [], open: true }); draw(); L.lastElementChild.querySelector('input').focus(); });
  return f;
}

/* ---------- people, reviewer, deadline ---------- */
function change(t, k) {
  const p = W.P(t.pid), L = { assign: ['Đổi người làm', 'Người làm mới', t.assignee], reviewer: ['Đổi người duyệt', 'Người duyệt mới', t.reviewer], due: ['Đổi hạn', 'Hạn mới', t.due] }[k];
  dlg('user', L[0], `<p class="mut small ftop">${esc(t.name)} · hiện tại: <b>${esc(k === 'due' ? fdate(t.due) : nm(L[2]))}</b></p>${fld(L[1], k === 'due' ? txt('to', toIn(t.due), { type: 'datetime-local' }) : people('to', t.team, L[2], [p.lead, p.owner]))}${fld('Lý do', txt('why', '', { rows: 2, max: 300, ph: 'Ví dụ: người làm nghỉ phép' }))}`,
    { ok: 'Lưu thay đổi', go: async f => { const to = val(f, 'to'), r = await store().do({ op: k, t: t.id, ver: t.ver, why: val(f, 'why'), ...(k === 'due' ? { due: fromIn(to) } : { to }) }); if (r.ok) toast('Đã lưu thay đổi'); return r; } });
}

/* ---------- new project, quick job ---------- */
const tgt = k => k.target == null ? 'chưa đặt' : (k.dir === 'max' ? 'không quá ' : 'từ ') + num(k.target) + (k.unit === '%' ? '%' : ' ' + esc(k.unit || ''));
const kpiRow = (k = {}, video) => `<div class="kpr"><input type="hidden" name="kid" value="${k.id || ''}">${fld('Chỉ số', txt('kn', k.name, { max: 60, ph: 'Lượt xem' }))}${fld('Mục tiêu', txt('kt', k.target ?? '', { attr: 'inputmode="decimal"' }))}${fld('Đơn vị', txt('ku', k.unit, { max: 16, ph: 'lượt, %, đ' }))}${fld('Đạt khi', `<select class="inp" name="kd"><option value="min">từ mục tiêu trở lên</option><option value="max" ${k.dir === 'max' ? 'selected' : ''}>không quá mục tiêu</option></select>`)}${fld('Đo khi', `<select class="inp" name="ka"><option value="">nghiệm thu</option><option value="48" ${k.after ? 'selected' : ''} ${video ? '' : 'hidden'}>48 giờ sau khi đăng</option></select>`)}<button type="button" class="icon-btn" data-krm aria-label="Bỏ chỉ số này">${I('x', 15)}</button></div>`;
const kpiRead = f => [...f.querySelectorAll('.kpr')].map(e => { const g = n => e.querySelector(`[name=${n}]`).value; return { id: g('kid') || undefined, name: g('kn'), target: g('kt') === '' ? null : g('kt'), unit: g('ku'), dir: g('kd'), after: g('ka') ? 48 : null }; }).filter(k => k.name.trim());
const kpiWire = (box, video) => box.addEventListener('click', e => { if (e.target.closest('[data-krm]')) e.target.closest('.kpr').remove(); if (e.target.closest('[data-kad]')) { e.target.closest('[data-kad]').insertAdjacentHTML('beforebegin', kpiRow({}, video())); } });
function create(tab) {
  if (!may.create()) tab = 'quick'; tab = tab || 'flow'; if (!may.quick()) return toast('Chỉ Chủ tịch, Giám đốc và Trưởng nhóm giao việc.', 'user');
  const top = may.create() ? `<div class="tabs" role="group" aria-label="Loại việc"><button type="button" data-nw="flow" aria-pressed="${tab === 'flow'}" class="${tab === 'flow' ? 'on' : ''}">Dự án theo quy trình</button><button type="button" data-nw="quick" aria-pressed="${tab === 'quick'}" class="${tab === 'quick' ? 'on' : ''}">Việc nhanh</button><button type="button" data-nw="many" aria-pressed="false">Cả loạt dự án</button></div>` : '';
  const f = tab === 'flow' ? flowForm(top) : quickForm(top); f.addEventListener('click', e => { const b = e.target.closest('[data-nw]'); if (b && b.dataset.nw !== tab) b.dataset.nw === 'many' ? U.many({ team: val(f, 'team') }) : create(b.dataset.nw); }); return f;
}
const teamSel = ok => `<select class="inp" name="team">${W.TEAMS.filter(ok).map(t => `<option value="${t.id}">${esc(t.name)}</option>`).join('')}</select>`;
function flowForm(top) {
  const f = dlg('pin', 'Giao dự án', `${top}<div class="row2">${fld('Phòng ban nhận dự án', teamSel(t => R.can.create(actor(), t.id, CT)))}${fld('Quản lý dự án', '<span id="nwL"></span>')}</div>${fld('Tên dự án', txt('topic', DRAFT.get('new-topic'), { max: 120, draft: 'new-topic', ph: 'Ví dụ: Video “Chuyến tàu đêm”' }))}${fld('Yêu cầu', txt('brief', DRAFT.get('new-brief'), { rows: 3, max: 2000, draft: 'new-brief', ph: 'Đối tượng xem, phong cách, điều cần tránh…' }))}
   <div class="row2">${fld('Hạn hoàn thành', txt('due', toIn(R.evening(now() + 14 * DAY)), { type: 'datetime-local' }))}${fld('Mức ưu tiên', '<select class="inp" name="priority"><option value="normal">Bình thường</option><option value="high">Ưu tiên cao</option></select>')}</div>${fld('Quy trình mẫu', `<select class="inp" name="tpl">${Object.entries(W.TPL).map(([k, t]) => `<option value="${k}">${esc(t.name)}</option>`).join('')}</select>`)}<div class="flow" id="nwF" aria-label="Các bước sẽ chạy"></div><div class="row2" id="nwR">${fld('Kênh sẽ đăng', chSel('ch', '', 'Chọn sau'))}${fld('Giờ đăng dự kiến', txt('pat', '', { type: 'datetime-local' }), 'Có giờ đăng thì kế hoạch gợi ý sẽ tính ngược từ đó.')}</div>${fld('Mục tiêu', txt('goal', '', { max: 300 }))}
   <div class="kpb"><b>Chỉ số cần đạt</b><div id="nwK"></div></div>`,
    { ok: `${I('pin')} Giao dự án`, wide: true, focus: '[name=topic]', go: async f => { const r = await store().do({ op: 'create', team: val(f, 'team'), lead: val(f, 'lead'), topic: val(f, 'topic'), brief: val(f, 'brief'), goal: val(f, 'goal'), due: fromIn(val(f, 'due')), priority: val(f, 'priority'), tpl: val(f, 'tpl'), kpis: kpiRead(f), ...(video() ? { channel: val(f, 'ch'), postAt: fromIn(val(f, 'pat')) || null } : {}) }); if (r.ok) { DRAFT.set('new-topic', ''); DRAFT.set('new-brief', ''); const p = W.P(r.p.id); toast(p ? `Đã giao <b>${esc(p.code || '')}</b> cho ${esc(nm(p.lead))}` : 'Đã giao dự án', 'pin'); U.closeAll(); U.go(p ? '#/project/' + p.id : '#/projects'); } return r; } });
  const video = () => val(f, 'tpl') === 'video', tplCh = () => { const k = val(f, 'tpl'); $('#nwF').innerHTML = ['Lập kế hoạch', ...R.stagesOf(k).map(s => s.name), 'Nghiệm thu'].map(s => `<span>${esc(s)}</span>`).join(`<i>${I('arrow', 12)}</i>`); f.elements.goal.value = W.TPL[k].kpi; $('#nwR').hidden = k !== 'video'; $('#nwK').innerHTML = R.kpisOf(k).map(x => kpiRow(x, video())).join('') + `<button type="button" class="btn sm" data-kad>${I('plus', 14)} Thêm chỉ số</button>`; };
  const teamCh = () => { const t = TEAM[val(f, 'team')]; $('#nwL').innerHTML = people('lead', t.id, t.lead); f.elements.tpl.value = t.tpl; tplCh(); };
  f.elements.team.addEventListener('change', teamCh); f.elements.tpl.addEventListener('change', tplCh); kpiWire($('#nwK'), video); teamCh(); return f;
}
function quickForm(top) {
  const f = dlg('zap', 'Giao việc nhanh', `${top}<p class="mut small ftop">Một việc, một người làm, một người duyệt. Không tạo chuỗi các bước.</p>${fld('Việc cần làm', txt('topic', DRAFT.get('new-topic'), { max: 120, draft: 'new-topic', ph: 'Ví dụ: Sửa tiêu đề video trước 16 giờ' }))}<div class="row2">${fld('Phòng ban', teamSel(t => R.can.quick(actor(), t.id, CT)))}${fld('Hạn', txt('due', toIn(Math.ceil((now() + 4 * HOUR) / (HOUR / 2)) * HOUR / 2), { type: 'datetime-local' }))}</div><div class="row2">${fld('Người làm', '<span id="nwA"></span>')}${fld('Người duyệt', '<span id="nwV"></span>')}</div>${fld('Mô tả', txt('desc', DRAFT.get('new-brief'), { rows: 3, max: 2000, draft: 'new-brief' }))}
   <details class="kpb"><summary>Tiêu chí, các bước phải làm, giờ ước tính</summary>${fld('Tiêu chí hoàn thành', txt('criteria', '', { rows: 2, max: 600 }))}${fld('Các bước phải làm, mỗi dòng một bước', txt('ck', '', { rows: 3 }))}${fld('Giờ ước tính', txt('est', '', { type: 'number', attr: 'min="0" step="0.5"' }))}</details>`,
    { ok: `${I('send')} Giao việc`, focus: '[name=topic]', go: async f => { const r = await store().do({ op: 'quick', team: val(f, 'team'), topic: val(f, 'topic'), desc: val(f, 'desc'), criteria: val(f, 'criteria'), checklist: val(f, 'ck').split('\n').map(t => ({ t })), est: val(f, 'est'), assignee: val(f, 'assignee'), reviewer: val(f, 'reviewer'), due: fromIn(val(f, 'due')) }); if (r.ok) { DRAFT.set('new-topic', ''); DRAFT.set('new-brief', ''); toast(`Đã giao việc cho ${esc(nm(val(f, 'assignee')))}`, 'send'); } return r; } });
  const ch = () => { const t = TEAM[val(f, 'team')], l = W.members(t.id).filter(p => p.id !== me()), least = l.slice().sort((a, b) => cctx().load(a.id) - cctx().load(b.id))[0]; $('#nwA').innerHTML = people('assignee', t.id, least ? least.id : ''); $('#nwV').innerHTML = people('reviewer', t.id, me()); }; f.elements.team.addEventListener('change', ch); ch(); return f;
}

/* ---------- results: handing over and business figures are two different things ---------- */
const MC = { none: '', wait: 'wait', info: '', hit: 'ok', miss: 'bad' };
function kpiTable(p) {
  const l = p.kpis || []; if (!l.length) return '<p class="mut small">Dự án này chưa đặt chỉ số nào.</p>';
  return `<div class="tblw"><table class="dt kpt"><thead><tr><th>Chỉ số</th><th>Mục tiêu</th><th>Thực tế</th><th>Đánh giá</th><th>Nguồn, lúc đo</th></tr></thead><tbody>${l.map(k => { const s = Q.metricState(k, now()); return `<tr><th scope="row">${esc(k.name)}</th><td>${tgt(k)}</td><td><b>${k.actual == null ? '—' : num(k.actual) + (k.unit === '%' ? '%' : ' ' + esc(k.unit || ''))}</b></td><td><span class="dcs ${MC[s]}">${Q.METRIC[s]}</span></td><td class="small mut">${k.actual != null ? `${esc(k.source || '')} · ${fdate(k.measuredAt)}` : s === 'wait' ? `đo từ ${fdate(k.dueAt)}` : k.after && !k.dueAt ? 'đo sau khi đăng 48 giờ' : ''}</td></tr>`; }).join('')}</tbody></table></div>`;
}
const kpiLine = p => { const l = (p.kpis || []).map(k => Q.metricState(k, now())); if (!l.length) return 'Chưa đặt chỉ số'; const h = l.filter(s => s === 'hit').length, m = l.filter(s => s === 'miss').length, w = l.length - h - m; return [h && `${h} chỉ số đạt`, m && `${m} chưa đạt`, w && `${w} chưa có số liệu`].filter(Boolean).join(' · '); };
function results(p) {
  const ts = W.tasksOf(p.id).filter(t => t.status === 'done'), late = ts.filter(t => t.done > t.due).length, rw = W.tasksOf(p.id).reduce((a, t) => a + t.rev, 0), can = may.manage(p) && !p.archived;
  return `<div class="grid g2e"><section class="card cb"><h3>Bàn giao</h3><ul class="kv"><li><span>Trạng thái</span><b>${esc(W.PSTATUS[p.status])}</b></li><li><span>Nghiệm thu</span><b>${p.done ? fdate(p.done) + (p.done <= p.due ? ' · đúng hạn' : ' · trễ ' + span(p.done - p.due)) : 'Chưa nghiệm thu'}</b></li><li><span>Bước đã xong</span><b>${ts.length}${ts.length ? ` · ${late} trễ hạn` : ''}</b></li><li><span>Số lần trả sửa</span><b>${rw}</b></li></ul>${p.acceptNote ? `<div class="stx">${richText(p.acceptNote)}</div>` : ''}</section>
   <section class="card cb"><h3>Kết quả kinh doanh</h3>${kpiTable(p)}${can && (p.kpis || []).length ? `<div class="acts"><button class="btn sm" data-pj="measure">${I('chart', 14)} Ghi số liệu</button></div>` : ''}</section></div>`;
}
function plans(p) {
  const d = store().project(p.id); if (!d) return `<div class="card cb">${wait}</div>`; const t = W.tasksOf(p.id).find(x => x.k === 'plan'), l = d.plans.slice().sort((a, b) => b.v - a.v); if (!t) return `<div class="card cb">${p.brief ? `<div class="stx">${richText(p.brief)}</div>` : '<p class="mut small">Việc nhanh không cần kế hoạch.</p>'}</div>`;
  return `<div class="card cb">${p.brief ? `<div class="crt"><b>Yêu cầu của người giao</b><p>${richText(p.brief)}</p></div>` : ''}${l.length ? `<div class="vers">${l.map((s, i) => verCard(t, s, l[i + 1], i === 0)).join('')}</div>` : empty('list', 'Chưa có kế hoạch', `${esc(nm(p.lead))} đang lập kế hoạch`)}</div>`;
}
const projBtns = p => { const a = []; if (may.manage(p) && !p.archived) a.push(['member', 'user', 'Thêm người theo dõi']); if (may.own(p)) { if (!p.archived && p.status !== 'done') a.push(['edit', 'pen', 'Sửa thông tin'], ['kpis', 'target', 'Sửa chỉ số'], p.status === 'pause' ? ['run', 'play', 'Chạy lại'] : ['pause', 'clock', 'Tạm dừng']); if (p.status === 'done') a.push(p.archived ? ['unarchive', 'undo', 'Bỏ lưu trữ'] : ['archive', 'box', 'Lưu trữ']); } return a.length ? `<details class="fmore pjm" data-key="pjm"><summary class="btn sm">Quản lý dự án</summary><div class="card fpop">${a.map(([k, ic, l]) => `<button type="button" class="btn sm" data-pj="${k}">${I(ic, 14)} ${l}</button>`).join('')}</div></details>` : ''; };
function projAct(p, k) {
  const c = { p: p.id, ver: p.ver }, why = (ph) => fld('Lý do', txt('why', '', { rows: 2, max: 300, ph }));
  if (k === 'archive' || k === 'unarchive') return send({ ...c, op: 'archive', on: k === 'archive' }, k === 'archive' ? 'Đã lưu trữ. Dữ liệu vẫn còn, tìm lại ở mục Lưu trữ trong Dự án.' : 'Đã mở lại dự án', 'box');
  if (k === 'pause' || k === 'run') return dlg('clock', k === 'pause' ? 'Tạm dừng dự án' : 'Chạy lại dự án', `<p class="mut small ftop">${k === 'pause' ? 'Mọi việc của dự án đứng yên và không tính là việc cần xử lý.' : 'Các việc trở lại danh sách của người làm. Hãy xem lại các hạn đã qua.'}</p>${why('Ví dụ: chờ khách chốt nội dung')}`, { ok: 'Xác nhận', go: f => store().do({ ...c, op: 'pause', on: k === 'pause', why: val(f, 'why') }) });
  if (k === 'member') return dlg('user', 'Thêm người theo dõi', `<p class="mut small ftop">Người được thêm xem được dự án này dù ở phòng ban khác.</p>${fld('Người', people('to', p.team, ''))}`, { ok: 'Thêm', go: f => store().do({ ...c, op: 'member', on: true, to: val(f, 'to') }) });
  if (k === 'edit') return dlg('pen', 'Sửa thông tin dự án', `${fld('Tên dự án', txt('topic', p.topic, { max: 120 }))}${fld('Hạn', txt('due', toIn(p.due), { type: 'datetime-local' }))}${fld('Mục tiêu', txt('goal', p.goal, { max: 300 }))}${fld('Yêu cầu', txt('brief', p.brief, { rows: 3, max: 2000 }))}${why('Bắt buộc khi đổi hạn')}`, { ok: 'Lưu', go: f => { const due = fromIn(val(f, 'due')), o = { topic: val(f, 'topic'), goal: val(f, 'goal'), brief: val(f, 'brief'), why: val(f, 'why') }; if (toIn(p.due) !== val(f, 'due')) o.due = due; return store().do({ ...c, op: 'edit', ...o }); } });
  if (k === 'kpis') { const v = p.tpl === 'video', f = dlg('target', 'Chỉ số cần đạt', `<div class="kpb"><div id="kpE">${(p.kpis || []).map(x => kpiRow(x, v)).join('')}<button type="button" class="btn sm" data-kad>${I('plus', 14)} Thêm chỉ số</button></div></div>`, { ok: 'Lưu', wide: true, go: f => store().do({ ...c, op: 'kpis', kpis: kpiRead(f) }) }); kpiWire($('#kpE'), () => v); return f; }
  if (k === 'measure') return dlg('chart', 'Ghi số liệu', `<div class="kpi2">${p.kpis.map(x => fld(`${esc(x.name)} (${esc(x.unit)})`, txt('k_' + x.id, '', { attr: 'inputmode="decimal"' }), `Mục tiêu ${tgt(x)}${x.actual != null ? ` · đã ghi ${num(x.actual)}` : ''}`)).join('')}</div>${fld('Nguồn số liệu', txt('source', '', { max: 200, ph: 'YouTube Studio' }))}${fld('Đo lúc', txt('at', toIn(now()), { type: 'datetime-local' }))}`, { ok: 'Lưu số liệu', go: f => { const values = {}; p.kpis.forEach(x => { values[x.id] = val(f, 'k_' + x.id); }); return store().do({ ...c, op: 'measure', values, source: val(f, 'source'), at: fromIn(val(f, 'at')) }); } });
}

/* ---------- where am I working: simulation, trial, real ---------- */
function spaces() {
  const cur = RW.space(), ops = G.W3SOps, O = [['sim', 'play', 'Mô phỏng', 'Công ty mẫu tự vận hành để xem và tập dùng. Số liệu, góp ý và KPI do máy tạo ra.'], ['trial', 'flask', 'Thử quy trình', 'Chạy đúng các bước giao, nộp, duyệt với dự án giả. Chỉ lưu trên trình duyệt này, không ai khác thấy.'], ['ops', 'users', 'Vận hành thật', ops ? 'Mỗi người đăng nhập bằng tài khoản của mình. Máy chủ kiểm tra quyền và lưu lại mọi thay đổi.' : 'Chưa có trên bản này.']];
  const f = dlg('flow', 'Chế độ làm việc', `<div class="spl" role="radiogroup" aria-label="Chế độ làm việc">${O.map(([k, ic, l, s]) => `<button type="button" role="radio" aria-checked="${k === cur}" class="spc ${k === cur ? 'on' : ''}" data-sp="${k}" ${k === 'ops' && !ops ? 'disabled' : ''}>${I(ic, 20)}<span><b>${l}</b><small>${s}</small></span>${k === cur ? `<em>Đang dùng</em>` : ''}</button>`).join('')}</div>${cur === 'trial' ? `<div class="crt"><b>Công cụ của vùng thử</b><div class="acts"><button type="button" class="btn sm" data-tr="skip">${I('clock', 14)} Tua 48 giờ</button><button type="button" class="btn sm" data-tr="save">${I('file', 14)} Xuất bản sao</button><label class="btn sm">${I('inbox', 14)} Nhập bản sao<input type="file" accept="application/json,.json" data-trf class="vh"></label><button type="button" class="btn sm bad" data-tr="clear">Xóa vùng thử</button></div><p class="mut small">Tua giờ chỉ đổi đồng hồ của vùng thử, để thử bước báo cáo sau 48 giờ.</p></div>` : ''}`, { focus: `[data-sp=${cur}]` });
  f.addEventListener('click', async e => {
    const s = e.target.closest('[data-sp]'); if (s && s.dataset.sp !== cur) return go(s.dataset.sp);
    const b = e.target.closest('[data-tr]'); if (!b) return; const T = RW.Trial;
    if (b.dataset.tr === 'skip') { await T.skip(48); toast('Vùng thử đã sang ' + fdate(T.now()), 'clock'); }
    if (b.dataset.tr === 'save') save('3S-Work-Thu-quy-trinh.json', JSON.stringify({ kind: '3s-work-trial', at: new Date().toISOString(), data: JSON.parse(T.text()) }));
    if (b.dataset.tr === 'clear' && confirm('Xóa toàn bộ dự án giả trong vùng Thử quy trình trên trình duyệt này? Không lấy lại được. Dữ liệu công ty không bị ảnh hưởng.')) { await T.clear(); U.closeAll(); U.go('#/today'); toast('Đã xóa vùng thử', 'check'); }
  });
  f.addEventListener('change', async e => { if (e.target.dataset.trf == null || !e.target.files[0]) return; const r = await RW.Trial.load(await e.target.files[0].text()); if (r.error) $('#flE').textContent = RW.ERR[r.error]; else { U.closeAll(); toast('Đã nhập bản sao', 'check'); } });
}
function save(name, text) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'application/json' })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); }
/* a full reload, so nothing of one place stays in memory for the next */
function go(k) { RW.setSpace(k); history.replaceState(null, '', location.pathname + location.search + '#/today'); location.reload(); }
/* a made-up video project, only offered in the trial area */
async function sample() { const w = R.can.create(actor(), 'gm', CT) ? me() : 'gd', r = await send({ op: 'create', who: w, team: 'gm', topic: 'Chuyến tàu đêm (dự án giả)', brief: 'Video 8 phút, kể chuyện chậm, nhạc nền nhẹ. Đây là dữ liệu giả để thử quy trình.', days: 14 }, 'Đã tạo dự án giả', 'pin'); if (r.ok) U.go('#/project/' + r.p.id); }
/* one line under the top bar: which place this is and whether the last thing was really saved */
function strip() {
  const s = store(); if (!s) return ''; if (s.strip) return s.strip(U);
  return `<span>${I('flask', 15)} <b>Thử quy trình</b><span> · Chỉ trên trình duyệt này</span></span><span class="svs ${s.status === 'failed' && ['storage', 'damaged'].includes(s.lastErr) ? 'bad' : ''}" role="status">${s.broken ? 'Dữ liệu thử bị hỏng, không ghi đè' : s.status === 'sending' ? 'Đang lưu…' : s.status === 'failed' && ['storage', 'damaged'].includes(s.lastErr) ? 'Chưa lưu được' : s.db && s.db.rev ? 'Đã lưu' : ''}</span><button type="button" class="btn sm" data-spaces>Đổi chế độ</button>`;
}

return { act, send, may, errText, acts, tabs, body, versions, reviewBody, fbOf, submitForm, planEditor, change, create, kpiTable, kpiLine, results, plans, projBtns, projAct, spaces, go, sample, strip, dlg, fld, txt, val, people, store, toIn, fromIn, num };
};
})(window);
