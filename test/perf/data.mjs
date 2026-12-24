/* A made-up company of a given size on the new tables: 300 people, 26 departments, 100 projects, N tasks with their versions, decisions, comments and history. */
import { R, W } from '../office.mjs';
const ST7 = W.TPL.video.stages, HOUR = 36e5, DAY = 24 * HOUR; let s = 7; const rnd = () => (s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff, one = l => l[Math.floor(rnd() * l.length)];
const WORDS = 'Chuyến tàu đêm,Bếp phố cổ,Một ngày ở Huế,Căn nhà số 13,Lịch sử dòng game đua xe,Hành trình ẩm thực đường phố,Bí mật dưới lòng sông,Kỳ nghỉ hè của Mít,Nghề làm gốm,Đêm hội trăng rằm'.split(',');
export function rows(N, now = Date.now(), P = 100) {
  const o = { projects: [], tasks: [], members: new Set(), subs: [], decisions: [], comments: [], log: [] }, ST = ['review', 'doing', 'doing', 'new', 'rework', 'done', 'done', 'done', 'done', 'done'];
  for (let i = 0; i < P; i++) {
    const tm = W.TEAMS[i % W.TEAMS.length], mem = W.members(tm.id).map(p => p.id), id = 'pf' + i, status = i % 5 === 4 ? 'done' : 'run', created = now - (90 - i % 60) * DAY, n = Math.floor(N / P) + (i < N % P ? 1 : 0);
    const p = { id, topic: `${WORDS[i % 10]} · phần ${i + 1}`, tpl: 'video', team: tm.id, kind: 'flow', owner: tm.owner, lead: tm.lead, goal: 'Đạt 50.000 lượt xem trong 48 giờ, CTR từ 6%', brief: 'Kể chuyện gần gũi, hình ảnh thật.', priority: i % 7 ? 'normal' : 'high', status, stage: 2, created, due: now + (i % 30 - 5) * DAY, done: status === 'done' ? now - (i % 40) * DAY : null, cur: null, ver: 3, stages: null, planVer: 1, kpis: [{ id: 'k1', name: 'Lượt xem', unit: 'lượt', dir: 'min', target: 50000, dueAt: now, actual: null, source: '', measuredAt: null }], archived: null, publishedAt: null, publishedUrl: '' };
    o.members.add(id + '|' + p.owner).add(id + '|' + p.lead);
    for (let k = 0; k < n; k++) {
      const st = status === 'done' ? 'done' : one(ST), a = one(mem), r = a === tm.lead ? tm.owner : tm.lead, t0 = created + rnd() * 60 * DAY, rev = rnd() < .2 ? 1 : 0, sub = ['review', 'done', 'rework'].includes(st) ? t0 + 20 * HOUR : null, tid = `t${i}x${k}`, name = ST7[k % ST7.length].name;
      const t = { id: tid, pid: id, stage: k, k: ST7[k % ST7.length].k, need: 'text', title: `${name} · ${p.topic}`, name, team: tm.id, assignee: a, reviewer: r, creator: tm.lead, status: st, progress: st === 'done' || st === 'review' ? 100 : st === 'new' ? 0 : Math.round(rnd() * 80), rev, ver: 4, est: 4 + k % 12, criteria: 'Đủ nội dung, đúng giọng kênh', desc: '', created: Math.round(t0), since: Math.round(t0), due: Math.round(st === 'done' ? t0 + 30 * HOUR : now + (rnd() * 20 - 3) * DAY), openAt: null, started: Math.round(t0 + HOUR), submitted: sub && Math.round(sub), done: st === 'done' ? Math.round(Math.min(now - HOUR, t0 + 26 * HOUR)) : null, by: sub ? a : null, workMs: 19 * HOUR, waitMs: 6 * HOUR, out: sub ? { rev, at: Math.round(sub), url: '' } : null, checklist: ['Dựng thô', 'Âm thanh và nhạc', 'Phụ đề', 'Xuất file'].map(x => ({ t: x, must: true, ok: st !== 'new' })), input: null };
      if (!p.cur && st !== 'done') p.cur = tid; o.members.add(id + '|' + a); t.nc = k % 3; o.tasks.push(t); for (let c = 0; c < t.nc; c++) o.comments.push([tid, a, Math.round(t0 + c * HOUR), 'Xem lại giúp mình đoạn 00:12, nhạc hơi to']);
      if (sub) { o.subs.push([`${tid}.${rev + 1}`, tid, rev + 1, a, Math.round(sub), 'Đã sửa theo góp ý']); if (st !== 'review') o.decisions.push([`${tid}.${rev + 1}`, r, st === 'done' ? 'approve' : 'rework', st === 'done' ? '' : 'Mở bài hơi dài', Math.round(sub + 6 * HOUR)]); }
      for (const [op, d] of [['start', {}], ...(sub ? [['submit', { v: rev + 1, note: '' }]] : []), ...(st === 'done' ? [['approve', { v: rev + 1 }]] : [])]) o.log.push([Math.round(t0 + HOUR), op === 'approve' ? r : a, op, id, tid, JSON.stringify(d)]);
    }
    o.projects.push(p);
  }
  o.log.sort((x, y) => x[0] - y[0]); return o;
}
const lit = v => v == null ? 'NULL' : typeof v === 'number' ? String(v) : `'${String(v).replaceAll("'", "''")}'`;
export function* statements(o) {
  let i = 0; for (const p of o.projects) yield `INSERT INTO ops_projects (id, no, seq, data) VALUES (${lit(p.id)}, ${1000 + ++i}, ${1 + i}, ${lit(JSON.stringify(p))})`; let k = 0; for (const { nc, ...t } of o.tasks) yield `INSERT INTO ops_tasks (id, no, seq, nc, data) VALUES (${lit(t.id)}, ${20000 + ++k}, ${1 + Math.floor(k / 3)}, ${nc}, ${lit(JSON.stringify(t))})`;
  const many = function* (t, c, l) { for (let j = 0; j < l.length; j += 100) yield `INSERT INTO ${t} (${c}) VALUES ${l.slice(j, j + 100).map(r => '(' + r.map(lit).join(',') + ')').join(',')}`; };
  yield* many('ops_members', 'pid, person, at', [...o.members].map(x => [...x.split('|'), 1])); yield* many('ops_subs', 'id, t, v, by, at, note', o.subs); yield* many('ops_decisions', 'sub, who, decision, reason, at', o.decisions); yield* many('ops_comments', 't, who, at, text', o.comments); yield* many('ops_log', 'at, who, op, p, t, d', o.log);
  yield `UPDATE ops_meta SET n = ${2 + k} WHERE k = 'seq'`;
}
export const fill = (raw, N) => { raw.exec('BEGIN'); for (const q of statements(rows(N))) raw.exec(q); raw.exec('COMMIT'); };
