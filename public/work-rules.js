/* 3S Work rules for real work: who may do what, in which state, and what changes. One set of rules for every way in:
   buttons, drag and drop, the review desk and the trial area run it in the browser, the Worker runs the very same file before writing to the database.
   Pure: run(cmd, ctx) reads records, returns changed copies and a log entry, or an error code. It never saves, never reads the clock, never invents content.

   cmd  { op, who, ver, …fields }                    ver = version of the record the person was looking at
   ctx  { now, p, t, sub, stageTask(pid, stage), person(id), team(id), newId(kind) }
   back { ok, p?, t?, add?, sub?, decide?, comment?, kpis?, members?, log } | { error, info? } */
(function (G) {
'use strict';
const HOUR = 36e5, DAY = 24 * HOUR, TZ = 7 * HOUR, W = () => G.W3S;
const ERR = {
  member_busy: 'Người này còn giữ việc hoặc vai trò trong dự án. Hãy đổi người trước rồi mới bớt.', bad_op: 'Thao tác không hợp lệ.', forbidden: 'Bạn không có quyền làm việc này.', not_found: 'Không tìm thấy, hoặc bạn không có quyền xem.', bad_state: 'Việc này không còn ở bước đó. Hãy xem lại trạng thái mới.',
  conflict: 'Dữ liệu đã thay đổi từ máy khác. Hãy xem bản mới rồi thao tác lại, phần bạn đang gõ vẫn được giữ.', stale_sub: 'Bản này đã có quyết định hoặc đã có bản mới hơn. Hãy xem lại trước khi duyệt.',
  need_reason: 'Cần ghi lý do cụ thể.', need_checklist: 'Còn bước bắt buộc chưa xong. Làm đủ các bước rồi mới nộp.', bad_order: 'Làm lần lượt từ trên xuống: xong bước trên mới tới bước dưới.', bad_item: 'Không có bước này.',
  need_link: 'Bước này cần liên kết HTTPS tới đúng bản nộp.', need_content: 'Cần có liên kết hoặc nội dung bản nộp.', bad_url: 'Liên kết phải bắt đầu bằng https:// và không kèm mật khẩu.', need_change_note: 'Bản nộp lại cần ghi đã sửa những gì.',
  self_review: 'Người làm không tự duyệt bản của mình. Hãy chọn người duyệt khác.', bad_person: 'Người này không có trong danh sách nhân sự đang làm việc.', bad_due: 'Hạn không hợp lệ: phải sau thời điểm hiện tại và trong vòng 2 năm.', bad_team: 'Phòng ban không hợp lệ.',
  need_topic: 'Cần nhập tên.', need_plan: 'Kế hoạch cần ít nhất một bước.', bad_plan: 'Kế hoạch chưa đủ: mỗi bước cần tên, người làm, người duyệt và hạn.', plan_order: 'Hạn của bước sau phải bằng hoặc muộn hơn bước trước.', paused: 'Dự án đang tạm dừng.', archived: 'Dự án đã được lưu trữ, chỉ xem.',
  too_early: 'Chưa tới lúc đo số liệu.', need_time: 'Cần giờ đăng thực tế, không muộn hơn hiện tại.', need_measure: 'Nhập ít nhất một số liệu, hoặc ghi rõ vì sao chưa có.', need_source: 'Cần ghi nguồn số liệu.', bad_number: 'Số liệu phải là một số từ 0 trở lên.', dup_step: 'Bước tiếp theo đã được tạo trước đó.', bad_channel: 'Kênh này không có trong danh sách.', need_channel: 'Hãy chọn kênh sẽ đăng.', bad_post: 'Giờ đăng phải sau thời điểm hiện tại và trong vòng 2 năm.', not_video: 'Chỉ dự án video mới có lịch đăng.', nothing: 'Không có gì thay đổi.', too_many: 'Vượt quá số lượng cho phép.' };
const no = (error, info) => ({ error, info });

/* ---------------- input cleaning ---------------- */
const clip = (v, n) => String(v ?? '').normalize('NFC').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f\u200b\u200e\u200f\u2028-\u202e\u2066-\u2069\ufeff]/g, '').trim().slice(0, n);
const line = (v, n) => clip(v, n).replace(/\s+/g, ' ');
const link = v => { const s = clip(v, 600); if (!s) return ''; try { const u = new URL(s); return u.protocol === 'https:' && !u.username && !u.password && u.hostname.includes('.') && s.length <= 500 ? u.href : null; } catch (e) { return null; } };
const num = v => { if (v == null || v === '') return null; const n = typeof v === 'number' ? v : Number(String(v).trim().replace(',', '.')); return Number.isFinite(n) && n >= 0 && n < 1e15 ? n : NaN; };
const okDue = (d, now) => Number.isFinite(d) && d > now && d < now + 730 * DAY;

/* ---------------- templates for real work ----------------
   Same steps as the simulation, except that publishing a video and reporting its numbers 48 hours later are two separate steps. */
const LINKS = new Set(['edit', 'thumb', 'kv', 'record', 'shoot', 'post']);
const CHECK = { plan: ['Chốt mục tiêu và chỉ số', 'Phân công từng bước', 'Đặt hạn từng bước'], publish: ['Đăng đúng kênh, đúng giờ', 'Ghim bình luận'], report48: ['Lấy số liệu sau 48 giờ', 'Ghi rõ nguồn số liệu'], accept: ['Đối chiếu mục tiêu', 'Kiểm tra thành phẩm', 'Kết luận nghiệm thu'],
  idea: ['Đủ 5 ý tưởng', 'Hook 15 giây', 'Chọn ý tưởng tốt nhất'], script: ['Mở bài', 'Thân bài', 'Kết và lời kêu gọi', 'Soát chính tả'], edit: ['Dựng thô', 'Âm thanh và nhạc', 'Phụ đề', 'Xuất file 1080p'], thumb: ['Có 3 phương án', 'Xem thử trên điện thoại', 'Chọn bản cuối'], seo: ['Tiêu đề', 'Mô tả và thẻ', 'Chương video'] };
const stagesOf = tpl => tpl === 'video' ? [...W().TPL.video.stages.filter(s => s.k !== 'publish'), { k: 'publish', name: 'Đăng video', role: 'qtk', h: 1 }, { k: 'report48', name: 'Báo cáo sau 48 giờ', role: 'qtk', h: 1 }] : W().TPL[tpl].stages;
const kpisOf = tpl => tpl === 'video' ? [{ name: 'Lượt xem', unit: 'lượt', target: 50000, dir: 'min', after: 48 }, { name: 'CTR', unit: '%', target: 6, dir: 'min', after: 48 }] : [];
const checksOf = k => (CHECK[k] || ['Chuẩn bị', 'Thực hiện', 'Tự kiểm tra']).map(t => ({ t, must: true }));
const needOf = k => k === 'plan' || k === 'accept' || k === 'publish' || k === 'report48' ? k : LINKS.has(k) ? 'link' : 'either';
/* 17:00 of the day that holds `ts`, company time */
const evening = ts => Math.floor((ts + TZ) / DAY) * DAY - TZ + 17 * HOUR;
/* a first plan to edit: the least busy person with the right role, deadlines spread by the usual effort of each step */
function draftPlan(p, c) {
  const st = stagesOf(p.tpl), out = p.postAt > c.now + DAY && st.some(s => s.k === 'publish') ? p.postAt : 0, tail = st.some(s => s.k === 'report48') ? 3 * DAY : 0, total = st.reduce((a, s) => a + (s.k === 'report48' ? 0 : s.h), 0), room = out ? out - c.now - DAY / 2 : Math.max(DAY, p.due - c.now - tail); let acc = 0, last = c.now + HOUR;
  /* with an hour to go out already chosen, everything before it is finished by then and publishing itself follows within two hours */
  return st.map(s => { if (s.k !== 'report48') acc += s.h; let due = s.k === 'report48' ? last + 3 * DAY : out && s.k === 'publish' ? out + 2 * HOUR : evening(c.now + room * acc / total); if (out && s.k !== 'publish' && s.k !== 'report48' && due > out - HOUR) due = out - HOUR; if (due <= last) due = last + (due <= c.now ? 2 * HOUR : 0); last = due;
    const all = c.members(p.team), fit = all.filter(m => m.role === s.role), l = (fit.length ? fit : all).slice().sort((a, b) => c.load(a.id) - c.load(b.id)), who = l[0] ? l[0].id : p.lead;
    return { k: s.k, name: s.name, role: s.role, assignee: who, reviewer: who === p.lead ? p.owner : p.lead, est: s.h, due, criteria: '', checklist: checksOf(s.k) }; });
}
/* what a person should look at before sending the plan; none of these stops them */
function planWarnings(p, items) {
  const w = [], pub = items.findIndex(x => x.k === 'publish'); if (p.postAt) items.forEach((x, i) => { if (i < pub && x.due > p.postAt) w.push(`Bước ${i + 1} “${x.name}” kết thúc sau giờ đăng đã hẹn.`); });
  items.forEach((x, i) => { if (x.due > p.due) w.push(`Bước ${i + 1} “${x.name}” kết thúc sau hạn dự án.`); if (!x.criteria) w.push(`Bước ${i + 1} “${x.name}” chưa có tiêu chí hoàn thành.`); }); return w;
}
const okPerson = (c, id) => { const m = c.person(id); return !!m && m.active !== false; };
function readChecklist(l) { return (Array.isArray(l) ? l : []).slice(0, 20).map(x => ({ t: line(x && x.t, 120), must: !(x && x.must === false) })).filter(x => x.t); }
function readPlan(items, c) {
  if (!Array.isArray(items) || !items.length) return no('need_plan'); if (items.length > 20) return no('too_many');
  const out = [], ks = new Set(); let prev = c.now;
  for (let i = 0; i < items.length; i++) {
    const x = items[i] || {}, name = line(x.name, 80), due = +x.due, est = num(x.est); let k = /^[a-z][a-z0-9]{1,15}$/.test(x.k || '') && !['plan', 'accept'].includes(x.k) ? x.k : 'step' + (i + 1); while (ks.has(k)) k = 'step' + (i + 1) + 'x' + ks.size; ks.add(k);
    if (!name || !x.assignee || !x.reviewer) return no('bad_plan', { i }); if (!okPerson(c, x.assignee) || !okPerson(c, x.reviewer)) return no('bad_person', { i }); if (x.assignee === x.reviewer) return no('self_review', { i });
    if (!okDue(due, c.now)) return no('bad_due', { i }); if (due < prev) return no('plan_order', { i }); if (Number.isNaN(est) || est > 2000) return no('bad_number', { i }); prev = due;
    out.push({ k, name, role: line(x.role, 12), assignee: x.assignee, reviewer: x.reviewer, est, due, criteria: clip(x.criteria, 600), checklist: readChecklist(x.checklist) });
  }
  return { items: out };
}

/* ---------------- permissions ----------------
   Being an administrator of accounts gives no right to assign, submit or approve. Nobody approves in someone else's name:
   change the reviewer first, and that change is logged with its reason. */
const isTop = (a, team, c) => a.role === 'ct' || (a.role === 'gd' && (c.team(team) || {}).owner === a.id);
const can = {
  create: (a, team, c) => isTop(a, team, c),
  quick: (a, team, c) => isTop(a, team, c) || (a.role === 'lead' && a.team === team),
  manage: (a, p, c) => a.id === p.owner || a.id === p.lead || isTop(a, p.team, c),   /* people, deadlines, members, results */
  own: (a, p, c) => a.id === p.owner || isTop(a, p.team, c),                         /* pause, archive, change the project itself */
  post: (a, p, c, t) => can.manage(a, p, c) || [...(p.stages || []), ...(t && t.pid === p.id && t.status !== 'done' ? [t] : [])].some(x => W().POSTERS.includes(x.k) && x.assignee === a.id),   /* channel and hour: also whoever does the SEO or the publishing */
  do: (a, t) => t.assignee === a.id,
  review: (a, t) => t.reviewer === a.id && t.status === 'review' && t.by !== a.id
};
const ckNext = l => l.findIndex(x => x.must !== false && !x.ok);
/* a mandatory step opens when the ones above it are done; optional ones may be ticked at any time; only the last mandatory one can be undone */
function ckAllowed(l, i, ok) { const x = l[i]; if (!x) return false; if (x.must === false) return true; if (ok) return ckNext(l) === i; for (let j = i + 1; j < l.length; j++) if (l[j].must !== false && l[j].ok) return false; return true; }

/* ---------------- changes ---------------- */
const newTask = (p, stage, x, c, extra) => ({ id: c.newId('t'), pid: p.id, stage, k: x.k, need: needOf(x.k), title: x.name + ' · ' + p.topic, name: x.name, team: p.team, assignee: x.assignee, reviewer: x.reviewer || null, creator: x.creator, status: 'new', progress: 0, rev: 0, ver: 1,
  est: x.est ?? null, criteria: x.criteria || '', desc: x.desc || '', created: c.now, since: c.now, due: x.due, openAt: null, started: null, submitted: null, done: null, by: null, workMs: 0, waitMs: 0, out: null, checklist: (x.checklist || []).map(k => ({ t: k.t, must: k.must !== false, ok: false })), input: null, ...extra });
const stamp = (t, s, now) => { if (t.status === 'doing') t.workMs += Math.max(0, now - t.since); if (t.status === 'review') t.waitMs += Math.max(0, now - t.since); t.status = s; t.since = now; };
const prog = t => { const m = t.checklist.filter(x => x.must !== false); return m.length ? Math.round(m.filter(x => x.ok).length / m.length * 90) : t.status === 'doing' ? 30 : 0; };

/* the step after an approved one. `sub` is the approved version: the next person receives exactly that link or text */
function advance(p, t, sub, c) {
  const input = sub ? { t: t.id, name: t.name, v: sub.v, url: sub.url || '', text: clip(sub.text, 600) } : null;
  if (t.k === 'plan') { p.stages = sub.data.items; p.planVer = sub.v; p.status = 'run'; p.stage = 0; return newTask(p, 0, { ...p.stages[0], creator: p.lead }, c, { input: null }); }
  if (typeof t.stage !== 'number') return null;
  if (t.k === 'publish' && sub.data) { p.publishedAt = sub.data.at; p.publishedUrl = sub.url; if (sub.data.channel) p.channel = sub.data.channel; p.kpis = (p.kpis || []).map(k => k.after ? { ...k, dueAt: sub.data.at + k.after * HOUR } : k); }
  if (p.kind === 'quick') { p.status = 'done'; p.done = c.now; p.cur = null; return null; }
  if (t.stage < p.stages.length - 1) {
    p.stage = t.stage + 1; const x = p.stages[p.stage], openAt = x.k === 'report48' && p.publishedAt ? p.publishedAt + 48 * HOUR : null;
    return newTask(p, p.stage, { ...x, due: openAt ? Math.max(x.due, openAt + DAY) : x.due, creator: p.lead }, c, { input, openAt });
  }
  p.status = 'accept'; p.stage = p.stages.length;
  return newTask(p, 'accept', { k: 'accept', name: 'Nghiệm thu dự án', assignee: p.owner, reviewer: null, creator: p.lead, due: Math.max(p.due, c.now + DAY), checklist: checksOf('accept') }, c, { input });
}
/* accepting a submission: closes the task and opens exactly one next step, or finishes a one-step job */
function accept(p, t, sub, c) {
  stamp(t, 'done', c.now); t.done = c.now; t.progress = 100;
  if (t.k === 'report48' && sub && sub.data) p.kpis = measure(p.kpis, sub.data.values, { at: sub.data.at, source: sub.data.source, by: sub.by });
  const nt = advance(p, t, sub, c); if (nt && c.stageTask(p.id, nt.stage)) return no('dup_step'); if (nt) p.cur = nt.id; p.ver++; return { add: nt };
}
const measure = (kpis, values, m) => (kpis || []).map(k => values[k.id] == null ? k : { ...k, actual: values[k.id], measuredAt: m.at, source: m.source, by: m.by });
function readValues(p, v) { const o = {}; for (const k of p.kpis || []) { const n = num(v && v[k.id]); if (Number.isNaN(n)) return null; if (n != null) o[k.id] = n; } return o; }
function readKpis(l, c, old) {
  const out = []; for (const x of (Array.isArray(l) ? l : []).slice(0, 12)) { const name = line(x && x.name, 60); if (!name) continue; const target = num(x.target); if (Number.isNaN(target)) return null; const was = (old || []).find(k => k.id === x.id);
    out.push({ ...(was || { actual: null, measuredAt: null, source: '', by: null }), id: was ? was.id : c.newId('k'), name, unit: line(x.unit, 16), target, dir: x.dir === 'max' ? 'max' : 'min', after: x.after ? Math.min(2160, Math.max(1, Math.round(+x.after) || 48)) : null, dueAt: was ? was.dueAt : null }); } return out; }

/* what each kind of step must hand in */
function readWork(t, p, b, c) {
  const url = link(b.url), text = clip(b.text, 8000), note = clip(b.note, 1000), again = t.rev > 0; if (url === null) return no('bad_url');
  const need = t.need || needOf(t.k); let data = null;
  if (need === 'plan') { const r = readPlan(b.items, c); if (r.error) return r; data = { items: r.items }; }
  else if (need === 'publish') { if (!url) return no('need_link'); const at = +b.at; if (!Number.isFinite(at) || at > c.now + 6e4 || at < c.now - 60 * DAY) return no('need_time'); const ch = String(b.channel ?? ''); if (ch && !W().isChannel(ch)) return no('bad_channel'); data = { at, ...(ch ? { channel: ch } : {}) }; }
  else if (need === 'report48') { const values = readValues(p, b.values), source = line(b.source, 200), at = b.at ? +b.at : c.now; if (!values) return no('bad_number'); const any = Object.keys(values).length; if (!any && text.length < 5) return no('need_measure'); if (any && !source) return no('need_source'); if (!Number.isFinite(at) || at > c.now + 6e4 || at < (t.openAt || 0)) return no('need_time'); data = { values, source, at }; }
  else if (need === 'link') { if (!url) return no('need_link'); }
  else if (need === 'either') { if (!url && text.length < 2) return no('need_content'); }
  if (again && note.length < 3 && need !== 'accept') return no('need_change_note');
  return { url: url || '', text, note, data };
}

const LOG = (op, p, t, d, s) => ({ op, p: p ? p.id : null, t: t ? t.id : null, d: d || {}, ...(s ? { s } : {}) });
const TASK_OPS = new Set(['start', 'check', 'submit', 'approve', 'rework', 'comment', 'assign', 'reviewer', 'due']), PROJ_OPS = new Set(['pause', 'archive', 'member', 'measure', 'kpis', 'edit', 'post']), NEW_OPS = new Set(['create', 'quick']);
const OPS = [...TASK_OPS, ...PROJ_OPS, ...NEW_OPS];

function run(b, c) {
  const a = c.person(b.who), now = c.now; if (!a || a.active === false) return no('forbidden');
  if (b.op === 'create') return create(b, c, a);
  if (b.op === 'quick') return quick(b, c, a);
  if (PROJ_OPS.has(b.op)) return project(b, c, a);
  if (!TASK_OPS.has(b.op)) return no('bad_op');
  if (!c.t || !c.p) return no('not_found');
  const p = structuredClone(c.p), t = structuredClone(c.t); if (p.archived) return no('archived');
  if (b.op === 'comment') { const text = clip(b.text, 1000); if (!text) return no('need_content'); return { ok: true, comment: { t: t.id, at: now, who: a.id, text }, log: LOG('comment', p, t, { text: text.slice(0, 200) }) }; }
  if (b.ver !== t.ver) return no('conflict'); if (p.status === 'pause') return no('paused');
  const back = (o, log) => { t.ver++; return { ok: true, t, ...o, log }; };
  switch (b.op) {
    case 'start': {
      if (!can.do(a, t)) return no('forbidden'); if (!['new', 'rework'].includes(t.status)) return no('bad_state'); const again = t.status === 'rework';
      stamp(t, 'doing', now); t.started = t.started || now; t.progress = prog(t); return back({}, LOG('start', p, t, { again }, 'doing'));
    }
    case 'check': {
      if (!can.do(a, t)) return no('forbidden'); if (t.status !== 'doing') return no('bad_state'); const i = +b.i, x = t.checklist[i], ok = !!b.ok; if (!x) return no('bad_item'); if (!!x.ok === ok) return no('nothing');
      if (!ckAllowed(t.checklist, i, ok)) return no('bad_order'); x.ok = ok; x.at = ok ? now : null; t.progress = prog(t); return back({}, LOG('check', p, t, { i, ok, item: x.t }));
    }
    case 'submit': {
      if (!can.do(a, t)) return no('forbidden'); if (t.status !== 'doing') return no('bad_state'); if (t.openAt && now < t.openAt) return no('too_early');
      /* steps confirmed in the same form travel with the version: either all of it is saved or nothing is */
      for (const i of Array.isArray(b.ticks) ? b.ticks.slice(0, 60) : []) { const x = t.checklist[+i]; if (!x) return no('bad_item'); if (x.ok) continue; if (!ckAllowed(t.checklist, +i, true)) return no('bad_order'); x.ok = true; x.at = now; }
      if (ckNext(t.checklist) >= 0) return no('need_checklist', { left: t.checklist.filter(x => x.must !== false && !x.ok).length });
      const w = readWork(t, p, b, c); if (w.error) return w; const v = t.rev + 1, sub = { id: t.id + '.' + v, t: t.id, v, by: a.id, at: now, ...w, decision: null, who: null, reason: '', decidedAt: null };
      t.submitted = now; t.by = a.id; t.out = { rev: t.rev, at: now, url: w.url };
      if (t.k === 'accept') { stamp(t, 'done', now); t.done = now; t.progress = 100; p.status = 'done'; p.done = now; p.cur = null; p.acceptNote = w.text || w.note; p.ver++; Object.assign(sub, { decision: 'accept', who: a.id, decidedAt: now }); return back({ p, sub }, LOG('accept', p, t, { note: (w.text || w.note).slice(0, 200) }, 'done')); }
      stamp(t, 'review', now); t.progress = 95; return back({ sub }, LOG('submit', p, t, { v, note: w.note.slice(0, 200) }, 'review'));
    }
    case 'approve': case 'rework': {
      if (t.reviewer !== a.id) return no('forbidden'); if (t.status !== 'review') return no('stale_sub'); const s = c.sub; if (!s || s.t !== t.id || s.id !== b.sub || s.v !== t.rev + 1 || s.decision) return no('stale_sub'); if (s.by === a.id) return no('self_review');
      const reason = clip(b.note, 1000), ok = b.op === 'approve'; if (!ok && reason.replace(/\s/g, '').length < 3) return no('need_reason'); const decide = { sub: s.id, t: t.id, v: s.v, who: a.id, decision: ok ? 'approve' : 'rework', reason, at: now };
      if (!ok) { stamp(t, 'rework', now); t.rev++; t.progress = 50; t.fb = { who: a.id, at: now, text: reason, v: s.v }; return back({ decide }, LOG('rework', p, t, { v: s.v, reason: reason.slice(0, 300) }, 'rework')); }
      const r = accept(p, t, s, c); if (r.error) return r; t.fb = null; return back({ p, add: r.add, decide }, LOG('approve', p, t, { v: s.v, reason: reason.slice(0, 300), next: r.add ? r.add.id : null, nextName: r.add ? r.add.name : '', nextWho: r.add ? r.add.assignee : null }, 'done'));
    }
    case 'assign': case 'reviewer': {
      if (!can.manage(a, p, c)) return no('forbidden'); if (t.status === 'done') return no('bad_state'); const why = clip(b.why, 300), to = String(b.to || ''), isA = b.op === 'assign', from = isA ? t.assignee : t.reviewer;
      if ((t.k === 'plan' || t.k === 'accept') && !can.own(a, p, c)) return no('forbidden'); if (!isA && t.k === 'accept') return no('bad_state'); if (!okPerson(c, to)) return no('bad_person'); if (to === from) return no('nothing'); if (to === (isA ? t.reviewer : t.assignee) || (!isA && t.status === 'review' && to === t.by)) return no('self_review'); if (why.length < 3) return no('need_reason');
      if (isA) { if (t.status === 'review') return no('bad_state'); t.assignee = to; if (t.status === 'doing') stamp(t, t.rev ? 'rework' : 'new', now); if (t.k === 'plan') { p.lead = to; p.ver++; } if (t.k === 'accept') { p.owner = to; p.ver++; } } else t.reviewer = to;
      return back(isA && (t.k === 'plan' || t.k === 'accept') ? { p, members: [to] } : { members: [to] }, LOG(b.op, p, t, { from, to, why }, isA ? t.status : undefined));
    }
    case 'due': { if (!can.manage(a, p, c)) return no('forbidden'); if (t.status === 'done') return no('bad_state'); const due = +b.due, why = clip(b.why, 300), from = t.due; if (!okDue(due, now)) return no('bad_due'); if (due === from) return no('nothing'); if (why.length < 3) return no('need_reason'); t.due = due; return back({}, LOG('due', p, t, { from, to: due, why })); }
  }
  return no('bad_op');
}

function create(b, c, a) {
  const tm = c.team(b.team); if (!tm) return no('bad_team'); if (!can.create(a, tm.id, c)) return no('forbidden');
  const topic = line(b.topic, 120), due = b.due ? +b.due : evening(c.now + Math.max(2, Math.min(365, Math.round(+b.days || 10))) * DAY); if (!topic) return no('need_topic'); if (!okDue(due, c.now)) return no('bad_due');
  const tpl = W().TPL[b.tpl] ? b.tpl : tm.tpl, lead = b.lead || tm.lead; if (!okPerson(c, lead)) return no('bad_person'); if (lead === a.id) return no('self_review');
  const kpis = readKpis(b.kpis || kpisOf(tpl), c); if (!kpis) return no('bad_number'); const air = tpl === 'video' && (b.channel || b.postAt) ? W().readPost({ channel: b.channel, at: b.postAt }, { channel: '', at: null }, c.now) : null; if (air && air.error) return no(air.error);
  const p = { id: c.newId('p'), topic, tpl, team: tm.id, kind: 'flow', owner: a.id, lead, goal: clip(b.goal, 300) || W().TPL[tpl].kpi, brief: clip(b.brief, 2000), priority: b.priority === 'high' ? 'high' : 'normal', status: 'plan', stage: -1, created: c.now, due, done: null, cur: null, ver: 1, stages: null, planVer: null, kpis: kpis.map(k => ({ ...k, dueAt: k.after ? null : due })), archived: null, publishedAt: null, publishedUrl: '', ...(air ? { channel: air.channel, postAt: air.at } : {}) };
  const t = newTask(p, 'plan', { k: 'plan', name: 'Lập kế hoạch và phân công', assignee: lead, reviewer: a.id, creator: a.id, est: 2, due: Math.min(due, evening(c.now + DAY)), checklist: checksOf('plan') }, c); p.cur = t.id;
  return { ok: true, p, add: t, isNew: true, members: [a.id, lead], log: LOG('create', p, t, { topic, lead, due }) };
}
/* an odd job such as "sửa tiêu đề trước 16 giờ": one step, one person, one reviewer, no chain of tasks */
function quick(b, c, a) {
  const tm = c.team(b.team); if (!tm) return no('bad_team'); if (!can.quick(a, tm.id, c)) return no('forbidden'); const topic = line(b.topic, 120), due = +b.due, est = num(b.est); if (!topic) return no('need_topic'); if (!okDue(due, c.now)) return no('bad_due'); if (Number.isNaN(est)) return no('bad_number');
  const who = String(b.assignee || ''), rv = String(b.reviewer || a.id); if (!okPerson(c, who) || !okPerson(c, rv)) return no('bad_person'); if (who === rv) return no('self_review');
  const step = { k: 'quick', name: topic, assignee: who, reviewer: rv, est, due, criteria: clip(b.criteria, 600), desc: clip(b.desc, 2000), checklist: readChecklist(b.checklist), creator: a.id };
  const p = { id: c.newId('p'), topic, tpl: 'task', team: tm.id, kind: 'quick', owner: a.id, lead: tm.lead, goal: '', brief: step.desc, priority: b.priority === 'high' ? 'high' : 'normal', status: 'run', stage: 0, created: c.now, due, done: null, cur: null, ver: 1, stages: [step], planVer: null, kpis: [], archived: null, publishedAt: null, publishedUrl: '', rel: b.rel ? String(b.rel).slice(0, 40) : null };
  const t = newTask(p, 0, step, c, { title: topic }); p.cur = t.id; return { ok: true, p, add: t, isNew: true, members: [a.id, who, rv], log: LOG('quick', p, t, { topic, to: who, due }) };
}
function project(b, c, a) {
  if (!c.p) return no('not_found'); const p = structuredClone(c.p); if (b.ver !== p.ver) return no('conflict'); const back = (log, o) => { p.ver++; return { ok: true, p, ...o, log }; };
  if (b.op === 'archive') { if (!can.own(a, p, c)) return no('forbidden'); if (p.status !== 'done' && b.on) return no('bad_state'); if (!!p.archived === !!b.on) return no('nothing'); p.archived = b.on ? c.now : null; return back(LOG('archive', p, null, { on: !!b.on })); }
  if (p.archived) return no('archived');
  if (b.op === 'pause') { if (!can.own(a, p, c)) return no('forbidden'); const why = clip(b.why, 300), on = !!b.on; if (p.status === 'done' || (p.status === 'pause') === on) return no('bad_state'); if (why.length < 3) return no('need_reason'); if (on) { p.was = p.status; p.status = 'pause'; } else { p.status = p.was || 'run'; p.was = null; } return back(LOG('pause', p, null, { on, why })); }
  if (b.op === 'member') { if (!can.manage(a, p, c)) return no('forbidden'); const to = String(b.to || ''); if (!okPerson(c, to) && b.on) return no('bad_person'); if (!b.on && (to === p.owner || to === p.lead || (p.stages || []).some((x, i) => i > p.stage && (x.assignee === to || x.reviewer === to)) || (c.inUse && c.inUse(p.id, to)))) return no('member_busy'); return back(LOG('member', p, null, { to, on: !!b.on }), b.on ? { members: [to] } : { unmember: [to] }); }
  if (b.op === 'edit') { if (!can.own(a, p, c)) return no('forbidden'); if (p.status === 'done') return no('bad_state'); const d = {}, why = clip(b.why, 300), set = (k, v) => { if (v !== undefined && v !== p[k]) { d[k] = [p[k], v]; p[k] = v; } }; if (b.due != null) { if (!okDue(+b.due, c.now)) return no('bad_due'); set('due', +b.due); } if (b.topic != null) { const x = line(b.topic, 120); if (!x) return no('need_topic'); set('topic', x); } if (b.goal != null) set('goal', clip(b.goal, 300)); if (b.brief != null) set('brief', clip(b.brief, 2000)); if (b.priority != null) set('priority', b.priority === 'high' ? 'high' : 'normal'); if (!Object.keys(d).length) return no('nothing'); if (d.due && why.length < 3) return no('need_reason'); return back(LOG('edit', p, null, { d, why })); }
  if (b.op === 'kpis') { if (!can.manage(a, p, c)) return no('forbidden'); if (p.status === 'done') return no('bad_state'); const l = readKpis(b.kpis, c, p.kpis); if (!l) return no('bad_number'); const from = p.kpis; p.kpis = l.map(k => ({ ...k, dueAt: k.dueAt || (k.after ? (p.publishedAt ? p.publishedAt + k.after * HOUR : null) : p.due) })); return back(LOG('kpis', p, null, { from: from.map(k => [k.name, k.target]), to: l.map(k => [k.name, k.target]) })); }
  if (b.op === 'measure') { if (!(can.manage(a, p, c) || (c.t && c.t.pid === p.id && c.t.assignee === a.id))) return no('forbidden'); const values = readValues(p, b.values), source = line(b.source, 200), at = b.at ? +b.at : c.now; if (!values) return no('bad_number'); if (!Object.keys(values).length) return no('need_measure'); if (!source) return no('need_source'); if (!Number.isFinite(at) || at > c.now + 6e4) return no('need_time'); const from = Object.fromEntries(p.kpis.filter(k => values[k.id] != null).map(k => [k.id, k.actual])); p.kpis = measure(p.kpis, values, { at, source, by: a.id }); return back(LOG('measure', p, null, { from, to: values, source, at })); }
  if (b.op === 'post') {
    if (p.tpl !== 'video' || p.kind === 'quick') return no('not_video'); if (!can.post(a, p, c, c.t)) return no('forbidden'); if (p.status === 'done' && !p.publishedAt) return no('bad_state');
    const x = { channel: p.channel || '', at: p.postAt || null, live: !!p.publishedAt }, w = W().readPost(b, x, c.now); if (w.error) return no(w.error); p.channel = w.channel; if (!w.live) p.postAt = w.at;
    return back(LOG('post', p, null, { ch: w.channel, at: w.live ? null : w.at, was: x.live ? null : x.at, ...(w.live ? { live: true } : {}) }));
  }
  return no('bad_op');
}

/* ---------------- who hears about it ---------------- */
function notify(r, c) {
  const l = r.log, t = r.t || c.t || {}, p = r.p || c.p || {}, to = [];
  if (r.add) to.push(r.add.assignee); if (l.op === 'submit') to.push(t.reviewer); if (l.op === 'approve' || l.op === 'rework') to.push(t.by); if (l.op === 'accept') to.push(p.lead); if (l.op === 'comment') to.push(t.assignee, t.reviewer); if (['assign', 'reviewer'].includes(l.op)) to.push(l.d.to, l.d.from); if (l.op === 'due') to.push(t.assignee); if (l.op === 'pause' || l.op === 'edit') to.push(p.lead); if (l.op === 'member' && l.d.on) to.push(l.d.to); if (l.op === 'post') to.push(p.lead, ...(p.stages || []).filter((x, i) => i >= p.stage && W().POSTERS.includes(x.k)).map(x => x.assignee), t.pid === p.id && W().POSTERS.includes(t.k) ? t.assignee : null);
  return [...new Set(to.filter(Boolean))];
}
/* a log entry as a sentence. h = { nm, esc, date } so the same entry reads the same in the trial area and in real work */
const KIND = { create: 'assign', quick: 'assign', start: 'start', submit: 'submit', approve: 'approve', rework: 'rework', accept: 'done', comment: 'comment', assign: 'assign', reviewer: 'assign', due: 'forward', pause: 'forward', archive: 'done', member: 'assign', measure: 'approve', kpis: 'forward', edit: 'forward', post: 'forward', check: 'start', import: 'forward' };
function say(l, tn, pn, h) {
  const d = l.d || {}, T = `<b>${h.esc(tn || '')}</b>`, P = `<b>${h.esc(pn || '')}</b>`, why = d.why ? `. Lý do: ${h.esc(d.why)}` : '';
  switch (l.op) {
    case 'create': return `giao dự án ${P} cho ${h.esc(h.nm(d.lead))}, hạn ${h.date(d.due)}`; case 'quick': return `giao việc nhanh ${T} cho ${h.esc(h.nm(d.to))}, hạn ${h.date(d.due)}`;
    case 'start': return `${d.again ? 'nhận lại để sửa' : 'bắt đầu làm'} ${T}`; case 'check': return `${d.ok ? 'xong bước' : 'mở lại bước'} “${h.esc(d.item)}” của ${T}`; case 'submit': return `nộp bản v${d.v} của ${T}${d.note ? `: “${h.esc(d.note)}”` : ''}`;
    case 'approve': return `duyệt bản v${d.v} của ${T}${d.nextName ? `, mở bước <b>${h.esc(d.nextName)}</b> cho ${h.esc(h.nm(d.nextWho))}` : ''}`; case 'rework': return `yêu cầu sửa bản v${d.v} của ${T}: “${h.esc(d.reason)}”`; case 'accept': return `nghiệm thu dự án ${P}`; case 'comment': return `bình luận ở ${T}: “${h.esc(d.text)}”`;
    case 'assign': return `đổi người làm ${T} từ ${h.esc(h.nm(d.from))} sang ${h.esc(h.nm(d.to))}${why}`; case 'reviewer': return `đổi người duyệt ${T} từ ${h.esc(h.nm(d.from))} sang ${h.esc(h.nm(d.to))}${why}`; case 'due': return `đổi hạn ${T} từ ${h.date(d.from)} sang ${h.date(d.to)}${why}`;
    case 'post': { const C = `kênh <b>${h.esc(W().channelName(d.ch))}</b>`; return d.at ? `${d.was ? 'đổi' : 'xếp'} lịch đăng ${P}: ${C}, ${h.date(d.at)}` : d.was ? `bỏ lịch đăng của ${P}` : `chọn ${C} cho ${P}`; }
    case 'import': return `chuyển dự án ${P} từ bản cũ sang (mã cũ ${h.esc(d.code)}, ${+d.tasks || 0} việc)`;
    case 'pause': return `${d.on ? 'tạm dừng' : 'chạy lại'} dự án ${P}${why}`; case 'archive': return `${d.on ? 'lưu trữ' : 'mở lại'} dự án ${P}`; case 'member': return `${d.on ? 'thêm' : 'bớt'} ${h.esc(h.nm(d.to))} ${d.on ? 'vào' : 'khỏi'} dự án ${P}`; case 'measure': return `ghi số liệu kết quả của ${P} (nguồn: ${h.esc(d.source)})`; case 'kpis': return `đổi mục tiêu của ${P}`; case 'edit': return `sửa thông tin dự án ${P}${d.d && d.d.due ? `: hạn từ ${h.date(d.d.due[0])} sang ${h.date(d.d.due[1])}` : ''}${why}`;
  }
  return h.esc(l.op);
}

/* grows when browsers and the server must agree on something new: an older page is then asked to reload before it can change anything */
G.W3SRules = { VERSION: 1, run, can, ERR, OPS, TASK_OPS, PROJ_OPS, NEW_OPS, stagesOf, kpisOf, checksOf, needOf, draftPlan, planWarnings, readPlan, ckNext, ckAllowed, notify, say, KIND, clip, line, link, num, evening };
})(typeof window !== 'undefined' ? window : globalThis);
