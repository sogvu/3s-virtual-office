/* A trial area with work in every state, built by the real rules: plan waiting, version 2 under review, a report waiting for its 48 hours, a finished project, a quick job, long names. */
import { desk, loadCore, T10 } from '../helpers.mjs';
export function trial() {
  const G = loadCore('work-rules.js'), db = desk(G, T10 - 12 * 864e5), DAY = 864e5, HOUR = 36e5;
  const make = (topic, o = {}) => { const r = db.run({ op: 'create', who: 'gd', team: 'gm', topic, days: 14, brief: 'Kể chuyện chậm, nhạc nền nhẹ, không dùng hình có bản quyền.', ...o }); if (!r.ok) throw new Error(r.error); return r.p.id; };
  const pub = id => { db.ok(id, { url: 'https://youtube.example.com/watch?v=' + id, at: db.now }); };
  const done = make('Mẹo leo rank nhanh cho người mới'); db.ok(done); for (let i = 0; i < 5; i++) { db.now += HOUR; db.ok(done); } pub(done); db.now += 2 * DAY + HOUR; { const [a, b] = db.p.get(done).kpis; db.ok(done, { values: { [a.id]: 52000, [b.id]: 5.4 }, source: 'YouTube Studio' }); } db.ok(done, { text: 'Nhận đủ thành phẩm, CTR cần cải thiện.' });
  const wait48 = make('Tin game tuần: bom tấn tháng 12'); db.ok(wait48); for (let i = 0; i < 5; i++) { db.now += HOUR; db.ok(wait48); } db.now = T10 - 5 * HOUR; pub(wait48); db.do('start', db.cur(wait48).assignee, db.cur(wait48));
  db.now = T10 - DAY; const v2 = make('Một ngày ở Huế: hành trình khám phá ẩm thực đường phố và những câu chuyện chưa kể bên dòng sông Hương'); db.ok(v2); db.ok(v2); db.ok(v2); db.now += HOUR; let h = db.hand(v2, { text: 'Bản dựng đầu\nNhạc nền đầy đủ\nDài 8 phút' }); db.now += HOUR; db.do('rework', h.t.reviewer, h.t, { sub: h.sub.id, note: 'Ở 00:12 giảm nhạc nền để nghe rõ lời dẫn, phần giữa cắt bớt 20 giây.' }); db.now += HOUR; db.hand(v2, { text: 'Bản dựng đầu\nNhạc nền giảm ở 00:12\nDài 7 phút 40 giây', note: 'Giảm nhạc nền ở 00:12, cắt 20 giây' });
  const plan = make('Chuyến tàu đêm'); db.now = T10 - 2 * HOUR; db.do('start', 'gm-0', db.cur(plan));
  const plan2 = make('Căn nhà số 13 cuối hẻm', { team: 'kd' }); db.hand(plan2);
  const q = db.run({ op: 'quick', who: 'gm-0', team: 'gm', topic: 'Sửa tiêu đề video trước 16 giờ', assignee: 'gm-2', due: T10 + 6 * HOUR, criteria: 'Dưới 60 ký tự, có từ khóa chính', desc: 'Tiêu đề hiện tại quá dài trên điện thoại.' }); db.do('start', 'gm-2', q.add);
  db.now = T10; const no = (l, f, n) => l.forEach((x, i) => { x.no = i + 1; x.code = f + String(i + 1).padStart(n, '0'); }), p = [...db.p.values()], t = [...db.t.values()], log = db.log.map((l, i) => ({ id: i + 1, ...l })); no(p, 'DA-', 3); no(t, 'CV-', 4); db.c.forEach(c => { const x = db.t.get(c.t); x.nc = (x.nc || 0) + 1; });
  return { data: { v: 1, at: T10, rev: 5, off: 0, n: { p: p.length, t: t.length, k: 99, l: log.length }, p, t, s: [...db.s.values()], c: db.c, log, req: [] }, ids: { done, wait48, v2, plan, plan2, quick: q.p.id }, task: id => db.cur(id).id };
}
/* the clock of the trial area is moved so that "now" is 10:00 on 23/12/2026 whatever day the test runs */
export const plantTrial = (tr, me) => `if(location.protocol!=='about:'){localStorage.setItem('3s-work-space','trial');if(!localStorage.getItem('3s-work-trial')){localStorage.setItem('3s-work-trial',${JSON.stringify(JSON.stringify(tr.data)).replace('\\"off\\":0', '\\"off\\":__OFF__').replace('__OFF__', '"+(' + T10 + '-Date.now())+"')});localStorage.setItem('3s-trial-me',${JSON.stringify(me)})}}`;
