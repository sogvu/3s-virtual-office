/* 3S Work UI: router, views, drawer, modals. Data and workflow rules live in work-core.js. */
(function () {
'use strict';
const W = window.W3S, GEN = window.W3SGen, esc = W.esc, $ = s => document.querySelector(s);
/* cover photos (img/cover, picked per project / team) */
const CV = (p, k) => GEN.cover ? GEN.cover(p, k) : '', cvi = (src, cls) => src ? `<img class="${cls || 'cvi'}" src="${src}" alt="" loading="lazy" decoding="async" onerror="this.remove()">` : '';
let S = W.load();
const Sync = window.W3SSync, shared = () => Sync && Sync.mode === 'shared';
try { if (!localStorage.getItem('3s-work-me')) Sync.me = S.me || 'ct'; } catch (e) {}
S.me = Sync ? Sync.me : S.me;
/* send an action to the shared server; the reply replaces local state with the company copy */
const ERR = { forbidden: 'Vai trò này không được phép làm thao tác đó', bad_state: 'Việc đã đổi trạng thái — đã cập nhật lại', bad_task: 'Việc này đã xong hoặc không còn — đã cập nhật lại', offline: 'Mất kết nối máy chủ, chưa lưu được', bad_action: 'Thao tác không hợp lệ' };
const refresh = () => { S = W.S; if (route === 'people' && $('.pedi')) return badges(); render(); if (drawerT) openTask(drawerT, true); };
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
const stc = s => `<span class="st st-${s}">${ST[s]}</span>`;
const pad = n => String(n).padStart(2, '0');
const fdate = ts => { const d = new Date(ts); return `${pad(d.getDate())}/${pad(d.getMonth() + 1)} ${pad(d.getHours())}:${pad(d.getMinutes())}`; };
const fday = ts => { const d = new Date(ts); return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}`; };
const rel = ts => { const m = (S.clock - ts) / 6e4; if (m < 1) return 'vừa xong'; if (m < 60) return Math.round(m) + ' phút trước'; const h = m / 60; if (h < 24) return Math.round(h) + ' giờ trước'; return Math.round(h / 24) + ' ngày trước'; };
const dueTxt = t => { if (t.status === 'done') return `<span class="mut">Xong ${fday(t.done)}</span>`; const d = (t.due - S.clock) / 36e5; if (d < 0) return `<span class="late">Trễ ${d > -24 ? Math.round(-d) + ' giờ' : Math.round(-d / 24) + ' ngày'}</span>`; return d < 24 ? `<span class="warn">Còn ${Math.round(d)} giờ</span>` : `<span class="mut">Hạn ${fday(t.due)}</span>`; };
const isLate = t => t.status !== 'done' && S.clock > t.due;
const ring = (pct, c, s = 58) => { const r = s / 2 - 5, C = 2 * Math.PI * r; return `<svg class="ring" width="${s}" height="${s}" viewBox="0 0 ${s} ${s}"><circle cx="${s / 2}" cy="${s / 2}" r="${r}" fill="none" stroke="var(--line2)" stroke-width="6"/><circle cx="${s / 2}" cy="${s / 2}" r="${r}" fill="none" stroke="${c}" stroke-width="6" stroke-linecap="round" stroke-dasharray="${C}" stroke-dashoffset="${C * (1 - pct / 100)}" transform="rotate(-90 ${s / 2} ${s / 2})"/><text x="50%" y="54%" text-anchor="middle" dominant-baseline="middle" font-size="13" font-weight="800" fill="currentColor">${pct}%</text></svg>`; };
const hlc = h => h >= 80 ? 'g' : h >= 60 ? 'y' : 'r';
const toast = (m, ic = 'spark') => { const d = document.createElement('div'); d.className = 'toast'; d.innerHTML = I(ic, 18) + '<span>' + m + '</span>'; $('#toasts').appendChild(d); setTimeout(() => d.remove(), 3800); };
const me = () => S.me, isBoss = () => me() === 'ct';
const canDo = t => t.assignee === me() || isBoss();
const canReview = t => t.status === 'review' && (t.reviewer === me() || isBoss());
const needMe = () => S.tasks.filter(t => ((t.status === 'review' && t.reviewer === me()) || (t.assignee === me() && ['new', 'doing', 'rework'].includes(t.status))) && (S.auto.mine ? false : W.P(t.pid).manual || !S.auto.on));
const persist = () => { if (!shared()) W.save(); try { localStorage.setItem('3s-work-hb', Date.now()); } catch (e) {} };

/* ---------- actions with permission checks ---------- */
const act = (kind, t, note) => {
  if (kind === 'start') { if (!canDo(t)) return toast('Chỉ người thực hiện mới nhận việc này.', 'user'); W.start(t, me()); toast(`Đã nhận việc <b>${esc(t.code)}</b>`, 'play'); }
  if (kind === 'submit') { if (!canDo(t)) return toast('Chỉ người thực hiện mới nộp được.', 'user');
    const left = t.checklist.filter(c => !c.ok).length; if (left) { toast(t.status === 'doing' ? `Còn <b>${left}</b> bước chưa xong — làm đủ các bước từ trên xuống rồi mới nộp.` : 'Nhận việc và làm đủ các bước trước khi nộp.', 'list'); dtab = 'steps'; openTask(t.id, drawerT === t.id); return; } if (t.status !== 'doing') W.start(t, me()); W.submit(t, me()); toast(t.k === 'accept' ? 'Đã nghiệm thu dự án' : `Đã nộp thành phẩm, chờ ${esc(nm(t.reviewer))} duyệt`, t.k === 'accept' ? 'flag' : 'send'); }
  if (kind === 'approve') { if (!canReview(t)) return toast('Bạn không phải người duyệt việc này.', 'user'); W.approve(t, me(), note); toast('Đã duyệt, công việc tự chuyển sang bước tiếp theo', 'check'); }
  if (kind === 'rework') { if (!canReview(t)) return toast('Bạn không phải người duyệt việc này.', 'user'); W.rework(t, me(), note); toast('Đã trả về để sửa', 'undo'); }
  persist(); render(); if (drawerT) openTask(drawerT, true);
  if (shared()) remote(kind, { t: t.id, note: note || '' });
};

/* ---------- router ---------- */
const ROUTES = { overview: ['Tổng quan', vOverview], feed: ['Bảng tin', vFeed], projects: ['Danh mục dự án', vProjects], project: ['Dự án', vProject], kanban: ['Kanban công việc', vKanban], my: ['Việc của tôi', vMy],
  approvals: ['Chờ tôi duyệt', vApprovals], outputs: ['Thành phẩm', vOutputs], workflow: ['Quy trình làm việc', vWorkflow], org: ['Sơ đồ tổ chức', vOrg], reports: ['Báo cáo hiệu suất', vReports], calendar: ['Lịch hạn chót', vCalendar], workload: ['Khối lượng công việc', vLoad], tasks: ['Công việc', vTasks], people: ['Danh bạ nhân sự', vPeople], chat: ['Chat nội bộ', vChat] };
let route = 'overview', arg = '', q = {}, dragging = false, ptab = 'kanban', ftab = 'all', ptabStatus = 'all', mytab = 'do';
const parse = () => { const h = location.hash.replace(/^#\/?/, ''), [path, qs] = h.split('?'), [r, a] = path.split('/'); route = ROUTES[r] ? r : 'overview'; arg = a ? decodeURIComponent(a) : ''; q = Object.fromEntries(new URLSearchParams(qs || '')); };
const go = h => { location.hash = h; };
window.addEventListener('hashchange', () => { parse(); render(true); $('#side').classList.remove('on'); });
function render(scrollTop) {
  const [title, fn] = ROUTES[route]; const st = view.scrollTop;
  document.querySelectorAll('.nav[data-r]').forEach(b => b.classList.toggle('on', b.dataset.r === route || (route === 'project' && b.dataset.r === 'projects')));
  if (route === 'project' && W.P(arg)) $('#title').textContent = W.P(arg).code + ' · ' + W.P(arg).topic;
  else { const tw = String(title).split(' '), last = tw.pop(); $('#title').innerHTML = (tw.length ? esc(tw.join(' ')) + ' ' : '') + `<em class="ser">${esc(last)}</em>`; }
  $('#crumb').textContent = route === 'project' ? 'Dự án / ' + (TEAM[(W.P(arg) || {}).team] || {}).short : '3S Group · ' + PERSON[me()].name + ' (' + PERSON[me()].title + ')';
  view.classList.toggle('enter', !!scrollTop); view.innerHTML = fn(); GEN.paintThumbs(view); bindView(); if (!scrollTop) view.scrollTop = st; else view.scrollTop = 0; badges();
}
let namesV = W.namesVer;
function badges() {
  if (W.namesVer !== namesV) { namesV = W.namesVer; mkeys(); fillMe(); }
  const n = needMe().length, a = S.tasks.filter(t => t.status === 'review' && (t.reviewer === me() || (isBoss() && false))).length;
  $('#cM').textContent = n || ''; $('#cM').classList.toggle('hot', n > 0); $('#cA').textContent = a || ''; $('#cA').classList.toggle('hot', a > 0);
  $('#cP').textContent = S.projects.filter(p => p.status !== 'done').length;
  $('#clk').textContent = fdate(shared() && !Sync.lead && S.auto.on && S.realAt ? S.clock + Math.max(0, Math.min(60000, Sync.now() - S.realAt)) * S.auto.speed * 120 : S.clock); syncBadge(); $('#autoB').classList.toggle('on', S.auto.on); $('#mineB').classList.toggle('on', S.auto.mine); $('#autoB').setAttribute('aria-checked', S.auto.on); $('#mineB').setAttribute('aria-checked', S.auto.mine);
  document.querySelectorAll('#spd button').forEach(b => b.classList.toggle('on', +b.dataset.s === S.auto.speed));
  bellBadge(); bellNotify(); if ($('#bellP') && !$('#bellP').hidden) { const sg = (S.feed[0] || {}).id + '|' + lastRead(); if (sg !== bellSig) { bellSig = sg; bellRender(); } }
}

/* ---------- shared fragments ---------- */
const quick = t => { if (['new', 'rework'].includes(t.status) && canDo(t)) return ['start', 'go', I('play', 12) + ' Nhận'];
  if (t.status === 'doing' && canDo(t)) return ['submit', 'go', I('send', 12) + (t.k === 'accept' ? ' Nghiệm thu' : ' Nộp')];
  if (canReview(t)) return ['approve', 'ok', I('check', 12) + ' Duyệt']; return null; };
const taskCard = t => { const p = W.P(t.pid), c = TEAM[t.team].color, qk = quick(t);
  return `<div class="tc" draggable="true" tabindex="0" role="button" aria-label="${esc(t.code + ' ' + W.stageName(t) + ' · ' + ST[t.status])}" data-t="${t.id}" style="--c:${c}"><div class="t1">${cvi(CV(p), 'tcth')}<span>${t.code}</span>·<span>${esc(TEAM[t.team].short)}</span>${t.rev ? `<span class="rev">↩ v${t.rev + 1}</span>` : ''}</div><b>${esc(W.stageName(t))}</b><div class="small mut" style="margin-top:-4px">${esc(p.topic)}</div>
   ${t.status === 'doing' ? `<div class="bar"><i style="width:${Math.round(t.progress)}%"></i></div>` : ''}<div class="t3">${av(t.assignee, 22)}<span>${esc(nm(t.assignee))}</span><span style="margin-left:auto">${dueTxt(t)}</span>${qk ? `<button class="qa ${qk[1]}" data-qa="${qk[0]}" data-id="${t.id}">${qk[2]}</button>` : ''}</div></div>`; };
const taskRow = t => `<div class="li" tabindex="0" data-t="${t.id}">${av(t.assignee, 30)}<div class="tt"><b>${esc(W.stageName(t))} · ${esc(W.P(t.pid).topic)}</b><small>${t.code} · ${esc(TEAM[t.team].short)} · ${esc(nm(t.assignee))} → duyệt: ${esc(nm(t.reviewer))}</small></div>${stc(t.status)}<span class="small">${dueTxt(t)}</span><span class="small mut">${t.status === 'doing' ? Math.round(t.progress) + '%' : ''}</span></div>`;
const feedItem = f => `<div class="fi"><span class="k" style="--k:${KIND_C[f.kind] || '#64748b'}">${I(KIND_ICON[f.kind] || 'spark', 15)}</span>${av(f.who, 26)}<div><p><b>${esc(nm(f.who))}</b> ${f.text}</p><small>${rel(f.at)} · ${fdate(f.at)}${f.ref ? ` · <a data-ref="${f.ref.t ? 't:' + f.ref.t : 'p:' + f.ref.p}">Xem</a>` : ''}</small></div></div>`;
const statCard = (label, val, sub, color, ic = 'chart') => `<div class="card stat" style="--k:${color}"><span class="si">${I(ic, 20)}</span><small>${label}</small><b>${val}</b><em>${sub || ''}</em></div>`;

/* ---------- views ---------- */
function vOverview() {
  const all = W.teamStats(), running = S.projects.filter(p => p.status !== 'done'), wk = S.clock - 7 * W.DAY;
  const doneWk = S.tasks.filter(t => t.done && t.done > wk), onTime = doneWk.length ? Math.round(doneWk.filter(t => t.done <= t.due).length / doneWk.length * 100) : 100, need = needMe(), mp = PERSON[me()];
  const days = 14, tot = Array(days).fill(0), d0 = new Date(S.clock); d0.setHours(0, 0, 0, 0); const base = d0.getTime() - (days - 1) * W.DAY;
  S.tasks.forEach(t => { if (!t.done || t.done < base) return; const i = Math.floor((t.done - base) / W.DAY); if (i >= 0 && i < days) tot[i]++; });
  const mx = Math.max(1, ...tot), hi = tot.indexOf(Math.max(...tot)), sum14 = tot.reduce((a, c) => a + c, 0);
  /* pill bars: every day a soft bar, the busiest day navy with stripes and a value tag */
  const chart = `<svg class="pbar" viewBox="0 0 ${days * 40} 190" width="100%" height="200" role="img" aria-label="Việc hoàn thành mỗi ngày trong 14 ngày qua"><defs><pattern id="stripe" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="6" height="6" fill="var(--navy)"/><rect width="2.2" height="6" fill="rgba(255,255,255,.22)"/></pattern></defs>${tot.map((v, i) => { const h = Math.max(10, v / mx * 128), y = 162 - h, on = i === hi && v > 0; return `<rect x="${i * 40 + 9}" y="${y}" width="22" height="${h}" rx="11" fill="${on ? 'url(#stripe)' : 'var(--peri2)'}"><title>${fday(base + i * W.DAY)}: ${v} việc</title></rect>${on ? `<rect x="${i * 40 + 1}" y="${y - 27}" width="38" height="20" rx="10" fill="var(--panel)" stroke="var(--line)"/><text class="tip" x="${i * 40 + 20}" y="${y - 13}" font-size="11" text-anchor="middle" fill="var(--text)">${v}</text>` : ''}<text x="${i * 40 + 20}" y="182" font-size="10" text-anchor="middle" fill="var(--mute)">${fday(base + i * W.DAY)}</text>`; }).join('')}</svg>`;
  const prevWk = S.tasks.filter(t => t.done && t.done > wk - 7 * W.DAY && t.done <= wk).length, dl = prevWk ? Math.round((doneWk.length - prevWk) / prevWk * 100) : 0;
  const hr = new Date(S.clock).getHours(), greet = hr < 11 ? 'Chào buổi sáng' : hr < 14 ? 'Chào buổi trưa' : hr < 18 ? 'Chào buổi chiều' : 'Chào buổi tối';
  const boss = ['ct', 'gd'].includes(me()), nRev = S.tasks.filter(t => t.status === 'review' && (t.reviewer === me() || me() === 'ct')).length, nMine = S.tasks.filter(t => t.assignee === me() && t.status !== 'done').length;
  const fp = running.filter(p => p.status !== 'done').sort((a, b) => (b.priority === 'high') - (a.priority === 'high') || a.due - b.due)[0];
  const fcard = fp ? (() => { const tm = TEAM[fp.team], cur = W.T(fp.cur), pg = W.progress(fp), left = Math.ceil((fp.due - S.clock) / W.DAY);
    return `<a class="fcard" href="#/project/${fp.id}" style="--img:url(${CV(fp)})"><div><div class="ft"><span class="code">${fp.code}</span>${esc(tm.short)} · ${esc(W.TPL[fp.tpl].name)}${fp.priority === 'high' ? `<span class="pri-high">${I('flag', 13)} Ưu tiên</span>` : ''}</div>
     <h3 style="margin-top:12px">${esc(fp.topic)}</h3><p>${cur ? 'Đang ở bước <b style="color:#fff">' + esc(W.stageName(cur)) + '</b> · ' + esc(nm(cur.assignee)) : esc(W.PSTATUS[fp.status])}</p></div>
     <div class="fb"><div><span>Tiến độ</span><b>${pg}%</b></div><div class="tr"><i style="width:${pg}%"></i></div><div><span>Hạn ${fday(fp.due)}</span><span>${left >= 0 ? 'còn ' + left + ' ngày' : 'trễ ' + -left + ' ngày'}</span></div></div>
     <div class="fx">${av(fp.lead, 28)}<span>${esc(nm(fp.lead))} phụ trách</span><span class="go">Mở dự án ${I('arrow', 14)}</span></div></a>`; })()
    : `<div class="card">${empty('folder', 'Chưa có dự án nào đang chạy', 'Giao dự án mới để bắt đầu')}</div>`;
  const hero = `<div class="hero"><div class="card bal"><div class="who">${av(me(), 44)}<div><small>${greet}</small><b>${esc(mp.name)} · ${esc(mp.title)}</b></div>${need.length ? `<a class="btn pri" href="#/my">Xử lý ${need.length} việc ${I('arrow')}</a>` : ''}</div>
    <div class="big"><small>${I('box', 15)} Việc hoàn thành 7 ngày qua</small><div class="n"><b>${doneWk.length}</b><span class="ser">việc</span>${prevWk ? `<span class="delta ${dl < 0 ? 'dn' : ''}">${dl < 0 ? '↓' : '↑'} ${Math.abs(dl)}% so với tuần trước</span>` : ''}</div>
     <p>Đúng hạn <b>${onTime}%</b> · ${running.length} dự án đang chạy · ${all.doing} việc đang làm</p></div>
    <div class="qk" role="group" aria-label="Thao tác nhanh"><button type="button" data-click="newB" ${boss ? '' : 'disabled title="Chỉ Chủ tịch hoặc Giám đốc giao dự án"'}><span class="c">${I('plus', 20)}</span>Giao dự án</button>
     <a href="#/approvals"><span class="c">${I('pen', 20)}</span>${nRev ? `<em>${nRev}</em>` : ''}Duyệt việc</a><a href="#/my"><span class="c">${I('inbox', 20)}</span>${nMine ? `<em>${nMine}</em>` : ''}Việc của tôi</a>
     <a href="#/kanban"><span class="c">${I('kanban', 20)}</span>Kanban</a><a href="#/outputs"><span class="c">${I('box', 20)}</span>Thành phẩm</a><a href="#/reports"><span class="c">${I('chart', 20)}</span>Báo cáo</a></div></div>${fcard}</div>`;
  const load = W.TEAMS.map(tm => { const s = W.teamStats(tm.id), tot = Math.max(1, s.active); return `<div style="display:grid;grid-template-columns:110px 1fr 34px;gap:10px;align-items:center;font-size:12.5px;margin:7px 0"><span>${esc(tm.short)}</span><div class="bar" style="height:10px;display:flex">${['doing', 'review', 'rework', 'new'].map(k => `<i style="width:${s[k] / tot * 100}%;background:${STC[k]};border-radius:0"></i>`).join('')}</div><b style="text-align:right">${s.active}</b></div>`; }).join('');
  return `<div class="grid">
  ${hero}
  <div class="grid g6">${statCard('Dự án đang chạy', running.length, all.projDone + ' dự án đã xong', '#ea7a0c', 'folder')}${statCard('Việc đang làm', all.doing, all.new + ' việc chờ nhận', STC.doing, 'play')}${statCard('Chờ duyệt', all.review, 'trưởng nhóm & giám đốc', '#d97706', 'pen')}${statCard('Cần sửa', all.rework, 'đã trả về người làm', STC.rework, 'undo')}${statCard('Trễ hạn', all.late, 'việc quá hạn chưa xong', '#dc2626', 'alarm')}${statCard('Đúng hạn 7 ngày', onTime + '%', doneWk.length + ' việc hoàn thành', STC.done, 'check')}</div>
  ${teamStrip()}
  <div class="grid g2"><div class="card"><div class="ch">${I('chart')} Việc hoàn thành 14 ngày qua <span class="mut small" style="margin-left:auto;font-weight:500">Tổng <b style="color:var(--text)">${sum14}</b> việc</span></div><div class="cb">${chart}</div></div>
   <div class="card"><div class="ch">${I('users')} Khối lượng việc theo nhóm</div><div class="cb">${load}<div class="flow" style="margin-top:8px">${['doing', 'review', 'rework', 'new'].map(k => `<span style="color:${STC[k]}">● ${ST[k]}</span>`).join('')}</div></div></div></div>
  <div class="grid g2"><div class="card"><div class="ch">${need.length ? I('bell') + ' Cần bạn xử lý' : I('folder') + ' Dự án nổi bật'}</div><div class="list">${need.length ? need.slice(0, 8).map(taskRow).join('') : running.slice(-6).reverse().map(p => `<div class="li" tabindex="0" data-p="${p.id}"><span class="lth" style="--c:${TEAM[p.team].color}">${cvi(CV(p))}</span><div class="tt"><b>${esc(p.topic)}</b><small>${p.code} · ${esc(TEAM[p.team].short)} · ${W.PSTATUS[p.status]}</small></div><span></span><span class="small">${W.progress(p)}%</span><span></span></div>`).join('')}</div></div>
   <div class="card"><div class="ch">${I('feed')} Hoạt động mới</div><div class="feed">${S.feed.slice(0, 8).map(feedItem).join('')}</div></div></div></div>`;
}
function teamStrip() {
  return `<div class="tstrip" role="list" aria-label="Các nhóm trong tập đoàn">${W.TEAMS.map(t => { const s = W.teamStats(t.id);
    return `<a role="listitem" class="tsi" href="#/kanban?team=${t.id}" style="--c:${t.color}">${cvi(GEN.teamCover ? GEN.teamCover(t.id) : '')}<span class="tsb"><b>${esc(t.short)}</b><small>${s.projects} dự án · ${s.active} việc mở${s.late ? ` · <em>${s.late} trễ</em>` : ''}</small></span></a>`; }).join('')}</div>`;
}
function vFeed() {
  const kinds = [['all', 'Tất cả'], ['assign', 'Giao việc'], ['submit', 'Nộp'], ['approve', 'Duyệt'], ['rework', 'Trả sửa'], ['done', 'Nghiệm thu']];
  const list = S.feed.filter(f => ftab === 'all' || f.kind === ftab || (ftab === 'assign' && f.kind === 'forward')).slice(0, 120);
  return `<div class="toolbar"><div class="tabs" id="ftabs">${kinds.map(([k, l]) => `<button data-k="${k}" class="${ftab === k ? 'on' : ''}">${l}</button>`).join('')}</div></div><div class="card"><div class="feed">${list.map(feedItem).join('') || empty('feed', 'Chưa có hoạt động')}</div></div>`;
}
function projectCard(p) {
  const tm = TEAM[p.team], ts = W.tasksOf(p.id), h = W.health(p), pg = W.progress(p), cur = W.T(p.cur), n = W.stagesOf(p).length, doneSt = ts.filter(t => t.status === 'done' && typeof t.stage === 'number').length;
  const late = ts.filter(isLate).length, rv = ts.filter(t => t.status === 'review').length, rw = ts.filter(t => t.status === 'rework').length, ppl = [...new Set([p.owner, p.lead, ...ts.map(t => t.assignee)])];
  return `<div class="card pc" tabindex="0" data-p="${p.id}" style="--c:${tm.color}"><div class="pcv" title="${esc(GEN.coverCredit ? GEN.coverCredit(CV(p)) : '')}">${cvi(CV(p))}<span class="code">${p.code}</span>${p.priority === 'high' ? `<span class="pcp">${I('flag', 12)} Ưu tiên</span>` : ''}<span class="hl ${hlc(h)}">Điểm ${h}</span><small class="pct">${esc(tm.short)} · ${esc(W.TPL[p.tpl].name)}</small></div><div class="h"><b>${esc(p.topic)}</b></div>
   <div class="mid">${ring(pg, tm.color)}<div class="info"><div><b>${doneSt}/${n}</b> bước đã xong · ${W.PSTATUS[p.status]}</div>
   <div>${cur && p.status !== 'done' ? `Đang ở: <b>${esc(W.stageName(cur))}</b> · ${esc(nm(cur.assignee))}` : p.status === 'done' ? `Nghiệm thu ${fday(p.done)} · đạt ${p.result.kpi}% KPI` : ''}</div><div class="mut">${esc(nm(p.owner))} → ${esc(nm(p.lead))} · hạn ${fday(p.due)}</div></div></div>
   <div class="acts">${late ? `<span class="chip bad">${I('alarm', 13)} ${late} trễ hạn</span>` : ''}${rv ? `<span class="chip warn">${I('pen', 13)} ${rv} chờ duyệt</span>` : ''}${rw ? `<span class="chip bad">${I('undo', 13)} ${rw} cần sửa</span>` : ''}<span class="chip">${I('box', 13)} ${ts.filter(t => t.out).length} thành phẩm</span></div>
   <div class="foot"><div class="avs">${ppl.slice(0, 6).map(i => av(i, 24)).join('')}</div><span style="margin-left:auto"></span><a data-go="#/project/${p.id}?tab=kanban">Kanban</a><a data-go="#/project/${p.id}?tab=gantt">Tiến độ</a><a data-go="#/project/${p.id}?tab=out">Thành phẩm</a></div></div>`;
}
function vProjects() {
  const qs = (q.q || '').toLowerCase(), team = q.team || '';
  const all = S.projects.filter(p => (!team || p.team === team) && (!qs || (p.topic + p.code).toLowerCase().includes(qs)));
  const cnt = k => all.filter(p => k === 'all' || p.status === k).length, list = all.filter(p => ptabStatus === 'all' || p.status === ptabStatus).sort((a, b) => (a.status === 'done') - (b.status === 'done') || b.created - a.created);
  const due7 = S.tasks.filter(t => t.status !== 'done' && t.due - S.clock < 7 * W.DAY).length, warn = S.tasks.filter(t => isLate(t) || t.status === 'rework').length;
  return `<div class="grid g3" style="margin-bottom:16px">${statCard('Đang chạy', S.projects.filter(p => p.status !== 'done').length, 'dự án đang hoạt động', '#ea7a0c', 'folder')}${statCard('Việc 7 ngày tới', due7, 'đến hạn trong tuần', STC.doing, 'clock')}${statCard('Cảnh báo', warn, 'trễ hạn hoặc bị trả sửa', '#dc2626', 'alarm')}</div>
  <div class="toolbar"><span class="sfield">${I('search')}<input class="inp" id="pq" type="search" aria-label="Tìm dự án" placeholder="Tìm theo tên, mã dự án…" value="${esc(q.q || '')}" style="min-width:260px"></span><select class="inp" id="pteam"><option value="">Tất cả nhóm</option>${W.TEAMS.map(t => `<option value="${t.id}" ${team === t.id ? 'selected' : ''}>${esc(t.short)}</option>`).join('')}</select>
  <div class="tabs" id="ptabs">${[['all', 'Tất cả'], ['run', 'Đang chạy'], ['plan', 'Lên kế hoạch'], ['accept', 'Chờ nghiệm thu'], ['done', 'Hoàn thành']].map(([k, l]) => `<button data-k="${k}" class="${ptabStatus === k ? 'on' : ''}">${l}<span>${cnt(k)}</span></button>`).join('')}</div></div>
  <div class="pgrid">${list.slice(0, 60).map(projectCard).join('') || empty('folder', 'Không có dự án phù hợp', 'Thử bỏ bớt bộ lọc hoặc đổi từ khóa')}</div>`;
}
function vProject() {
  const p = W.P(arg); if (!p) return '<div class="empty">Không tìm thấy dự án</div>'; if (q.tab) { ptab = q.tab; q.tab = ''; }
  const tm = TEAM[p.team], ts = W.tasksOf(p.id), st = W.stagesOf(p), plan = ts.find(t => t.k === 'plan'), acc = ts.find(t => t.k === 'accept');
  const steps = [{ n: 'Giao dự án', who: p.owner, s: 'done' }, { n: 'Lập kế hoạch', who: p.lead, s: plan ? plan.status : 'new' }, ...st.map((s, i) => { const t = [...ts].reverse().find(x => x.stage === i); return { n: s.name, who: t ? t.assignee : (p.plan || [])[i], s: t ? t.status : 'todo' }; }), { n: 'Nghiệm thu', who: p.owner, s: acc ? acc.status : 'todo' }];
  const stepper = `<div class="stepper">${steps.map((s, i) => `<div class="stp ${s.s === 'done' ? 'done' : ['doing', 'review', 'rework', 'new'].includes(s.s) && s.s !== 'todo' ? 'cur' : ''}"><div class="n"><i>${s.s === 'done' ? I('check', 13) : i + 1}</i></div><b>${esc(s.n)}</b><small>${s.who ? esc(nm(s.who)) : '—'}${s.s !== 'todo' && s.s !== 'done' ? ' · ' + ST[s.s] : ''}</small></div>`).join('')}</div>`;
  let body = '';
  if (ptab === 'kanban') body = kanbanCols(ts);
  if (ptab === 'list') body = `<div class="card"><div class="list">${ts.map(taskRow).join('')}</div></div>`;
  if (ptab === 'gantt') { const t0 = p.created, t1 = Math.max(p.due, S.clock, ...ts.map(t => t.done || t.due)) + W.DAY / 2, X = v => ((v - t0) / (t1 - t0) * 100).toFixed(2);
    body = `<div class="card cb gantt"><div class="gr"><span></span><div class="small mut" style="display:flex;justify-content:space-between"><span>${fday(t0)}</span><span>${fday((t0 + t1) / 2)}</span><span>${fday(t1)}</span></div></div>${ts.map(t => { const a = t.started || t.created, b = t.done || Math.max(S.clock, a + 36e5); return `<div class="gr" data-t="${t.id}" style="cursor:pointer"><span class="lbl">${av(t.assignee, 20)} ${esc(W.stageName(t))}</span><div class="gtrack"><i style="left:${X(a)}%;width:${Math.max(1.5, X(b) - X(a))}%;background:${STC[t.status]}">${t.rev ? '↩' + t.rev : ''}</i><span class="gnow" style="left:${X(S.clock)}%"></span><span class="gnow" style="left:${X(t.due)}%;background:#94a3b8;width:1px"></span></div></div>`; }).join('')}<div class="small mut">Vạch đỏ: thời điểm hiện tại · vạch xám: hạn của từng việc</div></div>`; }
  if (ptab === 'out') body = `<div class="ogrid">${ts.filter(t => t.out).map(outCard).join('') || empty('box', 'Chưa có thành phẩm', 'Thành phẩm xuất hiện khi nhân viên nộp việc')}</div>`;
  if (ptab === 'act') body = `<div class="card"><div class="feed">${S.feed.filter(f => f.ref && (f.ref.p === p.id || (f.ref.t && (W.T(f.ref.t) || {}).pid === p.id))).map(feedItem).join('') || empty('feed', 'Chưa có hoạt động')}</div></div>`;
  return `<div class="card phd" style="--c:${tm.color};margin-bottom:14px"><div class="phero" title="${esc(GEN.coverCredit ? GEN.coverCredit(CV(p)) : '')}">${cvi(CV(p))}<div class="phin">${ring(W.progress(p), '#fff', 64)}<div style="flex:1;min-width:220px"><div class="small mut">${p.code} · ${esc(tm.name)} · ${esc(W.TPL[p.tpl].name)}</div><h2 style="margin:2px 0;font-size:20px">${esc(p.topic)}</h2><div class="small" style="display:flex;gap:6px;align-items:center">${I('target', 14)} ${esc(p.goal)}</div></div>
   <div class="people" style="grid-template-columns:repeat(2,minmax(150px,1fr))"><div>${av(p.owner)}<span><small>Người giao</small>${esc(nm(p.owner))}</span></div><div>${av(p.lead)}<span><small>Trưởng nhóm</small>${esc(nm(p.lead))}</span></div></div>
   <span class="hl ${hlc(W.health(p))}" style="font-size:13px">Điểm sức khỏe ${W.health(p)}</span></div></div><div class="cb">${stepper}</div></div>
  <div class="toolbar"><div class="tabs" id="ptab">${[['kanban', 'Kanban'], ['list', 'Danh sách'], ['gantt', 'Tiến độ'], ['out', 'Thành phẩm'], ['act', 'Hoạt động']].map(([k, l]) => `<button data-k="${k}" class="${ptab === k ? 'on' : ''}">${l}</button>`).join('')}</div><span class="mut small" style="margin-left:auto">Hạn dự án: ${fdate(p.due)}</span></div>${body}`;
}
function kanbanCols(ts) {
  return `<div class="kb">${['new', 'doing', 'review', 'rework', 'done'].map(s => { let l = ts.filter(t => t.status === s); if (s === 'done') l = l.sort((a, b) => b.done - a.done); const shown = l.slice(0, s === 'done' ? 12 : 40);
    return `<section class="col" data-s="${s}" style="--k:${STC[s]}"><header>${ST[s]}<em>${l.length}</em></header>${shown.map(taskCard).join('')}${l.length > shown.length ? `<div class="more">+${l.length - shown.length} việc khác</div>` : ''}</section>`; }).join('')}</div>`;
}
let kq = '', kwho = '', klate = false;
const kanbanTasks = () => { const team = q.team || '', mineOnly = q.mine === '1', k = kq.trim().toLowerCase();
  return S.tasks.filter(t => (!team || t.team === team) && (!mineOnly || t.assignee === me() || t.reviewer === me()) && (!kwho || t.assignee === kwho) && (!klate || isLate(t))
    && (!k || (t.code + ' ' + W.stageName(t) + ' ' + W.P(t.pid).topic + ' ' + nm(t.assignee) + ' ' + nm(t.reviewer)).toLowerCase().includes(k))); };
function vKanban() {
  const team = q.team || '', mineOnly = q.mine === '1', ts = kanbanTasks(), who = (team ? W.members(team) : W.PEOPLE.filter(p => p.team)), lateN = S.tasks.filter(t => (!team || t.team === team) && isLate(t)).length;
  if (kwho && !who.some(p => p.id === kwho)) kwho = '';
  return `${taskBar('kanban')}<div class="toolbar kfl"><span class="sfield">${I('search')}<input class="inp" id="kq" type="search" value="${esc(kq)}" placeholder="Tìm mã việc, dự án, người…" aria-label="Tìm trong Kanban" style="min-width:230px"></span>
  <select class="inp" id="kteam" aria-label="Lọc theo nhóm"><option value="">Tất cả nhóm</option>${W.TEAMS.map(t => `<option value="${t.id}" ${team === t.id ? 'selected' : ''}>${esc(t.short)}</option>`).join('')}</select>
  <select class="inp" id="kwho" aria-label="Lọc theo người thực hiện"><option value="">Mọi người thực hiện</option>${who.map(p => `<option value="${p.id}" ${kwho === p.id ? 'selected' : ''}>${esc(MKEY[p.id])} · ${esc(p.title)}</option>`).join('')}</select>
  <label class="chip" style="cursor:pointer"><input type="checkbox" id="kmine" ${mineOnly ? 'checked' : ''}> Liên quan đến tôi</label>
  <label class="chip${lateN ? ' hot' : ''}" style="cursor:pointer"><input type="checkbox" id="klate" ${klate ? 'checked' : ''}> Đang trễ hạn <b>${lateN}</b></label>
  ${kq || kwho || klate ? `<button class="btn sm" data-kclear>Bỏ lọc</button>` : ''}
  <button class="btn sm" data-xls="kanban" style="margin-left:auto">${I('file', 14)} Xuất Excel</button></div>
  <p class="mut small" style="margin:-6px 0 12px">${ts.length} việc khớp bộ lọc · kéo thẻ sang cột khác để nhận việc, nộp, duyệt hoặc trả sửa</p>${kanbanCols(ts)}`;
}
function vMy() {
  const tabs = [['do', 'Tôi thực hiện', t => t.assignee === me()], ['rv', 'Tôi duyệt', t => t.reviewer === me()], ['mk', 'Tôi giao', t => t.creator === me()]];
  const f = tabs.find(x => x[0] === mytab)[2], list = S.tasks.filter(f).sort((a, b) => (a.status === 'done') - (b.status === 'done') || a.due - b.due);
  const open = list.filter(t => t.status !== 'done'), done = list.filter(t => t.status === 'done').slice(-15).reverse();
  return `<div class="toolbar"><div class="tabs" id="mytabs">${tabs.map(([k, l, fn]) => `<button data-k="${k}" class="${mytab === k ? 'on' : ''}">${l}<span>${S.tasks.filter(fn).filter(t => t.status !== 'done').length}</span></button>`).join('')}</div>
  <span class="mut small" style="margin-left:auto">Đổi vai trò ở góc trên để xem hệ thống dưới góc nhìn của từng người</span></div>
  <div class="card" style="margin-bottom:14px"><div class="ch">Đang mở <span class="mut">${open.length}</span></div><div class="list">${open.map(taskRow).join('') || empty('checks', 'Không có việc đang mở', 'Bạn đã xử lý hết phần việc của mình')}</div></div>
  <div class="card"><div class="ch">Đã xong gần đây</div><div class="list">${done.map(taskRow).join('') || empty('history', 'Chưa có việc hoàn thành')}</div></div>`;
}
function vApprovals() {
  const list = S.tasks.filter(t => t.status === 'review' && (t.reviewer === me() || (isBoss() && q.all === '1'))).sort((a, b) => a.submitted - b.submitted);
  const allN = S.tasks.filter(t => t.status === 'review').length;
  return `<div class="toolbar"><span>${list.length ? `<b>${list.length}</b> thành phẩm chờ bạn duyệt` : 'Không có thành phẩm nào chờ bạn duyệt.'}</span>${isBoss() ? `<label class="chip" style="cursor:pointer;margin-left:auto"><input type="checkbox" id="apall" ${q.all === '1' ? 'checked' : ''}> Chủ tịch xem tất cả (${allN})</label>` : ''}</div>
  <div class="grid">${list.slice(0, 20).map(t => `<div class="card"><div class="ch" style="padding-bottom:10px">${av(t.assignee)} <span>${esc(nm(t.assignee))} nộp <b>${esc(W.stageName(t))}</b> · ${esc(W.P(t.pid).topic)}</span><span class="mut small" style="margin-left:auto">${t.code} · ${rel(t.submitted)}</span></div>
   <div class="cb" style="padding-top:0"><div class="out" style="max-height:380px;overflow:auto">${GEN.gen(t)}</div><div class="acts" style="margin-top:10px"><input class="inp" data-note="${t.id}" placeholder="Góp ý (không bắt buộc)…" style="flex:1;min-width:200px"><button class="btn ok" data-ap="${t.id}">${I('check')} Duyệt & chuyển tiếp</button><button class="btn bad" data-rw="${t.id}">${I('undo')} Yêu cầu sửa</button><button class="btn" data-t="${t.id}">Chi tiết</button></div></div></div>`).join('') || `<div class="card">${empty('spark', 'Mọi thứ đã được duyệt', 'Thành phẩm mới sẽ xuất hiện ở đây khi nhân viên nộp')}</div>`}</div>`;
}
const outKind = t => (t.k === 'plan' ? 'Kế hoạch' : t.k === 'accept' ? 'Nghiệm thu' : W.stageName(t));
function outCard(t) {
  const p = W.P(t.pid), tm = TEAM[t.team], vis = ['thumb', 'kv', 'post'].includes(t.k), icons = { edit: 'film', record: 'film', shoot: 'film', storyboard: 'film', script: 'file', idea: 'bulb', seo: 'search', publish: 'trend', adsreport: 'trend', enroll: 'trend', livereport: 'trend', insight: 'trend', plan: 'map', accept: 'flag', code: 'code', test: 'flask', release: 'zap', media: 'coins', budget: 'coins', jd: 'users', interview: 'users', onboard: 'users', source: 'users', stream: 'zap', run: 'zap', design: 'pen', req: 'list', outline: 'list', lessons: 'bulb', landing: 'cube' };
  return `<div class="card oc" tabindex="0" data-t="${t.id}"><div class="pv" style="background:radial-gradient(120% 120% at 0% 0%,${tm.color}2e,transparent 60%),var(--panel2)">${vis ? '' : cvi(CV(p, 2), 'cvi pvbg')}${vis ? `<canvas class="thumb" width="640" height="360" data-t="${esc(p.topic)}" data-c="${tm.color}" data-v="${t.k === 'kv' ? 3 : 0}"></canvas>` : `<span class="pvi" style="--c:${tm.color}">${I(icons[t.k] || 'file', 30)}</span>`}<span class="k">${esc(outKind(t))}</span></div>
   <div class="b"><b>${esc(p.topic)}</b><small>${esc(tm.short)} · ${esc(nm(t.assignee))} · bản v${t.out.rev + 1}</small><small>${stc(t.status)} ${fdate(t.out.at)}</small></div></div>`;
}
function vOutputs() {
  const team = q.team || '', list = S.tasks.filter(t => t.out && (!team || t.team === team)).sort((a, b) => b.out.at - a.out.at).slice(0, 48);
  return `<div class="toolbar"><select class="inp" id="oteam"><option value="">Tất cả nhóm</option>${W.TEAMS.map(t => `<option value="${t.id}" ${team === t.id ? 'selected' : ''}>${esc(t.short)}</option>`).join('')}</select><span class="mut small">Mỗi công việc khi nộp đều có thành phẩm: kịch bản, bản dựng, thumbnail, báo cáo…</span></div><div class="ogrid">${list.map(outCard).join('')}</div>`;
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
function vReports() {
  const rows = W.TEAMS.map(t => { const ts = S.tasks.filter(x => x.team === t.id), d = ts.filter(x => x.status === 'done'), ot = d.length ? Math.round(d.filter(x => x.done <= x.due).length / d.length * 100) : 100,
    rw = d.length ? (d.reduce((a, x) => a + x.rev, 0) / d.length).toFixed(2) : '0', cyc = d.length ? Math.round(d.reduce((a, x) => a + (x.done - x.created), 0) / d.length / 36e5) : 0, s = W.teamStats(t.id);
    return [t, s.projDone, d.length, ot, rw, cyc, s.active]; });
  const ppl = W.PEOPLE.filter(p => p.team).map(p => { const d = S.tasks.filter(t => t.assignee === p.id && t.status === 'done'); return [p, d.length, d.length ? Math.round(d.filter(t => t.done <= t.due).length / d.length * 100) : 0, d.filter(t => !t.rev).length]; }).sort((a, b) => b[1] - a[1] || b[2] - a[2]).slice(0, 12);
  const mx = Math.max(1, ...rows.map(r => r[2]));
  return `<div class="toolbar"><span class="mut small">Số liệu tính trên toàn bộ dữ liệu công ty đến ${fdate(S.clock)}</span><button class="btn sm" data-xls="reports" style="margin-left:auto">${I('file', 14)} Xuất Excel (4 trang tính)</button></div><div class="grid g2"><div class="card"><div class="ch">${I('chart')} Hiệu suất theo nhóm</div><div class="cb"><table class="dt"><thead><tr><th>Nhóm</th><th>Dự án xong</th><th>Việc xong</th><th>Đúng hạn</th><th>TB lần sửa</th><th>Chu kỳ TB</th><th>Đang mở</th></tr></thead><tbody>${rows.map(([t, pd, d, ot, rw, cyc, a]) => `<tr><td><span class="code" style="--c:${t.color}">${esc(t.short)}</span></td><td>${pd}</td><td><div style="display:flex;align-items:center;gap:8px"><div class="bar" style="width:70px"><i style="width:${d / mx * 100}%;background:${t.color}"></i></div>${d}</div></td><td class="${ot < 80 ? 'late' : ''}">${ot}%</td><td>${rw}</td><td>${cyc} giờ</td><td>${a}</td></tr>`).join('')}</tbody></table></div></div>
  <div class="card"><div class="ch">${I('trophy')} Nhân sự xuất sắc</div><div class="list">${ppl.map(([p, d, ot, first], i) => `<div class="li" tabindex="0" data-person="${p.id}" style="grid-template-columns:22px auto 1fr auto auto"><b class="mut">${i + 1}</b>${av(p.id, 30)}<div class="tt"><b>${esc(p.name)}</b><small>${esc(p.title)} · ${esc(TEAM[p.team].short)}</small></div><span class="chip">${d} việc</span><span class="small mut">${ot}% đúng hạn · ${first} lần duyệt ngay</span></div>`).join('')}</div></div></div>`;
}

/* ---------- staff directory: the company edits names and titles itself (also shown in the 3D office) ---------- */
let pedit = '', pq = '';
const canPpl = () => W.canPeople(me());
const pplList = () => { const k = vfold(q.q != null ? q.q : pq).trim().split(/\s+/).filter(Boolean); return W.PEOPLE.filter(p => (!q.team || p.team === q.team || (q.team === 'bld' && !p.team)) && k.every(w => (vfold(p.name + ' ' + p.title + ' ' + (p.team ? TEAM[p.team].name + ' ' + TEAM[p.team].short : 'ban lãnh đạo')) + ' ' + p.id).includes(w))); };
function vPeople() {
  const l = pplList(), own = Object.keys(S.names || {}).length, ed = canPpl(), nOpen = {};
  S.tasks.forEach(t => { if (t.status !== 'done') nOpen[t.assignee] = (nOpen[t.assignee] || 0) + 1; });
  const row = p => { const c = (S.names || {})[p.id], b = W.BASE[p.id], tm = p.team && TEAM[p.team];
    const cell = pedit === p.id ? `<td colspan="2"><div class="pedi"><input class="inp" id="peN" maxlength="40" value="${esc(p.name)}" aria-label="Họ tên"><input class="inp" id="peT" maxlength="60" value="${esc(p.title)}" aria-label="Chức vụ"><button class="btn pri sm" data-psave="${p.id}">${I('check', 14)} Lưu</button><button class="btn sm" data-pcancel>Huỷ</button>${c ? `<button class="btn sm" data-preset="${p.id}" title="Trở lại ${esc(b[0])} · ${esc(b[1])}">Tên gốc</button>` : ''}</div></td>`
      : `<td><div class="pnm" tabindex="0" data-person="${p.id}">${av(p.id, 30)}<b>${esc(p.name)}</b>${c ? '<span class="chip" title="Đã sửa so với tên gốc">đã sửa</span>' : ''}</div></td><td>${esc(p.title)}</td>`;
    return `<tr><td class="code2">${p.id}</td>${cell}<td>${tm ? `<span class="code" style="--c:${tm.color}">${esc(tm.short)}</span>` : 'Ban lãnh đạo'}</td><td>T${tm ? tm.fl : p.id === 'ct' ? 17 : 16}</td><td>${nOpen[p.id] || 0}</td><td>${ed && pedit !== p.id ? `<button class="btn sm" data-pedit="${p.id}" aria-label="Sửa ${esc(p.name)}">Sửa</button>` : ''}</td></tr>`; };
  return `<div class="toolbar"><span class="sfield">${I('search')}<input class="inp" id="pplQ" type="search" placeholder="Tìm tên, chức vụ, phòng, mã…" aria-label="Tìm nhân sự" value="${esc(q.q != null ? q.q : pq)}" style="width:260px"></span>
   <select class="inp" id="pplT" aria-label="Lọc theo phòng"><option value="">Mọi phòng ban</option><option value="bld" ${q.team === 'bld' ? 'selected' : ''}>Ban lãnh đạo</option>${W.TEAMS.map(t => `<option value="${t.id}" ${q.team === t.id ? 'selected' : ''}>${esc(t.name)}</option>`).join('')}</select>
   <span class="mut small">${l.length} / ${W.PEOPLE.length} người${own ? ` · ${own} người đã sửa` : ''}</span>
   <button class="btn sm" data-xls="people" style="margin-left:auto">${I('file', 14)} Xuất Excel</button>${ed ? `<button class="btn pri sm" data-ppaste>${I('users', 14)} Dán từ Excel</button>` : ''}</div>
  ${ed ? '' : '<p class="mut small" style="margin:0 0 12px">Chỉ Chủ tịch, Giám đốc và Trưởng phòng HCNS sửa được danh bạ.</p>'}
  <div class="card" style="overflow:auto"><table class="dt ppl"><thead><tr><th>Mã</th><th>Họ tên</th><th>Chức vụ</th><th>Phòng</th><th>Tầng</th><th>Việc mở</th><th></th></tr></thead><tbody>${l.map(row).join('')}</tbody></table>${l.length ? '' : empty('user', 'Không tìm thấy ai phù hợp', 'Thử gõ ít chữ hơn hoặc chọn mọi phòng ban')}</div>`;
}
/* apply here at once, then queue on the company server; 60 people per action */
async function savePeople(list) {
  if (!canPpl()) return toast('Chỉ Chủ tịch, Giám đốc và Trưởng phòng HCNS sửa được danh bạ', 'user');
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
  else if ((b = g('[data-psave]'))) { const l = [[b.dataset.psave, $('#peN').value, $('#peT').value]]; pedit = ''; savePeople(l); }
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
const fstamp = () => { const d = new Date(S.clock); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
const taskRows = ts => [['Mã việc', 'Bước', 'Dự án', 'Nhóm', 'Người thực hiện', 'Người duyệt', 'Trạng thái', 'Tiến độ (%)', 'Hạn', 'Hoàn thành', 'Đúng hạn', 'Số lần sửa'],
  ...ts.map(t => [t.code, W.stageName(t), W.P(t.pid).code + ' · ' + W.P(t.pid).topic, TEAM[t.team].short, nm(t.assignee), nm(t.reviewer), ST[t.status], Math.round(t.status === 'done' ? 100 : t.progress || 0), fdate(t.due) + '/' + new Date(t.due).getFullYear(), t.status === 'done' ? fdate(t.done) : '', t.status === 'done' ? (t.done <= t.due ? 'Có' : 'Trễ') : (isLate(t) ? 'Đang trễ' : ''), t.rev || 0])];

function exportXls(kind) {
  if (kind === 'tasks') return xlsx(`3S-Work-Cong-viec-${fstamp()}.xlsx`, [{ name: 'Công việc', rows: taskRows(tasksForExport()) }]);
  if (kind === 'kanban') return xlsx(`3S-Work-Kanban-${fstamp()}.xlsx`, [{ name: 'Công việc', rows: taskRows(kanbanTasks().sort((a, b) => a.due - b.due)) }]);
  if (kind === 'workload') { const rows = [['Nhóm', 'Nhân sự', 'Chức danh', 'Việc đang mở', 'Đang làm', 'Cần sửa', 'Chờ nhận', 'Đã nộp chờ duyệt', 'Phải duyệt', 'Đang trễ', 'Đánh giá']];
    W.TEAMS.filter(t => !ldTeam || t.id === ldTeam).forEach(t => W.members(t.id).forEach(p => { const ts = S.tasks.filter(x => x.assignee === p.id && x.status !== 'done'), c = s => ts.filter(x => x.status === s).length, late = ts.filter(isLate).length, rv = S.tasks.filter(x => x.reviewer === p.id && x.status === 'review').length;
      rows.push([t.short, p.name, p.title, ts.length, c('doing'), c('rework'), c('new'), c('review'), rv, late, ts.length >= 5 || late >= 2 ? 'Quá tải' : !ts.length && !rv ? 'Đang rảnh' : 'Vừa sức']); }));
    return xlsx(`3S-Work-Khoi-luong-${fstamp()}.xlsx`, [{ name: 'Khối lượng việc', rows }]); }
  if (kind === 'people') return xlsx(`3S-Danh-ba-nhan-su-${fstamp()}.xlsx`, [{ name: 'Nhân sự', rows: [['Mã', 'Họ tên', 'Chức vụ', 'Phòng', 'Công ty', 'Tầng'], ...pplList().map(p => [p.id, p.name, p.title, p.team ? TEAM[p.team].name : 'Ban lãnh đạo', p.team ? TEAM[p.team].co : p.id === 'ct' ? '3S Group' : '3S Media', p.team ? TEAM[p.team].fl : p.id === 'ct' ? 17 : 16])] }]);
  if (kind === 'reports') { const teams = [['Nhóm', 'Dự án hoàn thành', 'Việc hoàn thành', 'Đúng hạn (%)', 'TB lần sửa', 'Chu kỳ TB (giờ)', 'Việc đang mở']];
    W.TEAMS.forEach(t => { const d = S.tasks.filter(x => x.team === t.id && x.status === 'done'), st = W.teamStats(t.id);
      teams.push([t.name, st.projDone, d.length, d.length ? Math.round(d.filter(x => x.done <= x.due).length / d.length * 100) : 100, d.length ? +(d.reduce((a, x) => a + x.rev, 0) / d.length).toFixed(2) : 0, d.length ? Math.round(d.reduce((a, x) => a + (x.done - x.created), 0) / d.length / 36e5) : 0, st.active]); });
    const ppl = [['Nhân sự', 'Chức danh', 'Nhóm', 'Việc hoàn thành', 'Đúng hạn (%)', 'Duyệt ngay lần đầu', 'Đang mở']];
    W.PEOPLE.filter(p => p.team).forEach(p => { const all = S.tasks.filter(t => t.assignee === p.id), d = all.filter(t => t.status === 'done');
      ppl.push([p.name, p.title, TEAM[p.team].short, d.length, d.length ? Math.round(d.filter(t => t.done <= t.due).length / d.length * 100) : 0, d.filter(t => !t.rev).length, all.length - d.length]); });
    const prj = [['Mã dự án', 'Chủ đề', 'Nhóm', 'Trạng thái', 'Người giao', 'Trưởng nhóm', 'KPI đạt (%)']];
    S.projects.forEach(p => prj.push([p.code, p.topic, TEAM[p.team].short, W.PSTATUS[p.status], nm(p.owner), nm(p.lead), p.result ? p.result.kpi : '']));
    return xlsx(`3S-Work-Bao-cao-${fstamp()}.xlsx`, [{ name: 'Theo nhóm', rows: teams }, { name: 'Theo nhân sự', rows: ppl }, { name: 'Dự án', rows: prj }, { name: 'Tất cả công việc', rows: taskRows(S.tasks.slice().sort((a, b) => a.due - b.due)) }]); }
}

/* ---------- Bitrix-style task bar: view switcher, counters, create ---------- */
const vfold = x => String(x || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd');
function taskBar(cur) {
  const open = S.tasks.filter(t => t.status !== 'done'), scope = isBoss() ? open : open.filter(t => t.assignee === me() || t.reviewer === me() || t.creator === me());
  const late = scope.filter(isLate).length, rv = S.tasks.filter(t => t.status === 'review' && t.reviewer === me()).length,
    rw = open.filter(t => t.status === 'rework' && t.assignee === me()).length, doing = open.filter(t => t.status === 'doing' && t.assignee === me()).length, unread = myNotes().filter(f => f.id > lastRead()).length;
  const V = [['tasks', 'list', 'Danh sách'], ['kanban', 'kanban', 'Kanban'], ['calendar', 'clock', 'Hạn chót'], ['workload', 'users', 'Khối lượng']];
  const C = [[late, 'Quá hạn', `#/tasks?role=${isBoss() ? 'all' : 'mine'}&f=late`, 'r'], [rv, 'Chờ tôi duyệt', '#/approvals', 'y'], [rw, 'Cần sửa', '#/tasks?role=do&f=rework', 'r'], [doing, 'Tôi đang làm', '#/tasks?role=do&f=doing', 'b'], [unread, 'Tin mới', '', 'g']];
  return `<div class="tbar card"><div class="tbv" role="tablist" aria-label="Kiểu xem công việc">${V.map(([r, ic, l]) => `<button role="tab" aria-selected="${cur === r}" class="${cur === r ? 'on' : ''}" data-go="#/${r}">${I(ic, 15)}<span>${l}</span></button>`).join('')}</div>
   <div class="tbc" aria-label="Bộ đếm công việc">${C.map(([n, l, h, c]) => `<button class="cnt${n ? ' c-' + c : ''}" ${h ? `data-go="${h}"` : 'data-bell'}><b>${n}</b>${l}</button>`).join('')}</div>
   <button class="btn pri sm tbn" data-click="newB" ${['ct', 'gd'].includes(me()) ? '' : 'disabled title="Chỉ Chủ tịch hoặc Giám đốc giao dự án"'}>${I('plus', 14)} Giao dự án</button></div>`;
}

/* ---------- workflow steps of one task, top to bottom ---------- */
function taskSteps(t) {
  const sub = t.status === 'review' || t.status === 'done', cl = t.checklist, first = cl.findIndex(c => !c.ok), lastDoing = [...t.hist].reverse().find(h => h.s === 'doing');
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
let tlN = 80;
function vTasks() {
  const role = q.role || (isBoss() ? 'all' : 'mine'), f = q.f || 'open';
  const R = { mine: ['Liên quan đến tôi', t => t.assignee === me() || t.reviewer === me() || t.creator === me()], do: ['Tôi thực hiện', t => t.assignee === me()], give: ['Tôi giao', t => t.creator === me()],
    rv: ['Tôi duyệt', t => t.reviewer === me()], watch: ['Tôi theo dõi', t => W.P(t.pid).owner === me()], all: ['Tất cả', () => true] };
  const F = { open: ['Đang mở', t => t.status !== 'done'], new: ['Chờ nhận', t => t.status === 'new'], doing: ['Đang làm', t => t.status === 'doing'], review: ['Chờ duyệt', t => t.status === 'review'],
    rework: ['Cần sửa', t => t.status === 'rework'], late: ['Quá hạn', isLate], done: ['Hoàn thành', t => t.status === 'done'] };
  const rr = R[role] ? role : 'mine', ff = F[f] ? f : 'open', base = S.tasks.filter(R[rr][1]);
  const ts = base.filter(F[ff][1]).sort((a, b) => ff === 'done' ? b.done - a.done : a.due - b.due), url = (r, x) => `#/tasks?role=${r}&f=${x}`;
  return `${taskBar('tasks')}
  <div class="toolbar"><div class="tabs" role="tablist" aria-label="Vai trò">${Object.entries(R).map(([k, [l, fn]]) => `<button data-go="${url(k, ff)}" class="${rr === k ? 'on' : ''}">${l} <em class="mut">${S.tasks.filter(t => t.status !== 'done' && fn(t)).length}</em></button>`).join('')}</div></div>
  <div class="toolbar"><div class="tabs sm" role="tablist" aria-label="Trạng thái">${Object.entries(F).map(([k, [l, fn]]) => `<button data-go="${url(rr, k)}" class="${ff === k ? 'on' : ''}">${l} <em class="mut">${base.filter(fn).length}</em></button>`).join('')}</div>
   <button class="btn sm" data-xls="tasks" style="margin-left:auto">${I('file', 14)} Xuất Excel</button></div>
  <div class="card tl"><div class="tlh"><span>Công việc</span><span>Trạng thái</span><span>Các bước</span><span>Hạn chót</span><span>Người giao</span><span>Thực hiện</span></div>
  ${ts.slice(0, tlN).map(t => { const [d, n] = stepPos(t); return `<div class="tlr${isLate(t) ? ' late' : ''}" tabindex="0" role="button" data-t="${t.id}"><span class="tln"><span class="tlth" style="--c:${TEAM[t.team].color}">${cvi(CV(W.P(t.pid)))}</span><small>${t.code} · ${esc(TEAM[t.team].short)}${t.rev ? ` · <b style="color:var(--rework)">↩ v${t.rev + 1}</b>` : ''}</small><b>${esc(W.stageName(t))}</b><small class="mut">${esc(W.P(t.pid).code)} · ${esc(W.P(t.pid).topic)}</small></span>
    <span>${stc(t.status)}</span><span class="tls"><i class="sb"><i style="width:${Math.round(d / n * 100)}%;background:${STC[t.status]}"></i></i><small>${d}/${n} bước</small></span><span class="small">${dueTxt(t)}</span>
    <span class="tlp">${av(t.creator, 24)}<small>${esc(nm(t.creator))}</small></span><span class="tlp">${av(t.assignee, 24)}<small>${esc(nm(t.assignee))}</small></span></div>`; }).join('') || empty('checks', 'Không có công việc', 'Thử đổi vai trò hoặc trạng thái ở trên')}
  ${ts.length > tlN ? `<button class="btn" data-tlmore style="margin:12px auto;display:flex">Xem thêm ${Math.min(80, ts.length - tlN)} / còn ${ts.length - tlN} việc</button>` : ''}</div>`;
}
const tasksForExport = () => { const role = q.role || (isBoss() ? 'all' : 'mine'), f = q.f || 'open';
  const R = { mine: t => t.assignee === me() || t.reviewer === me() || t.creator === me(), do: t => t.assignee === me(), give: t => t.creator === me(), rv: t => t.reviewer === me(), watch: t => W.P(t.pid).owner === me(), all: () => true };
  const F = { open: t => t.status !== 'done', new: t => t.status === 'new', doing: t => t.status === 'doing', review: t => t.status === 'review', rework: t => t.status === 'rework', late: isLate, done: t => t.status === 'done' };
  return S.tasks.filter(R[role] || R.mine).filter(F[f] || F.open).sort((a, b) => a.due - b.due); };

/* ---------- chat: channels per company, team, project + direct messages ---------- */
const CHAT = { mode: '', msgs: [], top: 0, ready: false, loading: false, lastPoll: 0, err: '' };
const CLOCAL = '3s-chat-local', relR = ts => { const m = (Date.now() - ts) / 6e4; if (m < 1) return 'vừa xong'; if (m < 60) return Math.round(m) + ' phút'; const d = new Date(ts); return `${pad(d.getHours())}:${pad(d.getMinutes())}`; };
const dmId = (a, b) => 'dm:' + [a, b].sort().join('|');
const dmOther = ch => ch.slice(3).split('|').find(x => x !== me()) || me();
const inDm = ch => ch.startsWith('dm:') && ch.slice(3).split('|').includes(me());
function chatEnsure() { const m = shared() ? 's' : 'l'; if (CHAT.mode === m) return; Object.assign(CHAT, { mode: m, msgs: [], top: 0, ready: false, err: '' });
  if (m === 'l') { try { const j = JSON.parse(localStorage.getItem(CLOCAL) || 'null'); if (j && Array.isArray(j.msgs)) { CHAT.msgs = j.msgs; CHAT.top = j.top || 0; } } catch (e) {} if (!CHAT.msgs.length) chatSeed(); CHAT.ready = true; }
  else chatPull(true); }
function chatSeed() { const t0 = Date.now() - 50 * 6e4, add = (ch, who, text, m) => CHAT.msgs.push({ id: ++CHAT.top, at: t0 + m * 6e4, ch, who, text });
  add('all', 'ct', 'Chào cả nhà 3S Group! Từ hôm nay mọi trao đổi công việc gom về đây và các kênh nhóm cho dễ theo dõi nhé.', 0);
  add('all', 'gd', 'Dạ rõ ạ. Các trưởng nhóm nhắc anh em cập nhật tiến độ trên 3S Work mỗi cuối ngày giúp em.', 4);
  W.TEAMS.slice(0, 6).forEach((t, i) => { const lead = W.members(t.id, 'lead')[0] || W.members(t.id)[0]; if (lead) add('team:' + t.id, lead.id, `Kênh nhóm ${t.short}: việc gấp cứ @tên người phụ trách, mình sẽ trả lời trong ngày.`, 10 + i); });
  chatSaveLocal(); }
function chatSaveLocal() { if (CHAT.mode !== 'l') return; try { localStorage.setItem(CLOCAL, JSON.stringify({ msgs: CHAT.msgs.slice(-600), top: CHAT.top })); } catch (e) {} }
async function chatPull(force) {
  if (!shared() || CHAT.loading || !Sync.key) return; const now = Date.now();
  if (!force && now - CHAT.lastPoll < (route === 'chat' && !document.hidden ? 4000 : document.hidden ? 45000 : 15000)) return;
  CHAT.loading = true; CHAT.lastPoll = now;
  try { const r = await fetch('/api/work/chat' + (CHAT.top ? '?since=' + CHAT.top : ''), { headers: { 'x-work-key': Sync.key }, cache: 'no-store' }), j = await r.json();
    if (!j.ok) CHAT.err = j.error || 'error';
    else { CHAT.err = ''; const fresh = (j.msgs || []).filter(m => m.id > CHAT.top); if (fresh.length) { const first = !CHAT.ready; CHAT.msgs.push(...fresh); CHAT.top = fresh[fresh.length - 1].id; if (CHAT.msgs.length > 2500) CHAT.msgs = CHAT.msgs.slice(-2000); chatNew(fresh, first); } CHAT.ready = true; }
  } catch (e) { CHAT.err = 'offline'; } finally { CHAT.loading = false; }
}
/* read marks: per role, per channel; on first use everything already there counts as read */
const crKey = () => '3s-chat-read-' + (CHAT.mode === 's' ? 's-' : 'l-') + me(); /* local and shared chats have separate message ids */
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
    if (document.hidden && 'Notification' in window && Notification.permission === 'granted' && localStorage.getItem('3s-work-push') === '1') { try { const n = new Notification('💬 ' + (m.who === 'ai' ? 'Trợ lý AI' : nm(m.who)), { body: m.text.slice(0, 140), icon: 'icon-192.png', tag: 'chat-' + m.id }); n.onclick = () => { window.focus(); go('#/chat/' + encodeURIComponent(m.ch)); n.close(); }; } catch (e) {} } });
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
  if (!shared()) { CHAT.msgs.push({ id: ++CHAT.top, at: Date.now(), ch, who: me(), text }); chatSaveLocal(); chatPaint(); chatSim(ch, text); return; }
  const tmp = { id: 'tmp', at: Date.now(), ch, who: me(), text, pending: true }; CHAT.msgs.push(tmp); chatPaint();
  let ok = false;
  try { const r = await fetch('/api/work/chat', { method: 'POST', headers: { 'content-type': 'application/json', 'x-work-key': Sync.key }, body: JSON.stringify({ ch, who: me(), text }) }), j = await r.json(); ok = j.ok; if (!ok) toast('Chưa gửi được tin nhắn: ' + esc(j.error || ''), 'alarm'); }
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
const botKey = () => '3s-bot-' + me();
function botLoad() { if (BOT && BOT.me === me()) return BOT; let l = []; try { l = JSON.parse(localStorage.getItem(botKey()) || '[]'); } catch (e) {} if (!Array.isArray(l) || !l.length) l = [{ at: Date.now(), who: 'bot', html: botHello() }]; BOT = { me: me(), l }; return BOT; }
const botSave = () => { try { localStorage.setItem(botKey(), JSON.stringify(BOT.l.slice(-60))); } catch (e) {} };
function botAsk(text) { const b = botLoad(); b.l.push({ at: Date.now(), who: me(), text }); let html; try { html = botAnswer(text); } catch (e) { html = 'Xin lỗi, em gặp lỗi khi tra dữ liệu. Thử hỏi lại giúp em nhé.'; } b.l.push({ at: Date.now(), who: 'bot', html }); botSave(); chatPaint(); const box = $('#msgs'); if (box) box.scrollTop = box.scrollHeight; }
const bChips = a => `<div class="bq">${a.map(x => `<button type="button" data-bq="${esc(x)}">${esc(x)}</button>`).join('')}</div>`;
const bList = (ts, n = 8) => ts.length ? `<div class="bl">${ts.slice(0, n).map(t => `<button type="button" class="bt" data-t="${t.id}"><span><b>${t.code}</b> ${esc(W.stageName(t))}<small>${esc(W.P(t.pid).topic)} · ${esc(nm(t.assignee))}</small></span><span class="br">${stc(t.status)}<small>${dueTxt(t)}</small></span></button>`).join('')}</div>${ts.length > n ? `<small class="mut">… và ${ts.length - n} việc khác — <a data-go="#/tasks">xem tất cả</a></small>` : ''}` : '';
const BOTQ = ['Việc của tôi hôm nay', 'Việc nào đang trễ hạn?', 'Việc chờ tôi duyệt', 'Ai đang rảnh?', 'Tổng quan công ty', 'Dự án đang chạy'];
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
  if (has('mcp', 'ket noi ai', 'claude', 'chatgpt', 'cursor')) return `Bạn có thể cho Claude (hoặc AI khác hỗ trợ MCP) đọc dữ liệu 3S Work. Bấm nút bên dưới để xem địa chỉ kết nối và câu lệnh.<div class="bq"><button type="button" data-mcp>${I('code', 13)} Hướng dẫn kết nối MCP</button></div>`;
  if (has('tao du an', 'giao du an', 'du an moi', 'tao viec', 'giao viec')) return boss ? `Bấm để mở khung giao dự án mới. Dự án sẽ tự chia thành các bước theo quy trình mẫu của nhóm.<div class="bq"><button type="button" data-click="newB">${I('plus', 13)} Giao dự án mới</button></div>` : 'Chỉ Chủ tịch hoặc Giám đốc giao dự án mới. Bạn có thể nhắn trưởng nhóm trong kênh nhóm để đề xuất nhé.';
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
    return `<b>Tình hình 3S Group</b> (giờ công ty ${fdate(S.clock)}):<ul><li>${S.projects.filter(p => p.status !== 'done').length} dự án đang chạy, ${S.projects.filter(p => p.status === 'done').length} đã nghiệm thu</li><li>${open.length} việc đang mở: ${open.filter(t => t.status === 'doing').length} đang làm, ${open.filter(t => t.status === 'review').length} chờ duyệt, ${open.filter(t => t.status === 'rework').length} cần sửa</li><li>${late ? `<b style="color:var(--rework)">${late} việc trễ hạn</b>` : 'Không có việc trễ hạn'}</li><li>${done7.length} việc xong trong 7 ngày, ${done7.length ? Math.round(done7.filter(t => t.done <= t.due).length / done7.length * 100) : 100}% đúng hạn</li></ul>${bChips(['Việc nào đang trễ hạn?', 'Ai đang quá tải?', 'Dự án đang chạy'])}`; }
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
  return `<b>${p.code} · ${esc(p.topic)}</b> — ${esc(TEAM[p.team].name)}<br>${esc(W.PSTATUS[p.status])} · tiến độ <b>${W.progress(p)}%</b> · sức khỏe ${W.health(p)} · hạn ${fdate(p.due)}${cur && p.status !== 'done' ? `<br>Đang ở bước <b>${esc(W.stageName(cur))}</b> — ${esc(nm(cur.assignee))} (${ST[cur.status]})` : ''}${p.result ? `<br>Kết quả: đạt ${p.result.kpi}% KPI` : ''}<br><small class="mut">${ts.filter(t => t.status === 'done').length}/${ts.length} việc đã xong</small><div class="bq"><button type="button" data-go="#/project/${p.id}">Mở dự án</button><button type="button" data-go="#/chat/${encodeURIComponent('p:' + p.id)}">Kênh chat dự án</button></div>`; }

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
let calM = 0, calF = 'all', calD = null;
const DOWS = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];
const dayKey = ts => { const d = new Date(ts); return d.getFullYear() * 10000 + d.getMonth() * 100 + d.getDate(); };
function vCalendar() {
  const base = new Date(S.clock); base.setDate(1); base.setHours(0, 0, 0, 0); base.setMonth(base.getMonth() + calM);
  const y = base.getFullYear(), mo = base.getMonth(), start = new Date(base); start.setDate(1 - ((base.getDay() + 6) % 7));
  const filt = [['all', 'Tất cả', () => true], ['mine', 'Của tôi', t => t.assignee === me() || t.reviewer === me()], ['late', 'Đang trễ', isLate]];
  const f = (filt.find(x => x[0] === calF) || filt[0])[2], from = +start, to = from + 42 * W.DAY;
  const by = {}; S.tasks.filter(t => t.due >= from && t.due < to && f(t)).forEach(t => (by[dayKey(t.due)] = by[dayKey(t.due)] || []).push(t));
  const order = t => (isLate(t) ? 0 : t.status === 'done' ? 3 : t.status === 'review' ? 1 : 2);
  Object.values(by).forEach(l => l.sort((a, b) => order(a) - order(b) || a.due - b.due));
  const today = dayKey(S.clock), sel = calD || today, cells = [];
  for (let i = 0; i < 42; i++) { const d = new Date(start); d.setDate(start.getDate() + i); const k = dayKey(+d), l = by[k] || [], open = l.filter(t => t.status !== 'done');
    cells.push(`<button class="cd${d.getMonth() !== mo ? ' out' : ''}${k === today ? ' now' : ''}${k === sel ? ' sel' : ''}" data-day="${k}" aria-label="${d.getDate()}/${d.getMonth() + 1}: ${open.length} việc chưa xong">
     <span class="dn">${d.getDate()}</span>${open.slice(0, 3).map(t => `<span class="cc${isLate(t) ? ' lt' : ''}" style="--c:${TEAM[t.team].color}">${esc(W.stageName(t))}</span>`).join('')}${open.length > 3 ? `<span class="more">+${open.length - 3} việc</span>` : ''}${l.length > open.length ? `<span class="okd">✓ ${l.length - open.length} xong</span>` : ''}
     ${open.length ? `<span class="dots">${open.slice(0, 5).map(t => `<i style="background:${isLate(t) ? '#ef4444' : TEAM[t.team].color}"></i>`).join('')}</span>` : ''}</button>`); }
  const sd = new Date(Math.floor(sel / 10000), Math.floor(sel / 100) % 100, sel % 100), list = by[sel] || [];
  const mOpen = S.tasks.filter(t => t.status !== 'done' && new Date(t.due).getMonth() === mo && new Date(t.due).getFullYear() === y && f(t)).length;
  return `${taskBar('calendar')}<div class="toolbar"><div class="tabs" id="caltabs">${filt.map(([k, l]) => `<button data-k="${k}" class="${calF === k ? 'on' : ''}">${l}</button>`).join('')}</div>
   <div class="calnav"><button class="btn sm" data-cal="-1" aria-label="Tháng trước">‹</button><b>Tháng ${mo + 1}/${y}</b><button class="btn sm" data-cal="1" aria-label="Tháng sau">›</button><button class="btn sm" data-cal="0">Hôm nay</button></div>
   <span class="mut small" style="margin-left:auto">${mOpen} việc chưa xong có hạn trong tháng</span></div>
  <div class="card cal"><div class="cw">${DOWS.map(d => `<span>${d}</span>`).join('')}</div><div class="cg">${cells.join('')}</div></div>
  <div class="card" style="margin-top:14px"><div class="ch">${I('clock')} Hạn ngày ${pad(sd.getDate())}/${pad(sd.getMonth() + 1)}/${sd.getFullYear()} <span class="mut">${list.length}</span></div><div class="list">${list.map(taskRow).join('') || empty('clock', 'Không có việc đến hạn ngày này', 'Chọn một ngày khác trên lịch')}</div></div>`;
}

/* ---------- workload: who is overloaded, who is free ---------- */
let ldTeam = '';
function vLoad() {
  const teams = W.TEAMS.filter(t => !ldTeam || t.id === ldTeam);
  const row = p => { const ts = S.tasks.filter(t => t.assignee === p.id && t.status !== 'done'), c = s => ts.filter(t => t.status === s).length, late = ts.filter(isLate).length,
    rv = S.tasks.filter(t => t.reviewer === p.id && t.status === 'review').length, n = ts.length, lv = n >= 5 || late >= 2 ? ['hi', 'Quá tải'] : n === 0 && !rv ? ['lo', 'Đang rảnh'] : ['ok', 'Vừa sức'];
    return { p, n, late, rv, lv, seg: [['doing', c('doing')], ['rework', c('rework')], ['new', c('new')], ['review', c('review')]] }; };
  const all = teams.flatMap(t => W.members(t.id).map(row)), hi = all.filter(r => r.lv[0] === 'hi').length, lo = all.filter(r => r.lv[0] === 'lo').length, lateN = all.reduce((a, r) => a + r.late, 0), mx = Math.max(5, ...all.map(r => r.n + r.rv));
  const bar = r => `<div class="lb" role="img" aria-label="${r.n} việc đang mở, ${r.rv} việc chờ người này duyệt">${r.seg.map(([s, v]) => v ? `<i class="s-${s}" style="width:${v / mx * 100}%" title="${ST[s]}: ${v}"></i>` : '').join('')}${r.rv ? `<i class="s-rv" style="width:${r.rv / mx * 100}%" title="Chờ người này duyệt: ${r.rv}"></i>` : ''}</div>`;
  return `${taskBar('workload')}<div class="toolbar"><select class="inp" id="lteam" aria-label="Lọc theo nhóm" style="max-width:240px"><option value="">Tất cả nhóm</option>${W.TEAMS.map(t => `<option value="${t.id}" ${ldTeam === t.id ? 'selected' : ''}>${esc(t.short)}</option>`).join('')}</select>
   <button class="btn sm" data-xls="workload" style="order:9;margin-left:auto">${I('file', 14)} Xuất Excel</button>
   <div class="lgd"><span><i class="s-doing"></i>Đang làm</span><span><i class="s-rework"></i>Cần sửa</span><span><i class="s-new"></i>Chờ nhận</span><span><i class="s-review"></i>Đã nộp, chờ duyệt</span><span><i class="s-rv"></i>Người này phải duyệt</span></div></div>
  <div class="grid g3" style="margin-bottom:14px">${statCard('Đang quá tải', hi, '≥ 5 việc mở hoặc ≥ 2 việc trễ', '#ef4444', 'alarm')}${statCard('Đang rảnh', lo, 'có thể nhận việc mới', '#22c55e', 'user')}${statCard('Việc đang trễ hạn', lateN, 'của ' + all.length + ' nhân sự', '#f59e0b', 'clock')}</div>
  ${teams.map(t => { const rs = W.members(t.id).map(row).sort((a, b) => b.n + b.rv - a.n - a.rv), free = rs.filter(r => r.lv[0] === 'lo').length;
    return `<div class="card ld" style="margin-bottom:14px;--c:${t.color}"><div class="ch"><span class="code" style="--c:${t.color}">${esc(t.short)}</span> ${esc(t.name)}<span class="mut small" style="margin-left:auto">${free >= 3 ? `<b class="okc">Sẵn sàng nhận dự án mới</b> · ` : ''}${free} người rảnh</span></div>
    <div class="list">${rs.map(r => `<div class="li lr" tabindex="0" data-person="${r.p.id}">${av(r.p.id, 30)}<div class="tt"><b>${esc(r.p.name)}</b><small>${esc(r.p.title)}${r.late ? ` · <span class="late">${r.late} việc trễ</span>` : ''}</small></div>${bar(r)}<span class="ln"><b>${r.n}</b>${r.rv ? `<small>+${r.rv} duyệt</small>` : ''}</span><span class="lv lv-${r.lv[0]}">${r.lv[1]}</span></div>`).join('')}</div></div>`; }).join('')}`;
}

/* ---------- notifications: events about my tasks and projects ---------- */
const mineEv = f => { if (f.who === me() || !f.ref) return false; if (f.kind === 'comment' && mentionsMe(plainTxt(f.text))) return true; if (f.ref.t) { const t = W.T(f.ref.t); return !!t && (t.assignee === me() || t.reviewer === me()); } const p = W.P(f.ref.p); return !!p && (p.owner === me() || p.lead === me()); };
const readKey = () => '3s-work-read-' + me();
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
   ${sys ? `<label class="bpush"><input type="checkbox" id="bpush" ${pref && perm === 'granted' ? 'checked' : ''} ${perm === 'denied' ? 'disabled' : ''}> Báo trên máy tính khi đang mở tab khác${perm === 'denied' ? ' <span class="mut">(trình duyệt đang chặn)</span>' : ''}</label>` : ''}`; }
function bellNotify() { if (!shared() || !('Notification' in window) || Notification.permission !== 'granted' || localStorage.getItem('3s-work-push') !== '1') { notifTop = S.feed.length ? S.feed[0].id : 0; return; }
  const top = S.feed.length ? S.feed[0].id : 0; if (notifTop === null || top < notifTop) { notifTop = top; return; }
  const fresh = S.feed.filter(f => f.id > notifTop && mineEv(f)).slice(0, 3); notifTop = top;
  if (document.hidden) fresh.forEach(f => { try { const n = new Notification('3S Work · ' + nm(f.who), { body: plainTxt(f.text), tag: '3s-' + f.id, icon: 'icon-192.png' }); n.onclick = () => { window.focus(); const [k, id] = (f.ref.t ? 't:' + f.ref.t : 'p:' + f.ref.p).split(':'); k === 't' ? openTask(id) : go('#/project/' + id); n.close(); }; } catch (e) {} }); }

/* ---------- task drawer ---------- */
let drawerT = null, dtab = 'out';
let lastFocus = null;
const ckAllowed = (t, i) => { const f = t.checklist.findIndex(c => !c.ok), last = f < 0 ? t.checklist.length - 1 : f - 1; return i === f || i === last; };
function ckSet(t, i, ok) { if (!canDo(t) || t.status !== 'doing') return toast('Chỉ người thực hiện, khi việc đang làm, mới đánh dấu được.', 'user'); if (!ckAllowed(t, i) || !!t.checklist[i].ok === ok) { toast('Làm lần lượt từ trên xuống: xong bước trên mới tới bước dưới.', 'list'); return openTask(drawerT, true); }
  t.checklist[i].ok = ok; persist(); openTask(drawerT, true); if (shared()) remote('check', { t: t.id, i, ok }); }
function openTask(id, keep) {
  const t = W.T(id); if (!t) return; if (!keep && !$('#drawer').classList.contains('on')) lastFocus = document.activeElement; drawerT = id; if (!keep) dtab = t.status === 'done' && t.out ? 'out' : 'steps';
  const p = W.P(t.pid), tm = TEAM[t.team], input = t.input && W.T(t.input);
  const a = [];
  if (['new', 'rework'].includes(t.status) && canDo(t)) a.push(`<button class="btn pri" data-a="start">${I('play')} ${t.status === 'rework' ? 'Nhận lại để sửa' : 'Nhận việc'}</button>`);
  if (t.status === 'doing' && canDo(t)) a.push(`<button class="btn pri" data-a="submit">${t.k === 'accept' ? I('flag') + ' Nghiệm thu dự án' : I('send') + ' Nộp thành phẩm'}</button>`);
  if (canReview(t)) a.push(`<input class="inp" id="dnote" placeholder="Góp ý…" style="flex:1;min-width:160px"><button class="btn ok" data-a="approve">${I('check')} Duyệt & chuyển tiếp</button><button class="btn bad" data-a="rework">${I('undo')} Yêu cầu sửa</button>`);
  if (!a.length && t.status !== 'done') a.push(`<span class="mut small">Đang chờ ${esc(nm(t.status === 'review' ? t.reviewer : t.assignee))} xử lý. Đổi vai trò sang người này (hoặc Chủ tịch) để thao tác.</span>`);
  $('#drawer').innerHTML = `<div class="dcv" style="--c:${tm.color}">${cvi(CV(p, 1))}</div><div class="dh"><div class="r1"><span class="code" style="--c:${tm.color}">${t.code}</span>${stc(t.status)}${t.rev ? `<span class="chip" style="color:#dc2626">Bản v${t.rev + 1}</span>` : ''}<span style="margin-left:auto"></span><button class="icon-btn" id="dclose" aria-label="Đóng (Esc)">${I('x', 18)}</button></div>
   <h2>${esc(W.stageName(t))}</h2><div class="small mut"><a data-go="#/project/${p.id}">${p.code} · ${esc(p.topic)}</a> · ${esc(tm.short)} · ${esc(W.TPL[p.tpl].name)}</div>
   <div class="people"><div>${av(t.creator)}<span><small>Người giao</small>${esc(nm(t.creator))}</span></div><div>${av(t.assignee)}<span><small>Thực hiện</small>${esc(nm(t.assignee))}</span></div><div>${t.reviewer ? av(t.reviewer) : ''}<span><small>Người duyệt</small>${esc(t.reviewer ? nm(t.reviewer) : 'Tự nghiệm thu')}</span></div><div>${av(p.owner)}<span><small>Theo dõi</small>${esc(nm(p.owner))}</span></div></div>
   <div style="display:flex;gap:12px;align-items:center;font-size:12.5px"><span>Hạn: <b>${fdate(t.due)}</b> · ${dueTxt(t)}</span><div class="bar" style="flex:1"><i style="width:${Math.round(t.status === 'done' || t.status === 'review' ? 100 : t.progress)}%;background:${STC[t.status]}"></i></div><b>${Math.round(t.status === 'done' || t.status === 'review' ? 100 : t.progress)}%</b></div>
   <div class="acts">${a.join('')}</div></div>
   <div class="db"><div class="dtabs">${[['steps', I('flow', 15) + ' Các bước'], ['out', I('box', 15) + ' Thành phẩm'], ['check', I('list', 15) + ' Checklist'], ['cmt', I('msg', 15) + ' Bình luận (' + t.comments.length + ')'], ['hist', I('history', 15) + ' Lịch sử']].map(([k, l]) => `<button data-dt="${k}" class="${dtab === k ? 'on' : ''}">${l}</button>`).join('')}</div>
   ${dtab === 'steps' ? stepsHtml(t) : ''}
   ${dtab === 'out' ? (t.out ? `<div class="out">${GEN.gen(t)}</div>` : empty('box', 'Chưa nộp thành phẩm', t.status === 'doing' ? 'Đang làm ' + Math.round(t.progress) + '%…' : '')) + (input ? `<details><summary class="small mut" style="cursor:pointer">${I('inbox', 14)} Đầu vào từ bước trước: ${esc(W.stageName(input))} (${esc(nm(input.assignee))})</summary><div class="out" style="margin-top:8px">${GEN.gen(input)}</div></details>` : '') : ''}
   ${dtab === 'check' ? `<div class="cl">${t.checklist.map((c, i) => `<label><input type="checkbox" data-ck="${i}" ${c.ok ? 'checked' : ''} ${canDo(t) && t.status === 'doing' && ckAllowed(t, i) ? '' : 'disabled'}> <span class="mut small">${i + 1}.</span> ${esc(c.t)}</label>`).join('')}<p class="small mut" style="margin:8px 0 0">Đánh dấu lần lượt từ trên xuống. Chỉ bỏ dấu được bước cuối cùng đã xong.</p></div>` : ''}
   ${dtab === 'cmt' ? `<div class="grid" style="gap:10px">${t.comments.map(c => `<div class="cmt">${av(c.who, 28)}<div><small><b>${esc(nm(c.who))}</b> · ${rel(c.at)}</small><p>${richText(c.text)}</p></div></div>`).join('') || '<div class="mut small">Chưa có bình luận</div>'}<div class="acts mtnw"><input class="inp mtni" id="cmtI" placeholder="Bình luận với vai trò ${esc(nm(me()))} · gõ @ để nhắc tên" style="flex:1" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="mtnL" autocomplete="off"><button class="btn" id="cmtB">Gửi</button><div class="mtnl card" id="mtnL" role="listbox" aria-label="Chọn người để nhắc tên" hidden></div></div></div>` : ''}
   ${dtab === 'hist' ? `<div class="feed">${t.hist.map(h => `<div class="fi">${av(h.who, 24)}<div><p><b>${esc(nm(h.who))}</b> → ${stc(h.s)}</p><small>${fdate(h.at)}</small></div></div>`).join('')}</div>` : ''}</div>`;
  $('#drawer').classList.add('on'); $('#scrim').classList.add('on'); GEN.paintThumbs($('#drawer')); if (!keep) setTimeout(() => { const c = $('#dclose'); if (c) c.focus(); }, 60);
  $('#drawer').dataset.sig = sig(t);
}
const sig = t => t.status + t.progress.toFixed(0) + t.rev + t.comments.length;
const closeAll = () => { drawerT = null; $('#drawer').classList.remove('on'); $('#modal').classList.remove('on', 'pal'); $('#scrim').classList.remove('on'); if (lastFocus && document.contains(lastFocus)) lastFocus.focus({ preventScroll: true }); lastFocus = null; };
$('#drawer').addEventListener('click', e => {
  const mt = e.target.closest('.mtn[data-person]'); if (mt) return openPerson(mt.dataset.person);
  const t = W.T(drawerT); if (!t) return; const ckd = e.target.closest('[data-ckdo]'); if (ckd) return ckSet(t, +ckd.dataset.ckdo, true);
  const b = e.target.closest('[data-a],[data-dt],#dclose,#cmtB,[data-go]');
  if (!b) return; if (b.id === 'dclose') return closeAll(); if (b.dataset.go) { closeAll(); return go(b.dataset.go); }
  if (b.dataset.dt) { dtab = b.dataset.dt; return openTask(drawerT, true); }
  if (b.id === 'cmtB') { const v = $('#cmtI').value.trim(); if (v) { W.comment(t, me(), v); persist(); openTask(drawerT, true); if (shared()) remote('comment', { t: t.id, text: v }); } return; }
  const note = ($('#dnote') || {}).value; act(b.dataset.a, t, note && note.trim());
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
$('#scrim').addEventListener('click', closeAll);

/* person panel reuses the drawer */
function openPerson(id) {
  const p = PERSON[id], ts = S.tasks.filter(t => t.assignee === id), d = ts.filter(t => t.status === 'done'), boss = p.boss && PERSON[p.boss];
  if (!$('#drawer').classList.contains('on')) lastFocus = document.activeElement; drawerT = null; $('#drawer').innerHTML = `<div class="dh"><div class="r1">${av(id, 48)}<div><h2>${esc(p.name)}</h2><div class="small mut">${esc(p.title)}${p.team ? ' · ' + esc(TEAM[p.team].name) : ''}${boss ? ' · báo cáo cho ' + esc(boss.name) : ''}</div></div><span style="margin-left:auto"></span><button class="icon-btn" id="dclose2" aria-label="Đóng (Esc)">${I('x', 18)}</button></div>
   <div class="ok-kpis"><div><small>Đang mở</small><b>${ts.length - d.length}</b></div><div><small>Đã xong</small><b>${d.length}</b></div><div><small>Đúng hạn</small><b>${d.length ? Math.round(d.filter(t => t.done <= t.due).length / d.length * 100) : 100}%</b></div><div><small>Duyệt ngay lần đầu</small><b>${d.filter(t => !t.rev).length}</b></div></div>
   <div class="acts"><button class="btn sm" data-as="${id}">${I('user')} Xem hệ thống với vai trò ${esc(p.name)}</button>${canPpl() ? `<a class="btn sm" href="#/people?q=${encodeURIComponent(id)}" data-pgo>Đổi tên, chức vụ</a>` : ''}</div></div><div class="db"><div class="list card">${ts.slice().reverse().slice(0, 30).map(taskRow).join('') || empty('checks', 'Chưa có việc')}</div></div>`;
  $('#drawer').classList.add('on'); $('#scrim').classList.add('on');
}
$('#drawer').addEventListener('click', e => { if (e.target.closest('#dclose2') || e.target.closest('[data-pgo]')) closeAll(); const as = e.target.closest('[data-as]'); if (as) { setMe(as.dataset.as); closeAll(); } const r = e.target.closest('.li[data-t]'); if (r && !drawerT) openTask(r.dataset.t); });

/* ---------- view event binding ---------- */
function bindView() {
  const on = (sel, ev, fn) => { const el = view.querySelector(sel); if (el) el.addEventListener(ev, fn); };
  on('#pplQ', 'input', e => { pq = e.target.value; delete q.q; clearTimeout(bindView.p); bindView.p = setTimeout(() => { const i0 = $('#pplQ'); if (!i0) return; const pos = i0.selectionStart; pedit = ''; render(); const i = $('#pplQ'); i.focus(); i.setSelectionRange(pos, pos); }, 200); });
  on('#pplT', 'change', e => { pedit = ''; go('#/people' + (e.target.value ? '?team=' + e.target.value : '')); });
  on('#pq', 'input', e => { q.q = e.target.value; clearTimeout(bindView.t); bindView.t = setTimeout(() => { const pos = e.target.selectionStart; render(); const i = $('#pq'); i.focus(); i.setSelectionRange(pos, pos); }, 200); });
  on('#pteam', 'change', e => { go('#/projects' + (e.target.value ? '?team=' + e.target.value : '')); });
  on('#kteam', 'change', e => { go('#/kanban?team=' + e.target.value + (q.mine === '1' ? '&mine=1' : '')); });
  on('#kmine', 'change', e => { go('#/kanban?team=' + (q.team || '') + (e.target.checked ? '&mine=1' : '')); });
  on('#kwho', 'change', e => { kwho = e.target.value; render(); });
  on('#klate', 'change', e => { klate = e.target.checked; render(); });
  on('#kq', 'input', e => { kq = e.target.value; clearTimeout(bindView.k); bindView.k = setTimeout(() => { const pos = e.target.selectionStart; render(); const i = $('#kq'); i.focus(); i.setSelectionRange(pos, pos); }, 220); });
  on('[data-kclear]', 'click', () => { kq = ''; kwho = ''; klate = false; render(); });
  on('#oteam', 'change', e => { go('#/outputs?team=' + e.target.value); });
  on('#apall', 'change', e => { go('#/approvals' + (e.target.checked ? '?all=1' : '')); });
  on('#lteam', 'change', e => { ldTeam = e.target.value; render(); });
  on('[data-tlmore]', 'click', () => { tlN += 80; render(); });
  if (route === 'chat') {
    on('#chq', 'input', e => { chatQ = e.target.value; const l = $('#chlist'); l.innerHTML = chatListHtml(); l.dataset.h = l.innerHTML; });
    on('#chdm', 'change', e => { if (e.target.value) go('#/chat/' + encodeURIComponent(dmId(me(), e.target.value))); });
    on('#chf', 'submit', e => { e.preventDefault(); const i = $('#chI'), v = i.value; if (!v.trim()) return; i.value = ''; i.style.height = ''; chatSend(v); i.focus(); });
    on('#chI', 'keydown', e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && e.keyCode !== 229) { e.preventDefault(); $('#chf').requestSubmit(); } });
    on('#chI', 'input', e => { const i = e.target; i.style.height = ''; i.style.height = Math.min(140, i.scrollHeight) + 'px'; });
    const box = $('#msgs'); if (box) { box.scrollTop = box.scrollHeight; box.dataset.h = String(box.innerHTML.length); }
    chatRead(chatCur); chatBadge(); if (arg && matchMedia('(min-width: 761px)').matches) setTimeout(() => { const i = $('#chI'); if (i && document.activeElement === document.body) i.focus(); }, 50);
  }
  on('.calnav', 'click', e => { const b = e.target.closest('[data-cal]'); if (!b) return; const v = +b.dataset.cal; calM = v ? calM + v : 0; if (!v) calD = null; render(); });
  view.querySelectorAll('[data-day]').forEach(b => b.addEventListener('click', () => { calD = +b.dataset.day; render(); }));
  [['#ptabs', v => ptabStatus = v], ['#ptab', v => ptab = v], ['#ftabs', v => ftab = v], ['#mytabs', v => mytab = v], ['#caltabs', v => calF = v]].forEach(([s, set]) => on(s, 'click', e => { const b = e.target.closest('button'); if (b) { set(b.dataset.k); render(); } }));
  /* kanban drag & drop: moving a card performs the workflow action */
  view.querySelectorAll('.tc').forEach(c => { c.addEventListener('dragstart', e => { dragging = true; e.dataTransfer.setData('text/plain', c.dataset.t); }); c.addEventListener('dragend', () => { dragging = false; }); });
  view.querySelectorAll('.col').forEach(col => {
    col.addEventListener('dragover', e => { e.preventDefault(); col.classList.add('drop'); }); col.addEventListener('dragleave', () => col.classList.remove('drop'));
    col.addEventListener('drop', e => { e.preventDefault(); col.classList.remove('drop'); dragging = false; const t = W.T(e.dataTransfer.getData('text/plain')), to = col.dataset.s; if (!t || t.status === to) return;
      const map = { 'new>doing': 'start', 'rework>doing': 'start', 'doing>review': 'submit', 'doing>done': 'submit', 'review>done': 'approve', 'review>rework': 'rework', 'new>review': 'submit' }, k = map[t.status + '>' + to];
      if (!k) { toast(`Không thể chuyển từ “${ST[t.status]}” sang “${ST[to]}” theo quy trình.`); return; } act(k, t); });
  });
}
view.addEventListener('click', e => {
  const qa = e.target.closest('[data-qa]'); if (qa) { e.stopPropagation(); return act(qa.dataset.qa, W.T(qa.dataset.id)); }
  const g = e.target.closest('[data-go]'); if (g) { e.stopPropagation(); return go(g.dataset.go); }
  const xb = e.target.closest('[data-xls]'); if (xb) { e.stopPropagation(); return exportXls(xb.dataset.xls); }
  if (e.target.closest('[data-bell]')) { e.stopPropagation(); return bellOpen(true); }
  if (e.target.closest('[data-mcp]')) return mcpModal();
  const bq = e.target.closest('[data-bq]'); if (bq) return botAsk(bq.dataset.bq);
  const ck = e.target.closest('[data-click]'); if (ck && !ck.disabled) { const el = document.getElementById(ck.dataset.click); if (el && !el.disabled) el.click(); return; }
  const ap = e.target.closest('[data-ap],[data-rw]'); if (ap) { const id = ap.dataset.ap || ap.dataset.rw, t = W.T(id), n = view.querySelector(`[data-note="${id}"]`); act(ap.dataset.ap ? 'approve' : 'rework', t, n && n.value.trim()); return; }
  const r = e.target.closest('[data-ref]'); if (r) { const [k, id] = r.dataset.ref.split(':'); return k === 't' ? openTask(id) : go('#/project/' + id); }
  const pe = e.target.closest('[data-person]'); if (pe && !e.target.closest('summary .btn')) { if (e.target.closest('summary')) { if (e.target.closest('.pn')) { e.preventDefault(); openPerson(pe.dataset.person); } return; } return openPerson(pe.dataset.person); }
  const t = e.target.closest('[data-t]'); if (t && !e.target.closest('input')) return openTask(t.dataset.t);
  const p = e.target.closest('[data-p]'); if (p) return go('#/project/' + p.dataset.p);
});

/* ---------- top bar ---------- */
if ($('#bellB') && $('#bellP')) { /* guards a stale cached page that has no bell yet */
$('#bellB').addEventListener('click', e => { e.stopPropagation(); bellOpen(); });
$('#bellP').addEventListener('click', async e => { e.stopPropagation();
  if (e.target.closest('[data-bread]')) { setRead(S.feed.length ? S.feed[0].id : 0); bellBadge(); bellRender(); return; }
  const b = e.target.closest('[data-bref]'); if (b) { bellOpen(false); const [k, x] = b.dataset.bref.split(':'); if (k === 't') openTask(x); else go('#/project/' + x); return; } });
$('#bellP').addEventListener('change', async e => { if (e.target.id !== 'bpush') return; if (e.target.checked) { let p = Notification.permission; if (p === 'default') p = await Notification.requestPermission(); localStorage.setItem('3s-work-push', p === 'granted' ? '1' : '0'); if (p !== 'granted') toast('Trình duyệt chưa cho phép thông báo', 'bell'); } else localStorage.setItem('3s-work-push', '0'); bellRender(); });
document.addEventListener('click', e => { if (!$('#bellP').hidden && !e.target.closest('#bellP,#bellB')) bellOpen(false); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('#bellP').hidden) { bellOpen(false); $('#bellB').focus(); } }); }
function setMe(id) { S.me = id; if (Sync) Sync.me = id; persist(); fillMe(); render(); toast(`Bạn đang xem với vai trò <b>${esc(nm(id))}</b> · ${esc(PERSON[id].title)}`, 'user'); }
function fillMe() {
  const sel = $('#meSel'), opt = p => `<option value="${p.id}" ${p.id === S.me ? 'selected' : ''}>${esc(p.name)} · ${esc(p.title)}</option>`;
  sel.innerHTML = `<optgroup label="Ban lãnh đạo">${opt(PERSON.ct)}${opt(PERSON.gd)}</optgroup>` + W.TEAMS.map(t => `<optgroup label="${esc(t.short)}">${W.members(t.id).map(opt).join('')}</optgroup>`).join('');
  $('#meAv').innerHTML = av(S.me, 30); const boss = ['ct', 'gd'].includes(S.me); $('#newB').disabled = !boss; $('#newB').title = boss ? 'Giao dự án mới' : 'Chỉ Chủ tịch hoặc Giám đốc được giao dự án';
}
$('#meSel').addEventListener('change', e => setMe(e.target.value));
const bossOnly = () => { if (shared() && !['ct', 'gd'].includes(me())) { toast('Chỉ Chủ tịch hoặc Giám đốc được đổi cách vận hành của công ty', 'user'); return true; } return false; };
$('#autoB').addEventListener('click', () => { if (bossOnly()) return; S.auto.on = !S.auto.on; if (shared()) remote('settings', { on: S.auto.on }); persist(); badges(); toast(S.auto.on ? 'Công ty tự vận hành' : 'Đã tạm dừng – mọi việc chờ thao tác thủ công', S.auto.on ? 'play' : 'pause'); });
$('#mineB').addEventListener('click', () => { if (bossOnly()) return; S.auto.mine = !S.auto.mine; if (shared()) remote('settings', { mine: S.auto.mine }); persist(); badges(); toast(S.auto.mine ? 'AI sẽ tự xử lý cả phần việc của bạn' : 'Dự án bạn giao sẽ chờ bạn tự duyệt và nghiệm thu', 'spark'); });
$('#spd').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { if (bossOnly()) return; S.auto.speed = +b.dataset.s; if (shared()) remote('settings', { speed: S.auto.speed }); persist(); badges(); } });
$('#themeB').addEventListener('click', () => { const d = document.documentElement.dataset.theme === 'dark' ? '' : 'dark'; document.documentElement.dataset.theme = d; localStorage.setItem('3s-work-theme', d); });
document.documentElement.dataset.theme = localStorage.getItem('3s-work-theme') || '';
$('#menuB').addEventListener('click', () => $('#side').classList.toggle('on'));
document.querySelectorAll('.nav[data-r]').forEach(b => b.addEventListener('click', () => go('#/' + b.dataset.r)));

/* new project modal */
$('#newB').addEventListener('click', () => {
  lastFocus = document.activeElement; $('#modal').classList.remove('pal');
  const teams = W.TEAMS.filter(t => isBoss() || t.owner === me());
  $('#modal').innerHTML = `<div class="mh"><h2>${I('pin', 18)} Giao dự án mới</h2><button class="icon-btn" style="margin-left:auto" data-x aria-label="Đóng (Esc)">${I('x', 18)}</button></div><div class="mb">
   <div class="fld"><label for="nTeam">Nhóm nhận dự án</label><select class="inp" id="nTeam">${teams.map(t => `<option value="${t.id}">${esc(t.name)} · trưởng nhóm ${esc(nm(t.lead))}</option>`).join('')}</select></div>
   <div class="fld"><label for="nTopic">Tên / chủ đề dự án</label><input class="inp" id="nTopic" list="nTopics" aria-describedby="nTopicErr" placeholder="Ví dụ: ${esc(W.TOPICS.th[0])}"><datalist id="nTopics"></datalist><span class="err" id="nTopicErr" role="alert"></span></div>
   <div class="row2"><div class="fld"><label for="nDays">Thời hạn (ngày)</label><input class="inp" id="nDays" type="number" min="2" max="60" value="10"></div><div class="fld"><label for="nPri">Mức ưu tiên</label><select class="inp" id="nPri"><option value="normal">Bình thường</option><option value="high">Ưu tiên cao</option></select></div></div>
   <div class="fld"><label for="nGoal">Mục tiêu / KPI</label><input class="inp" id="nGoal"></div>
   <div class="fld"><label>Quy trình sẽ chạy</label><div class="flow" id="nFlow"></div></div>
   <div class="acts" style="justify-content:flex-end"><button class="btn" data-x>Hủy</button><button class="btn pri" id="nGo">Giao dự án</button></div></div>`;
  const upd = () => { const t = TEAM[$('#nTeam').value], tp = W.TPL[t.tpl]; $('#nTopics').innerHTML = W.TOPICS[t.id].map(x => `<option value="${esc(x)}">`).join(''); $('#nGoal').value = tp.kpi;
    $('#nFlow').innerHTML = ['Kế hoạch (' + nm(t.lead) + ')', ...tp.stages.map(s => s.name), 'Nghiệm thu (' + nm(isBoss() ? 'ct' : me()) + ')'].map(s => `<span>${esc(s)}</span>`).join(`<i>${I('arrow', 12)}</i>`); };
  $('#nTeam').addEventListener('change', upd); upd();
  $('#nGo').addEventListener('click', () => { const topic = $('#nTopic').value.trim(); if (!topic) { const i = $('#nTopic'); i.setAttribute('aria-invalid', 'true'); $('#nTopicErr').textContent = 'Hãy nhập tên dự án trước khi giao'; i.focus(); i.addEventListener('input', () => { i.removeAttribute('aria-invalid'); $('#nTopicErr').textContent = ''; }, { once: true }); return; }
    const o = { team: $('#nTeam').value, topic, days: +$('#nDays').value || 10, priority: $('#nPri').value, goal: $('#nGoal').value };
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
$('#modal').addEventListener('click', e => { if (e.target.closest('[data-x]')) closeAll(); const c = e.target.closest('[data-copy]'); if (c) { (navigator.clipboard ? navigator.clipboard.writeText(c.dataset.copy) : Promise.reject()).then(() => toast('Đã chép', 'check'), () => toast('Không chép được, hãy bôi đen để chép', 'alarm')); } });

/* command palette */
function palette() {
  lastFocus = document.activeElement;
  $('#modal').innerHTML = `<div class="pin">${I('search', 18)}<input id="palI" role="combobox" aria-expanded="true" aria-controls="palR" aria-label="Tìm kiếm" autocomplete="off" placeholder="Tìm dự án, công việc, nhân sự, trang…"><kbd>Esc</kbd></div><div class="res" id="palR" role="listbox"></div>
   <div class="ft"><span><kbd>↑</kbd> <kbd>↓</kbd> chọn</span><span><kbd>Enter</kbd> mở</span><span><kbd>G</kbd> rồi <kbd>P</kbd> tới Dự án</span><span><kbd>?</kbd> phím tắt</span></div>`;
  $('#modal').classList.add('on', 'pal'); $('#scrim').classList.add('on');
  let items = [], sel = 0;
  const run = () => { const v = $('#palI').value.toLowerCase().trim();
    const groups = [['Dự án', S.projects.filter(p => (p.code + ' ' + p.topic).toLowerCase().includes(v)).slice(-6).reverse().map(p => ({ i: 'folder', l: p.code + ' · ' + p.topic, s: TEAM[p.team].short + ' · ' + W.PSTATUS[p.status], f: () => go('#/project/' + p.id) }))],
      ['Công việc', S.tasks.filter(t => v && (t.code + ' ' + t.title).toLowerCase().includes(v)).slice(-6).map(t => ({ i: 'checks', l: t.code + ' · ' + W.stageName(t), s: W.P(t.pid).topic, f: () => openTask(t.id) }))],
      ['Nhân sự', W.PEOPLE.filter(p => v && (p.name + ' ' + p.title).toLowerCase().includes(v)).slice(0, 6).map(p => ({ i: 'user', l: p.name, s: p.title, f: () => openPerson(p.id) }))],
      ['Trang', Object.entries(ROUTES).filter(([k, [l]]) => k !== 'project' && l.toLowerCase().includes(v)).map(([k, [l]]) => ({ i: 'arrow', l: l, s: '', f: () => go('#/' + k) }))]];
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
   ${r('Tìm nhanh mọi thứ', ['Ctrl', 'K'])}${r('Tìm nhanh', ['/'])}${r('Giao dự án mới', ['N'])}${r('Tổng quan', ['G', 'O'])}${r('Bảng tin', ['G', 'F'])}${r('Dự án', ['G', 'P'])}${r('Kanban', ['G', 'K'])}${r('Danh sách công việc', ['G', 'V'])}${r('Chat nội bộ', ['G', 'C'])}${r('Việc của tôi', ['G', 'M'])}${r('Lịch hạn chót', ['G', 'L'])}${r('Khối lượng công việc', ['G', 'U'])}${r('Chờ tôi duyệt', ['G', 'A'])}${r('Thành phẩm', ['G', 'T'])}${r('Báo cáo', ['G', 'R'])}${r('Mở thẻ đang chọn', ['Enter'])}${r('Đóng cửa sổ', ['Esc'])}${r('Xem phím tắt', ['?'])}</div>
   <p class="small mut" style="margin:0">Trên Kanban có thể kéo thẻ sang cột khác, hoặc bấm nút thao tác nhanh trên thẻ (Nhận / Nộp / Duyệt) nếu dùng bàn phím hay màn hình cảm ứng.</p></div>`;
  $('#modal').classList.add('on'); $('#scrim').classList.add('on'); setTimeout(() => $('#modal [data-x]').focus(), 30);
}
$('#searchB').addEventListener('click', palette); $('#searchB').addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); palette(); } });
$('#keysB').addEventListener('click', keysHelp);
function trap(e) { const box = $('#modal').classList.contains('on') ? $('#modal') : $('#drawer').classList.contains('on') ? $('#drawer') : null; if (!box) return;
  const f = [...box.querySelectorAll('button,[href],input,select,textarea,summary,[tabindex]:not([tabindex="-1"])')].filter(x => !x.disabled && x.offsetParent !== null); if (!f.length) return;
  const a = f[0], z = f[f.length - 1], ae = document.activeElement;
  if (!box.contains(ae)) { e.preventDefault(); a.focus(); } else if (e.shiftKey && ae === a) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && ae === z) { e.preventDefault(); a.focus(); } }
const GO = { o: 'overview', f: 'feed', p: 'projects', k: 'kanban', m: 'my', a: 'approvals', t: 'outputs', r: 'reports', w: 'workflow', s: 'org', l: 'calendar', n: 'people', u: 'workload', v: 'tasks', c: 'chat' };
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
const LIVE = { overview: 1, feed: 1, projects: 1, project: 1, kanban: 1, my: 1, org: 1, calendar: 1, workload: 1, tasks: 1 };
let lastPull = 0;
setInterval(() => {
  const now = performance.now(), dt = Math.min(5000, now - last); last = now;
  if (!shared()) W.tick(dt);
  else {
    if (Sync.lead) Sync.tick(dt); /* this tab runs the company clock */
    if (now - lastPull > (document.hidden ? 30000 : Sync.lead ? 4000 : 8000) && !Sync.busy) { lastPull = now; Sync.pull().then(r => { S = W.S; if (r === 'changed') lastRender = 0; if (r === 'bad_key') keyModal(); }); }
  }
  badges(); chatEnsure(); chatPull(); if (route === 'chat') chatPaint(); else if (now % 2000 < 500) chatBadge();
  if (now - lastSave > 3000) { lastSave = now; persist(); }
  const busy = dragging || (document.activeElement && view.contains(document.activeElement) && /INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName));
  if (LIVE[route] && !busy && now - lastRender > (S.auto.on ? 2500 : 8000)) { lastRender = now; render(); }
  if (drawerT) { const t = W.T(drawerT); const ae = document.activeElement; if (t && $('#drawer').dataset.sig !== sig(t) && !(ae && $('#drawer').contains(ae) && ae.tagName === 'INPUT')) openTask(drawerT, true); }
}, 500);
window.addEventListener('beforeunload', persist);
window.addEventListener('storage', e => { if (e.key === W.KEY && e.newValue) { /* another tab changed data */ } });

/* ---------- shared company data ---------- */
function syncBadge() { const el = $('#syncS'); if (!el || !Sync) return;
  const m = Sync.mode, ago = Sync.lastOk ? Math.round((Date.now() - Sync.lastOk) / 1000) : 0;
  el.className = 'sync ' + (m === 'shared' ? (ago > 30 ? 'warn' : 'ok') : 'loc');
  el.querySelector('b').textContent = m === 'shared' ? 'Dữ liệu chung công ty' : m === 'need-key' ? 'Chưa nhập mã công ty' : 'Dữ liệu riêng máy này';
  el.querySelector('small').textContent = m === 'shared' ? (ago > 30 ? 'Mất kết nối ' + ago + ' giây' : 'Đã đồng bộ · ' + (ago < 3 ? 'vừa xong' : ago + ' giây trước') + (Sync.lead ? ' · máy này giữ đồng hồ' : '')) : m === 'need-key' ? 'Bấm để kết nối' : Sync.reason === 'no_work_key' ? 'Quản trị chưa bật lưu chung' : 'Không có máy chủ'; }
function keyModal() {
  lastFocus = document.activeElement; $('#modal').classList.remove('pal');
  $('#modal').innerHTML = `<div class="mh"><h2>${I('users', 18)} Kết nối dữ liệu chung công ty</h2><button class="icon-btn" style="margin-left:auto" data-x aria-label="Đóng (Esc)">${I('x', 18)}</button></div><div class="mb">
   <p class="small mut" style="margin:0">Nhập mã công ty để mọi người cùng xem và làm trên một bộ dự án. Mã do quản trị đặt trên máy chủ Cloudflare (biến <b>WORK_KEY</b>) và chỉ lưu trên trình duyệt này.</p>
   <div class="fld"><label for="kIn">Mã công ty</label><input class="inp" id="kIn" type="password" autocomplete="current-password" aria-describedby="kErr"><span class="err" id="kErr" role="alert"></span></div>
   <div class="acts" style="justify-content:flex-end"><button class="btn" data-x>Dùng dữ liệu riêng máy này</button><button class="btn pri" id="kGo">${I('check')} Kết nối</button></div></div>`;
  $('#modal').classList.add('on'); $('#scrim').classList.add('on'); setTimeout(() => $('#kIn').focus(), 50);
  const go1 = async () => { const v = $('#kIn').value.trim(); if (v.length < 6) { $('#kErr').textContent = 'Mã có ít nhất 6 ký tự'; return; }
    const b = $('#kGo'); b.disabled = true; b.textContent = 'Đang kết nối…'; Sync.key = v;
    const r = await Sync.pull(true);
    if (r === 'changed' || r === 'same') { S = W.S; closeAll(); fillMe(); render(); toast('Đã kết nối dữ liệu chung — mọi người cùng thấy một bộ dự án', 'check'); }
    else { Sync.key = ''; Sync.mode = 'need-key'; b.disabled = false; b.innerHTML = I('check') + ' Kết nối'; $('#kErr').textContent = r === 'bad_key' ? 'Mã không đúng' : 'Không kết nối được máy chủ, thử lại sau'; } };
  $('#kGo').addEventListener('click', go1); $('#kIn').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); if (!e.isComposing && e.keyCode !== 229) go1(); } });
}
$('#syncS').addEventListener('click', () => {
  if (!Sync) return;
  if (Sync.mode === 'need-key') return keyModal();
  if (Sync.mode === 'shared') { if (confirm('Ngắt kết nối dữ liệu chung trên trình duyệt này? Bạn sẽ cần nhập lại mã công ty.')) { Sync.key = ''; Sync.mode = 'need-key'; S = W.load(); fillMe(); render(); toast('Đã ngắt kết nối, đang dùng dữ liệu riêng máy này', 'user'); } return; }
  toast(Sync.reason === 'no_work_key' ? 'Quản trị cần đặt biến WORK_KEY (mã công ty) trên máy chủ Cloudflare để bật dữ liệu chung' : 'Trang đang chạy không có máy chủ, dữ liệu chỉ lưu trên máy này', 'users');
});

parse(); fillMe(); render(true);
if (q.task) openTask(q.task);
if (Sync) Sync.canLead = true;
if (Sync) Sync.init().then(m => { if (m === 'shared') { S = W.S; fillMe(); render(); toast('Đang dùng dữ liệu chung của công ty', 'users'); } else if (m === 'need-key') keyModal(); syncBadge(); });
})();
