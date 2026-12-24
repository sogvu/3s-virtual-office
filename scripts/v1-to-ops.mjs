/* From the shared simulation (work_state, version 1) to real records (ops_*), for projects somebody chose by name. Nothing is converted by default.
   What the old copy never stored is not made up:
     - it kept only the last hand-in of a step, and no content: that one becomes a version marked "Bản mẫu cũ" without text or link
     - its scores and KPI percentages were random numbers: they are left behind, measured results start empty
     - its clock could run faster than the real one: if so every moment is moved back by the same distance, and steps already finished are
       marked `old`, so reports about real work never count them
   Pure: convert(state, ids, now) → records and a count of everything on both sides; toSql() writes INSERTs only, never an UPDATE of a record or a DELETE. */
import { read } from '../test/helpers.mjs';

const G = {}; for (const f of ['work-core.js', 'work-selectors.js', 'work-rules.js']) new Function('window', 'globalThis', read(f))(G, G);
const W = G.W3S, Q = G.W3SSel, R = G.W3SRules, DAY = 864e5, HOUR = 36e5, S0 = 'v1-', OLD = 'Bản mẫu cũ: hệ thống trước chỉ giữ thời điểm nộp, không giữ nội dung.';
const stop = m => { throw new Error(m); };

export const list = s => s.projects.map(p => { const t = s.tasks.filter(x => x.pid === p.id); return { id: p.id, code: p.code, byHand: !!p.manual, topic: p.topic, team: p.team, status: p.status, steps: t.length, comments: t.reduce((a, x) => a + x.comments.length, 0) }; }).sort((a, b) => b.byHand - a.byHand);

export function convert(s, ids, now) {
  if (!s || s.v !== 1 || !Array.isArray(s.projects) || !Array.isArray(s.tasks)) stop('This is not a version 1 state.');
  const shift = s.clock > now + 6e4 ? s.clock - now : 0, at = v => v == null ? null : Math.round(v - shift), notes = [], o = { projects: [], tasks: [], subs: [], decisions: [], comments: [], log: [], members: [] };
  if (shift) notes.push(`The old clock was ${(shift / DAY).toFixed(1)} days ahead. All moments were moved back by that much; the time left until each deadline is unchanged.`);
  const people = new Set(), man = id => W.PERSON[id] ? (people.add(id), id) : stop('Unknown employee code: ' + id), txt = (v, n) => R.clip(v, n);
  for (const id of [...new Set(ids)]) {
    const p = s.projects.find(x => x.id === id) || stop('No such project: ' + id), ts = s.tasks.filter(t => t.pid === id).sort((a, b) => a.created - b.created); if (!W.TEAM[p.team] || !W.TPL[p.tpl]) stop(`Unknown department or template in ${id}`); if (!['plan', 'run', 'accept', 'done'].includes(p.status)) stop(`Unknown status in ${id}`);
    const pid = S0 + id, owner = man(p.owner), lead = man(p.lead), tpl = W.TPL[p.tpl].stages, end = at(p.due), judge = who => who === lead ? (owner === lead ? 'ct' : owner) : lead, mem = new Set([owner, lead]);
    /* the steps agreed in the old plan. A step not started yet gets a deadline between today and the end of the project, to be corrected by hand */
    const open = tpl.length - Math.max(0, p.stage) , stages = p.plan ? tpl.map((x, i) => { const t = ts.find(y => y.stage === i), who = man(t ? t.assignee : p.plan[i]); return { k: x.k, name: x.name, role: x.role, assignee: who, reviewer: man(t && t.reviewer && t.reviewer !== who ? t.reviewer : judge(who)), est: x.h, due: t ? at(t.due) : Math.max(now + DAY, Math.round(now + Math.max(DAY, end - now) * Math.max(1, i - p.stage + 1) / Math.max(1, open))), criteria: '', checklist: R.checksOf(x.k) }; }) : null;
    const P = { id: pid, topic: txt(p.topic, 120), tpl: p.tpl, team: p.team, kind: 'flow', owner, lead, goal: txt(p.goal, 300), brief: '', priority: p.priority === 'high' ? 'high' : 'normal', status: p.status, stage: p.stage, created: at(p.created), due: end, done: at(p.done), cur: p.status === 'done' ? null : S0 + p.cur, ver: 1, stages: p.status === 'plan' ? null : stages, planVer: null, kpis: [], archived: null, publishedAt: null, publishedUrl: '', oldCode: p.code };
    if (P.status !== 'plan' && !stages) stop(`${id} runs without a plan`); if (P.cur && !ts.some(t => t.id === p.cur)) stop(`${id} points at a step that is not there`);
    const say = (when, who, op, t, d) => o.log.push({ at: when, who, op, p: pid, t, d }); say(P.created, owner, 'create', null, { topic: P.topic, lead, due: P.due });
    for (const t of ts) {
      const tid = S0 + t.id, a = man(t.assignee), rv = t.k === 'accept' ? null : man(t.reviewer && t.reviewer !== a ? t.reviewer : judge(a)), h = (t.hist || []).map(x => ({ ...x, at: at(x.at) })), lastS = k => h.filter(x => x.s === k).at(-1), tm = Q.times(t), done = t.status === 'done'; let status = t.status, v = t.out ? t.out.rev + 1 : 0;
      if (!['new', 'doing', 'review', 'rework', 'done'].includes(status)) stop(`Unknown status in ${t.id}`);
      if (t.k === 'plan' && status === 'review') { status = 'doing'; v = t.rev; notes.push(`${id}: its plan was waiting for approval without dates; the department head sends it in again.`); }
      if (status === 'review' && v !== t.rev + 1) stop(`${t.id} waits for approval of a version that is not there`);
      const back = lastS('rework'), why = back ? t.comments.map(c => ({ ...c, at: at(c.at) })).find(c => c.at === back.at && c.who === back.who) : null, reason = txt(why && why.text, 1000).length >= 3 ? txt(why.text, 1000) : 'Yêu cầu sửa ở bản cũ, không ghi lý do.';
      const T = { id: tid, pid, stage: t.stage, k: t.k, need: R.needOf(t.k), title: txt(t.title, 220), name: t.k === 'plan' ? 'Lập kế hoạch và phân công' : t.k === 'accept' ? 'Nghiệm thu dự án' : tpl[t.stage].name, team: p.team, assignee: a, reviewer: rv, creator: man(t.creator), status, progress: done ? 100 : Math.min(90, Math.round(t.progress || 0)), rev: t.rev, ver: 1, est: typeof t.stage === 'number' ? tpl[t.stage].h : 2, criteria: '', desc: '', created: at(t.created), since: h.length ? h.at(-1).at : at(t.created), due: at(t.due), openAt: null, started: at(t.started), submitted: at(t.submitted), done: at(t.done), by: t.out ? a : null, workMs: shift ? 0 : tm.work, waitMs: shift ? 0 : tm.wait, out: t.out && v ? { rev: v - 1, at: at(t.out.at), url: '' } : null, checklist: t.checklist.map(c => ({ t: R.line(c.t, 120), must: true, ok: !!c.ok })), input: null, ...(done ? { old: 1 } : {}) };
      if (t.rev && ['rework', 'doing'].includes(status) && back) T.fb = { who: man(back.who), at: back.at, text: reason, v: t.rev };
      mem.add(a); if (rv) mem.add(rv); o.tasks.push(T); T.nc = t.comments.length;
      if (v) { const sid = `${tid}.${v}`; o.subs.push({ id: sid, t: tid, v, by: a, at: at(t.out.at), note: OLD }); const end = lastS('done');
        if (done) o.decisions.push({ sub: sid, who: man((end || {}).who || rv || a), decision: t.k === 'accept' ? 'accept' : 'approve', reason: '', at: T.done }); else if (status !== 'review' && back) o.decisions.push({ sub: sid, who: man(back.who), decision: 'rework', reason, at: back.at }); if (t.k === 'plan' && done) P.planVer = v; }
      else if (done) stop(`${t.id} is finished but was never handed in`);
      t.comments.forEach(c => o.comments.push({ t: tid, who: man(c.who), at: at(c.at), text: txt(c.text, 1000) || '…' }));
      let n = 0; h.forEach(x => { if (x.s === 'doing') say(x.at, man(x.who), 'start', tid, { again: n > 0 }); if (x.s === 'review') say(x.at, man(x.who), 'submit', tid, { v: ++n, note: '' }); if (x.s === 'rework') say(x.at, man(x.who), 'rework', tid, { v: n, reason: x === back ? reason : 'Xem trong Trao đổi' }); if (x.s === 'done') say(x.at, man(x.who), t.k === 'accept' ? 'accept' : 'approve', tid, t.k === 'accept' ? { note: '' } : { v: n }); });
    }
    o.projects.push(P); mem.forEach(m => o.members.push({ pid, person: m })); say(now, owner, 'import', null, { code: p.code, tasks: ts.length });
  }
  if (!o.projects.length) stop('Choose at least one project.'); o.log.sort((a, b) => a.at - b.at); o.people = [...people];
  const src = s.tasks.filter(t => ids.includes(t.pid)); o.count = { projects: o.projects.length, tasks: src.length, comments: src.reduce((a, t) => a + t.comments.length, 0), versions: o.subs.length, decisions: o.decisions.length, people: o.people.length, history: o.log.length }; o.notes = notes; return o;
}

const lit = v => v == null ? 'NULL' : typeof v === 'number' ? String(v) : `'${String(v).replaceAll("'", "''")}'`, js = v => lit(JSON.stringify(v)), SEQ = "(SELECT n FROM ops_meta WHERE k = 'seq')";
export function toSql(o) {
  const l = ['-- Projects taken over from the shared simulation, made by `npm run db -- v1`. INSERT only. Running it twice is refused by the primary keys.', '-- The staff list must exist first (open "Vận hành thật" once and create the administrator).', "UPDATE ops_meta SET n = n + 1 WHERE k = 'seq';"], add = (t, c, v) => l.push(`INSERT INTO ${t} (${c}) VALUES (${v.join(', ')});`);
  for (const p of o.projects) add('ops_projects', 'id, no, seq, data', [lit(p.id), '(SELECT coalesce(max(no), 0) + 1 FROM ops_projects)', SEQ, js(p)]);
  for (const { nc, ...t } of o.tasks) add('ops_tasks', 'id, no, seq, nc, data', [lit(t.id), '(SELECT coalesce(max(no), 0) + 1 FROM ops_tasks)', SEQ, nc, js(t)]);
  for (const m of o.members) add('ops_members', 'pid, person, at', [lit(m.pid), lit(m.person), lit(o.projects.find(p => p.id === m.pid).created)]);
  for (const s of o.subs) add('ops_subs', 'id, t, v, by, at, note', [lit(s.id), lit(s.t), s.v, lit(s.by), s.at, lit(s.note)]);
  for (const d of o.decisions) add('ops_decisions', 'sub, who, decision, reason, at', [lit(d.sub), lit(d.who), lit(d.decision), lit(d.reason), d.at]);
  for (const c of o.comments) add('ops_comments', 't, who, at, text', [lit(c.t), lit(c.who), c.at, lit(c.text)]);
  for (const g of o.log) add('ops_log', 'at, who, op, p, t, d', [g.at, lit(g.who), lit(g.op), lit(g.p), lit(g.t), js(g.d)]);
  return l.join('\n') + '\n';
}
/* after importing: count and link everything again from the database itself. Returns what does not match */
export function reconcile(db, o) {
  const n = (sql, ...a) => Object.values(db.prepare(sql).get(...a))[0], ids = JSON.stringify(o.projects.map(p => p.id)), P = 'IN (SELECT value FROM json_each(?))', T = `IN (SELECT id FROM ops_tasks WHERE pid ${P})`, bad = [], eq = (what, a, b) => { if (a !== b) bad.push(`${what}: ${a} expected, ${b} found`); };
  eq('projects', o.count.projects, n(`SELECT count(*) FROM ops_projects WHERE id ${P}`, ids)); eq('tasks', o.count.tasks, n(`SELECT count(*) FROM ops_tasks WHERE pid ${P}`, ids)); eq('comments', o.count.comments, n(`SELECT count(*) FROM ops_comments WHERE t ${T}`, ids)); eq('comments counted on tasks', o.count.comments, n(`SELECT coalesce(sum(nc), 0) FROM ops_tasks WHERE pid ${P}`, ids));
  eq('versions', o.count.versions, n(`SELECT count(*) FROM ops_subs WHERE t ${T}`, ids)); eq('decisions', o.count.decisions, n(`SELECT count(*) FROM ops_decisions WHERE sub IN (SELECT id FROM ops_subs WHERE t ${T})`, ids)); eq('members', o.members.length, n(`SELECT count(*) FROM ops_members WHERE pid ${P}`, ids)); eq('history', o.count.history, n(`SELECT count(*) FROM ops_log WHERE p ${P}`, ids));
  for (const p of o.projects) { const r = db.prepare('SELECT data FROM ops_projects WHERE id = ?').get(p.id); if (!r || r.data !== JSON.stringify(p)) bad.push(p.id + ' differs'); } return bad;
}
