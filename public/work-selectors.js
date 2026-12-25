/* 3S Work selectors: one place that decides which tasks belong on a screen and how a figure is computed.
   Pure functions: they take the state and the time, change nothing and never touch the page. Used by every list, board,
   counter, report and Excel sheet, so the same question always gets the same answer. Runs in the browser, Node and the Worker. */
(function (G) {
'use strict';
const HOUR = 36e5, DAY = 24 * HOUR, TZ = 7 * HOUR; /* the company works on Vietnam time */
const OPEN = ['new', 'doing', 'rework'];
const fold = x => String(x == null ? '' : x).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd');
const dayOf = ts => Math.floor((ts + TZ) / DAY);           /* day number, company time */
const isOpen = t => t.status !== 'done';
const isLate = (t, now) => isOpen(t) && t.due < now;        /* exactly at the deadline is not late yet */
const isDueToday = (t, now) => isOpen(t) && t.due >= now && dayOf(t.due) === dayOf(now);
/* tasks of a paused or archived project are nobody's job right now */
const asleep = S => { const o = new Set(); for (const p of S.projects) if (p.archived || p.status === 'pause') o.add(p.id); return o; };
const sinceOf = t => (t.status === 'review' ? t.submitted : 0) || t.touched || t.created || 0; /* how long it has been waiting on someone */

/* ---------------- Hôm nay ---------------- */
const G_LATE = 0, G_REWORK = 1, G_TODAY = 2, G_REST = 3;
const groupOf = (t, now) => isLate(t, now) ? G_LATE : t.status === 'rework' ? G_REWORK : isDueToday(t, now) ? G_TODAY : G_REST;
/* what `personId` has to act on at `now`, most pressing first, plus what they are waiting for others to do */
function selectToday(S, personId, now) {
  const off = asleep(S), need = [], waiting = []; let mine = 0, review = 0, late = 0;
  for (const t of S.tasks) {
    if (!isOpen(t) || off.has(t.pid)) continue;
    const doIt = t.assignee === personId && OPEN.includes(t.status), judge = t.reviewer === personId && t.status === 'review';
    if (doIt) mine++; if (judge) review++;
    if (doIt || judge) { const g = groupOf(t, now); if (isLate(t, now)) late++; need.push({ t, g, act: judge && !doIt ? 'review' : 'do' }); }
    else if ((t.status === 'review' && (t.assignee === personId || t.by === personId)) || t.creator === personId) waiting.push(t);
  }
  need.sort((a, b) => a.g - b.g || a.t.due - b.t.due || sinceOf(a.t) - sinceOf(b.t) || (a.t.code < b.t.code ? -1 : 1));
  waiting.sort((a, b) => a.due - b.due || (a.code < b.code ? -1 : 1));
  return { need, waiting, n: { need: need.length, mine, review, late, waiting: waiting.length } };
}

/* who has something to do right now, for the 3D office: person id -> the one task they are at. What is being done comes first, then what came
   back, then what others wait for them to approve, then what they have not taken on yet. Not counted: a step that cannot be done before a later
   hour, a paused or archived project, and one's own work that waits for somebody else */
const AT = { doing: 0, rework: 1, review: 2, new: 3 };
function onDuty(S, now) {
  const off = asleep(S), m = new Map();
  for (const t of S.tasks) {
    const r = AT[t.status]; if (r === undefined || off.has(t.pid) || (t.openAt && t.openAt > now)) continue;
    const who = t.status === 'review' ? t.reviewer : t.assignee, o = who && m.get(who); if (!who) continue;
    if (!o || r < AT[o.status] || (r === AT[o.status] && (t.due < o.due || (t.due === o.due && t.id < o.id)))) m.set(who, t);
  }
  return m;
}

/* ---------------- one filter for list, board, calendar, workload, counters and Excel ---------------- */
const ROLES = { mine: 'Liên quan đến tôi', do: 'Tôi thực hiện', give: 'Tôi giao', rv: 'Tôi duyệt', watch: 'Tôi theo dõi', all: 'Mọi vai trò' };
const FLAGS = { any: 'Mọi trạng thái', open: 'Đang mở', new: 'Chờ nhận', doing: 'Đang làm', review: 'Chờ duyệt', rework: 'Cần sửa', late: 'Quá hạn', done: 'Hoàn thành' };
const DUES = { late: 'Đã quá hạn', today: 'Đến hạn hôm nay', week: 'Trong 7 ngày tới', later: 'Sau 7 ngày' };
const SORTS = { due: 'Hạn gần nhất', new: 'Mới giao nhất', code: 'Mã việc' };
const KEYS = ['role', 'f', 'team', 'who', 'by', 'rv', 'due', 'per', 'q', 's'];
const PERIODS = { all: ['Toàn bộ dữ liệu', null], 7: ['7 ngày qua', 7], 30: ['30 ngày qua', 30], 90: ['90 ngày qua', 90] };
const periodFrom = (k, now) => { const p = PERIODS[k] || PERIODS.all; return p[1] == null ? null : now - p[1] * DAY; };
/* reads the address bar values, including the old Kanban `mine=1`; `def` holds what a screen shows when a value is missing */
function readFilter(q, def) {
  q = q || {}; def = def || {};
  const has = (o, v) => Object.prototype.hasOwnProperty.call(o, v), one = (o, v, d) => has(o, v) ? v : d;
  return { role: one(ROLES, q.role, q.mine === '1' ? 'mine' : def.role || 'all'), f: one(FLAGS, q.f, def.f || 'any'), team: q.team || '', who: q.who || '', by: q.by || '', rv: q.rv || '', due: one(DUES, q.due, ''), per: one(PERIODS, q.per, ''), q: q.q || '', s: one(SORTS, q.s, 'due') };
}
/* the address bar text for a filter; values equal to the screen's own default are left out unless `full` */
function writeFilter(flt, def, full) {
  const o = new URLSearchParams(); def = def || {};
  for (const k of KEYS) { const v = flt[k], d = k === 'role' ? def.role || 'all' : k === 'f' ? def.f || 'any' : k === 's' ? 'due' : ''; if (v && (v !== d || (full && (k === 'role' || k === 'f')))) o.set(k, v); }
  const s = o.toString(); return s ? '?' + s : '';
}
const roleTest = (role, me, projOf) => ({
  mine: t => t.assignee === me || t.reviewer === me || t.creator === me, do: t => t.assignee === me, give: t => t.creator === me,
  rv: t => t.reviewer === me, watch: t => (projOf(t.pid) || {}).owner === me, all: () => true })[role] || (() => true);
const flagTest = (f, now) => f === 'any' ? () => true : f === 'open' ? isOpen : f === 'late' ? t => isLate(t, now) : t => t.status === f;
const dueTest = (d, now) => !d ? () => true : d === 'late' ? t => isLate(t, now) : d === 'today' ? t => isOpen(t) && dayOf(t.due) === dayOf(now)
  : d === 'week' ? t => isOpen(t) && t.due >= now && t.due < now + 7 * DAY : t => isOpen(t) && t.due >= now + 7 * DAY;
/* searchable text of a task, folded once and remembered until its people, title or the staff names change */
const memo = new WeakMap();
function textOf(t, ctx) {
  const p = ctx.projOf(t.pid) || {}, sig = t.assignee + '|' + t.reviewer + '|' + t.creator + '|' + p.topic + '|' + (ctx.namesVer || 0), m = memo.get(t);
  if (m && m.sig === sig) return m.txt;
  const txt = fold([t.code, ctx.stageName(t), p.code, p.topic, ctx.nm(t.assignee), ctx.nm(t.reviewer), ctx.nm(t.creator), ctx.teamName(t.team)].join(' '));
  memo.set(t, { sig, txt }); return txt;
}
/* ctx: { me, now, projOf, stageName, nm, teamName, namesVer }. `skip` leaves one condition out, for counters beside a tab */
function match(S, flt, ctx, skip) {
  const words = skip === 'q' ? [] : fold(flt.q).split(/\s+/).filter(Boolean);
  const role = skip === 'role' ? () => true : roleTest(flt.role, ctx.me, ctx.projOf), flag = skip === 'f' ? () => true : flagTest(flt.f, ctx.now), due = skip === 'due' ? () => true : dueTest(flt.due, ctx.now);
  const hide = new Set(S.projects.filter(p => p.archived).map(p => p.id)), from = flt.per ? periodFrom(flt.per, ctx.now) : null;
  return S.tasks.filter(t => !hide.has(t.pid) && (!flt.team || t.team === flt.team) && (!flt.who || t.assignee === flt.who) && (!flt.by || t.creator === flt.by) && (!flt.rv || t.reviewer === flt.rv)
    && role(t) && flag(t) && due(t) && (!flt.per || (!t.old && t.status === 'done' && (from == null || t.done > from))) && (!words.length || words.every(w => textOf(t, ctx).includes(w))));
}
const byCode = (a, b) => a.code.length - b.code.length || (a.code < b.code ? -1 : a.code > b.code ? 1 : 0);
const ORDER = { due: (a, b) => (a.status === 'done') - (b.status === 'done') || (a.status === 'done' ? b.done - a.done : a.due - b.due) || byCode(a, b), new: (a, b) => b.created - a.created || byCode(a, b), code: byCode };
const queryTasks = (S, flt, ctx) => match(S, flt, ctx).sort(ORDER[flt.s] || ORDER.due);
/* how many tasks each tab would show, with every other condition kept */
function countBy(S, flt, ctx, key) {
  const l = match(S, flt, ctx, key), o = {}, names = key === 'role' ? ROLES : FLAGS;
  for (const k of Object.keys(names)) o[k] = 0;
  if (key === 'role') { for (const k in o) { const f = roleTest(k, ctx.me, ctx.projOf); o[k] = l.reduce((a, t) => a + (f(t) ? 1 : 0), 0); } }
  else for (const k in o) { const f = flagTest(k, ctx.now); o[k] = l.reduce((a, t) => a + (f(t) ? 1 : 0), 0); }
  return o;
}
const isFiltered = (flt, def) => KEYS.some(k => k !== 's' && flt[k] && flt[k] !== (k === 'role' ? (def || {}).role || 'all' : k === 'f' ? (def || {}).f || 'any' : ''));

/* ---------------- figures ----------------
   A rate always carries its sample: { n, of, pct }. With nothing to measure pct is null and the screen says "Chưa có dữ liệu". */
const rate = (n, of) => ({ n, of, pct: of ? Math.round(n / of * 100) : null });
const mean = l => l.length ? l.reduce((a, x) => a + x, 0) / l.length : null;
const doneIn = (tasks, from, to) => tasks.filter(t => t.status === 'done' && t.done != null && t.done > (from == null ? -Infinity : from) && t.done <= (to == null ? Infinity : to));
const onTime = done => rate(done.reduce((a, t) => a + (t.done <= t.due ? 1 : 0), 0), done.length);
const firstPass = done => { const l = done.filter(t => t.reviewer); return rate(l.reduce((a, t) => a + (t.rev ? 0 : 1), 0), l.length); };
/* hours a task was being worked on and hours it waited for a decision, read from its history (or the sums the server keeps) */
function times(t) {
  if (t.workMs != null || t.waitMs != null) return { work: t.workMs || 0, wait: t.waitMs || 0 };
  let work = 0, wait = 0; const h = t.hist || [];
  for (let i = 0; i < h.length - 1; i++) { const d = Math.max(0, h[i + 1].at - h[i].at); if (h[i].s === 'doing') work += d; else if (h[i].s === 'review') wait += d; }
  return { work, wait };
}
/* one row of the performance report. Same function for teams, people and the whole company, on screen and in Excel */
function measure(tasks, projects, from, now) {
  const done = doneIn(tasks, from, now), open = tasks.filter(isOpen), tm = done.map(times), rv = done.filter(t => t.reviewer);
  const given = tasks.filter(t => from == null || t.created > from || isOpen(t) || (t.done || 0) > from);
  return { done: done.length, open: open.length, given: given.length, completion: rate(done.length, given.length), onTime: onTime(done), late: open.filter(t => isLate(t, now)).length, overdue: rate(open.filter(t => isLate(t, now)).length, open.length),
    firstPass: firstPass(done), reworks: done.reduce((a, t) => a + (t.rev || 0), 0), avgRework: mean(done.map(t => t.rev || 0)),
    cycleH: mean(done.map(t => (t.done - t.created) / HOUR)), workH: mean(tm.map(x => x.work / HOUR)), waitH: mean(tm.filter((x, i) => done[i].reviewer).map(x => x.wait / HOUR)),
    reviewed: rv.length, projDone: (projects || []).filter(p => p.status === 'done' && (from == null || p.done > from)).length };
}

/* hours still to do: the agreed estimate less the part already ticked off. null = nobody estimated it, 0 = handed in */
const hoursLeft = t => t.est == null ? null : !OPEN.includes(t.status) ? 0 : Math.max(0, t.est * (1 - Math.min(100, t.progress || 0) / 100));
/* how loaded one person is. Judged in hours for the coming 7 days when their weekly hours and every estimate of those days are known, by the number of tasks otherwise */
function loadOf(tasks, cap, reviews, now) {
  let left = 0, week = 0, blank = 0, late = 0, n = 0;
  for (const t of tasks) { if (!isOpen(t)) continue; n++; if (isLate(t, now)) late++; const h = hoursLeft(t), soon = t.due < now + 7 * DAY; if (h == null) { if (soon && t.status !== 'review') blank++; } else { left += h; if (soon) week += h; } }
  const byHours = !!cap && !blank, hi = byHours ? week > cap : n >= 5 || late >= 2;
  return { n, late, left, week, blank, cap: cap || null, byHours, lv: hi ? 'hi' : n === 0 && !reviews ? 'lo' : 'ok' };
}

/* a measured result, metric by metric: { target, actual, dir, dueAt, measuredAt } → one of five states, never a guess.
   none: nothing recorded though it is time · wait: too early to measure · zero/miss/hit: a real number, compared with its own target */
function metricState(k, now) {
  if (k.actual == null || k.actual === '') return k.dueAt && now < k.dueAt ? 'wait' : 'none';
  if (k.target == null || k.target === '') return 'info';
  return (k.dir === 'max' ? +k.actual <= +k.target : +k.actual >= +k.target) ? 'hit' : 'miss';
}
const METRIC = { none: 'Chưa có dữ liệu', wait: 'Chờ đo', info: 'Đã đo', hit: 'Đạt', miss: 'Chưa đạt' };

/* ---------------- publishing calendar ----------------
   x = W3S.postOf(project): { channel, at, live, ready, late, ends }. The state is always worked out, never typed in by anybody */
const POST = { live: 'Đã đăng', ready: 'Sẵn sàng', make: 'Đang làm', risk: 'Nguy cơ trễ', miss: 'Quá giờ đăng', none: 'Chưa xếp lịch' };
const postState = (x, now) => x.live ? 'live' : x.at == null ? 'none' : x.at <= now ? 'miss' : x.ready ? 'ready' : x.late || x.ends > x.at ? 'risk' : 'make';
const monday = ts => { const d = dayOf(ts); return d - (d + 3) % 7; };                    /* day number of the Monday of that week */
const hourOf = ts => (ts + TZ) % DAY, onDay = (day, hour) => day * DAY - TZ + hour;       /* hour = milliseconds after midnight, company time */
/* two videos of one channel closer than this take viewers from each other */
const APART = 3 * HOUR, clash = (list, channel, at, skip) => channel && channel !== 'other' && at ? list.filter(x => x.id !== skip && x.channel === channel && x.at && Math.abs(x.at - at) < APART).sort((a, b) => Math.abs(a.at - at) - Math.abs(b.at - at))[0] || null : null;
/* the hour this channel usually goes out: the one used most, the later one when equal; 19:00 while nothing is known */
function usualHour(list, channel) { const n = new Map(); for (const x of list) if (x.channel === channel && x.at) { const h = hourOf(x.at); n.set(h, (n.get(h) || 0) + 1); } return [...n].sort((a, b) => b[1] - a[1] || b[0] - a[0]).map(x => x[0])[0] ?? 19 * HOUR; }
/* the next days on which the channel has no video yet, at its usual hour, not before `from` */
function freeSlots(list, channel, from, count, skip) {
  const hour = usualHour(list.filter(x => x.id !== skip), channel), busy = new Set(list.filter(x => x.id !== skip && x.channel === channel && x.at).map(x => dayOf(x.at))), o = [];
  for (let d = dayOf(from); o.length < count && d < dayOf(from) + 60; d++) { const at = onDay(d, hour); if (at > from && !busy.has(d)) o.push(at); } return o;
}
/* the hour a video gets when it is put on a day: its own hour, else the channel's; that day's next free full hour when this has passed or is too close to another. null = nothing left that day */
function slotOn(list, channel, day, own, now, skip) {
  const want = onDay(day, own ?? usualHour(list.filter(x => x.id !== skip), channel)), ok = at => at > now && !clash(list, channel, at, skip); if (ok(want)) return want;
  for (let h = Math.max(8, Math.ceil((want - onDay(day, 0)) / HOUR)); h < 24; h++) if (ok(onDay(day, h * HOUR))) return onDay(day, h * HOUR);
  for (let h = 21; h >= 8; h--) if (ok(onDay(day, h * HOUR))) return onDay(day, h * HOUR); return want > now ? want : null;
}

G.W3SSel = { POST, postState, monday, hourOf, onDay, clash, usualHour, freeSlots, slotOn, HOUR, DAY, TZ, fold, dayOf, isOpen, isLate, isDueToday, groupOf, asleep, selectToday, onDuty, ROLES, FLAGS, DUES, SORTS, KEYS, readFilter, writeFilter, isFiltered, match, queryTasks, countBy, byCode,
  rate, mean, doneIn, onTime, firstPass, times, hoursLeft, loadOf, measure, PERIODS, periodFrom, metricState, METRIC };
})(typeof window !== 'undefined' ? window : globalThis);
