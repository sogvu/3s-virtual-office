/* Made-up company data for the interface tests. Clock stopped at 10:00 on 23/12/2026, Vietnam time; nothing runs by itself. */
import { loadCore, at, T10 } from '../helpers.mjs';
export { at, T10 };
export const KEY = loadCore().W3S.KEY;
export function company() {
  const { W3S: W } = loadCore(), S = W.S, by = {};
  Object.assign(S, { projects: [], tasks: [], feed: [], seq: { p: 0, t: 0, f: 0 }, clock: T10, nextProj: 9e15, me: 'gm-0' }); S.auto = { on: false, speed: 1, mine: false };
  const proj = (topic, team, o = {}) => { S.clock = o.created || at(8, 0, -2); const p = W.createProject({ team, topic, days: 6, manual: true, owner: 'gd' }); S.tasks.pop(); S.seq.t--; Object.assign(p, { status: 'run', stage: 2, ...o }); S.clock = T10; return p; };
  const task = (p, name, o) => { const st = W.stagesOf(p), i = st.findIndex(s => s.k === o.k), id = 't' + (++S.seq.t);
    const t = { id, code: 'CV-' + String(S.seq.t).padStart(4, '0'), pid: p.id, stage: i, title: st[i].name + ' · ' + p.topic, team: p.team, assignee: p.team + '-3', reviewer: p.lead, creator: p.lead, status: 'new', progress: 0, rev: 0, need: 9, created: at(8, 0, -1), due: at(17), next: 9e15, started: null, submitted: null, done: null, out: null, comments: [], hist: [{ at: at(8, 0, -1), who: p.lead, s: 'new' }],
      checklist: ['Dựng thô', 'Âm thanh & nhạc', 'Phụ đề', 'Xuất file 1080p'].map(x => ({ t: x, ok: ['review', 'done'].includes(o.status) })), ...o };
    if (o.submitted) { t.out = { rev: t.rev, seed: 7, at: o.submitted }; t.progress = 100; t.hist.push({ at: Math.max(t.created, o.submitted - 36e5), who: t.assignee, s: 'doing' }, { at: o.submitted, who: t.assignee, s: 'review' }); if (o.done) t.hist.push({ at: o.done, who: t.reviewer, s: 'done' }); }
    S.tasks.push(t); p.cur = id; by[name] = t; return t; };
  return { W, S, by, proj, task };
}
/* the example of test case A1.1, seen by the lead of the Gaming team */
export function a11() {
  const c = company(), { proj, task, S } = c;
  const dem = proj('Chuyến tàu đêm', 'gm'), bep = proj('Bếp phố cổ', 'gm'), hue = proj('Một ngày ở Huế: hành trình khám phá ẩm thực đường phố và những câu chuyện chưa kể bên dòng sông Hương', 'gm');
  task(dem, 'late', { k: 'edit', status: 'review', assignee: 'gm-3', rev: 1, due: at(9, 25), submitted: at(9) });
  task(bep, 'mine', { k: 'script', status: 'doing', assignee: 'gm-0', reviewer: 'gd', creator: 'gd', due: at(14), checklist: [{ t: 'Mở bài', ok: true }, { t: 'Thân bài', ok: false }, { t: 'Kết & CTA', ok: false }] });
  task(hue, 'review', { k: 'thumb', status: 'review', assignee: 'gm-4', due: at(16, 30), submitted: at(9, 30) });
  const p4 = proj('Lịch sử dòng game đua xe', 'gm'); task(p4, 'sent', { k: 'script', status: 'review', assignee: 'gm-0', reviewer: 'gd', creator: 'gd', due: at(18), submitted: at(9, 40) });
  const p5 = proj('Căn nhà số 13 cuối hẻm', 'kd'), rw = task(p5, 'rework', { k: 'edit', status: 'rework', assignee: 'kd-3', rev: 1, due: at(17, 0, 1), submitted: at(8, 30) });
  rw.hist.push({ at: at(9), who: 'kd-0', s: 'rework' }); rw.comments.push({ at: at(9), who: 'kd-0', text: 'Ở 00:12 giảm nhạc nền để nghe rõ lời dẫn' }); rw.progress = 55;
  S.me = 'gm-0'; return c;
}
/* script that plants a state before the page starts */
export const plant = (S, extra = {}) => `if(!localStorage.getItem('planted')){localStorage.setItem('planted','1');localStorage.setItem(${JSON.stringify(KEY)},${JSON.stringify(JSON.stringify(S))});localStorage.setItem('3s-work-me',${JSON.stringify(S.me)});${Object.entries(extra).map(([k, v]) => `localStorage.setItem(${JSON.stringify(k)},${JSON.stringify(v)});`).join('')}}`;
