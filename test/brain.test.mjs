/* The thinking of the AI Agent centre (office-brain.js): what it understands, that its figures are the real ones, and that it never claims more than it has. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { at, loadCore, state, T10, task } from './helpers.mjs';

const G = loadCore('office-brain.js'), { W3S: W, W3SSel: SEL, Brain3S: B } = G, DAY = 864e5, day = B.dayNo;
const ctx = (S, o = {}) => ({ W, SEL, S, now: T10, mem: [], last: null, ...o }), quiet = () => state([], []);
const read = (g, last) => B.read(g, ctx(quiet(), { last })), solve = (g, o, S = quiet()) => { W.use(S); return B.solve(g, ctx(S, o)); }, lastOf = o => ({ u: o.u, cost: o.r.cost, end: o.r.end, why: o.r.why, lead: o.r.lead });

test('reads the number, the subject, the deadline, the money and the target out of plain words', () => {
  let u = read('Làm 6 video Gaming về Minecraft trong 5 ngày, ngân sách dưới 30 triệu');
  assert.deepEqual([u.kind, u.units[0], u.count, u.topic, u.due - day(T10), u.budget], ['make', 'gm', 6, 'Minecraft', 5, 30]);
  u = read('Sản xuất ba video ngắn về mèo trước 31/12, tối đa 1,5 tỷ, đạt 1 triệu lượt xem'); assert.deepEqual([u.count, u.fmt, u.topic, B.dayTxt(u.due), u.budget, u.kpi.views], [3, 'short', 'mèo', 'thứ Năm 31/12', 1500, 1e6]);
  u = read('Mỗi ngày 2 Shorts cho kênh Baby Zoo Kids Songs trong 1 tuần'); assert.deepEqual([u.ch, u.count], ['bz', 14]);
  u = read('3S Ads chạy chiến dịch Tết cho quán cà phê Mộc, ngân sách 60 triệu, ROAS từ 4'); assert.deepEqual([u.units[0], u.topic, u.budget, u.kpi.roas], ['ads', 'cà phê Mộc', 60, 4]);
  u = read('lam 3 video game trong 2 tuan'); assert.deepEqual([u.units[0], u.count, u.due - day(T10)], ['gm', 3, 14]); /* typed without accents */
});
test('words that look alike are kept apart: trẻ is not trễ, năm 2026 is not five, a number inside a title is not an order', () => {
  let u = read('Làm video cho trẻ em về con chó đang chạy'); assert.deepEqual([u.kind, u.units[0]], ['make', 'kid']);
  assert.equal(read('Lên kế hoạch video tổng kết năm 2026 cho nhóm Gaming').free, 1);
  u = read('Làm video “100 ngày sinh tồn, 7 video cũ”'); assert.deepEqual([u.topic, u.free], ['100 ngày sinh tồn, 7 video cũ', 1]); assert.equal(u.soft, 1);
  assert.equal(read('3S Academy tuyển 200 học viên trước Tết').kpi.students, 200); assert.equal(read('3S Academy tuyển 200 học viên trước Tết').kind, 'make'); assert.equal(read('Tuyển 2 editor cho Gaming').kind, 'hire');
});
test('questions are told apart from work to be done', () => {
  for (const [g, k] of [['Việc nào đang trễ?', 'late'], ['Xử lý các việc đang trễ', 'rescue'], ['Ai đang bận nhất?', 'load'], ['Nhóm nào rảnh?', 'load'], ['Kênh nào còn trống lịch đăng?', 'calendar'], ['So sánh kênh Gaming và Kinh dị', 'compare'], ['Tình hình kênh Gaming thế nào?', 'status'], ['Lập mục tiêu quý cho toàn tập đoàn', 'group'], ['Cắt giảm chi phí', 'save'], ['abc xyz', 'unclear'], ['Vì sao?', 'unclear']]) assert.equal(read(g).kind, k, g);
});
test('a plan that fits says so, and everything in it keeps to the request', () => {
  const o = solve('Làm 3 video Shorts về mèo trong 1 tuần, dưới 8 triệu'); assert.equal(o.r.verdict, 'ok'); assert.ok(o.x.cost.total <= 8); assert.ok(o.x.slots.last <= o.u.due); assert.equal(o.x.slots.at.length, 3);
  assert.match(o.text, /Làm được: 3 video ngắn về mèo/); assert.deepEqual([o.r.project.team, o.r.project.channel], ['sho', 'fp']); assert.ok(o.x.ideas.slice(0, 3).every(i => /mèo/i.test(i.t)), 'every idea is about the subject');
});
test('when it does not fit it tries again, and in the end says openly what is missing and what the choices are', () => {
  const o = solve('Làm 6 video Gaming về Minecraft trong 5 ngày, ngân sách dưới 30 triệu'); assert.ok(o.rounds >= 2); assert.equal(o.r.verdict, 'part'); assert.ok(o.x.cost.total <= 30); assert.equal(o.r.list.find(x => x.k === 'time').ok, false);
  assert.match(o.r.head, /Chưa đạt đủ yêu cầu: thời hạn/); assert.ok(o.r.ask.length); assert.ok(o.r.opts.some(x => /^Lùi hạn đến/.test(x)));
  /* each offered choice really works when it is taken */
  for (const pick of o.r.opts) { const n = solve(pick, { last: lastOf(o) }); assert.equal(n.r.verdict, 'ok', pick + ' → ' + n.r.head); assert.equal(n.u.topic, 'Minecraft'); }
});
test('fewer videos only as the last resort, and never silently', () => {
  const o = solve('Làm 8 video Gaming trong 2 tháng, ngân sách 20 triệu'); assert.ok(o.x.opt.count < 8 && o.x.opt.save > 0); assert.equal(o.r.verdict, 'part'); assert.match(o.r.head, /số lượng 5 video \(cần 8 video\)/); assert.match(o.r.ask.join(), /Muốn giữ đủ 8 video/);
});
test('people are chosen by what is on their desk, and a stuck role borrows from a team with time', () => {
  const S = state(['gm-1', 'gm-4', 'gm-9'].flatMap((who, k) => [0, 1, 2].map(i => task({ assignee: who, need: who === 'gm-4' ? 6 : 30, due: at(17, 0, 9), status: 'doing', progress: 0 }))), undefined), o = solve('Làm 2 video Gaming trong 1 tháng', {}, S);
  assert.equal(o.x.sched.items[0].steps[0].who, 'gm-4', 'the one with the least work starts'); const b = solve('Làm 4 video Shorts Gaming trong 5 ngày', {}, S); assert.ok(b.x.log.some(l => /mượn thêm/.test(l.say)), b.x.log.map(l => l.say).join()); assert.ok(b.x.sched.lent.every(id => W.PERSON[id].team !== 'gm' && W.PERSON[id].role === 'bt'));
});
test('late work, busy people and results are counted from the records, not invented', () => {
  const S = state([task({ due: at(9), status: 'doing', assignee: 'gm-2' }), task({ due: at(8), status: 'review', assignee: 'gm-3' }), task({ due: at(18), status: 'doing', assignee: 'gm-5', need: 50, progress: 0 }), task({ due: at(9), status: 'done', done: at(8), assignee: 'gm-6' })]), late = solve('Việc nào đang trễ?', {}, S);
  assert.equal(late.x.over.length, 2); assert.match(late.r.head, /Có 2 việc quá hạn, nhiều nhất ở Gaming/); assert.match(late.r.next.join(), /1 việc trễ chỉ vì chờ duyệt/);
  const busy = solve('Ai đang bận nhất?', {}, S); assert.equal(busy.x.hi[0].p.id, 'gm-5'); assert.match(busy.r.head, /50 giờ/);
});
test('sorting out late work moves it only to somebody of the same trade with less to do, and changes nothing by itself', () => {
  const S = state([1, 2, 3, 4].map(i => task({ due: at(9, 0, i > 2 ? 0 : -1), status: 'doing', assignee: 'gm-2', need: 12, progress: 0 }))), before = JSON.stringify(S), o = solve('Xử lý các việc đang trễ', {}, S);
  assert.ok(o.x.moves.length >= 2); for (const m of o.x.moves) { assert.equal(m.to.role, 'edit'); assert.notEqual(m.to.id, 'gm-2'); } assert.equal(JSON.stringify(S), before); assert.match(o.r.next.join(), /không tự sửa việc/);
  const lead = solve('Xử lý các việc đang trễ', {}, state([task({ due: at(9), status: 'doing', assignee: 'gm-0' })])); assert.equal(lead.x.moves.length, 0); assert.ok(lead.plan.tasks.every(t => t.lines.length), 'late work held by a head of team has nobody to go to, and the answer says so'); assert.doesNotMatch(lead.text, /undefined|NaN/);
});
test('a short second message builds on the first: fewer, cheaper, faster, another team, why', () => {
  const a = solve('Làm 4 video Gaming về Minecraft trong 1 tháng, ngân sách 60 triệu'), L = { last: lastOf(a) }; assert.equal(a.r.verdict, 'ok');
  assert.deepEqual((u => [u.count, u.topic, u.budget])(solve('rút còn 2 video', L).u), [2, 'Minecraft', 60]); assert.equal(solve('thêm 2 video', L).u.count, 6);
  const c = solve('rẻ hơn', L); assert.ok(c.u.budget < a.r.cost && c.x.cost.total <= c.u.budget); assert.match(c.r.assume.join(), /giảm 25%/); assert.ok(solve('nhanh hơn', L).u.due < a.r.end);
  const k = solve('thế còn kênh Kinh dị?', L); assert.deepEqual([k.u.units[0], k.u.count, k.u.topic], ['kd', 4, 'Minecraft']);
  const w = solve('Vì sao chọn phương án này?', L); assert.equal(w.u.kind, 'why'); assert.match(w.text, /điểm: đúng đề tài bạn nêu/);
  assert.equal(solve('Làm 2 video thiếu nhi về màu sắc', L).u.budget, null, 'a new goal starts clean');
});
test('what a team ran into last time is tried at once the next time', () => {
  const a = solve('Làm 4 video Gaming trong 1 tháng, ngân sách 30 triệu'); assert.ok(a.x.opt.save > 0); const mem = [B.remember(a.u, a.x, a.r, ctx(quiet()))], b = solve('Làm 5 video Gaming trong 1 tháng, ngân sách 35 triệu', { mem });
  assert.match(b.x.hint, /Nhớ lần trước Gaming vượt ngân sách/); assert.ok(b.x.opt.save > 0); assert.equal(solve('Làm 2 video Gaming trong 1 tháng, ngân sách 90 triệu', { mem }).x.hint, '', 'no reminder when there is no such trouble');
});
test('publishing days respect the channel: never in the past, before the video is ready, or within three hours of another', () => {
  const o = solve('Làm 5 video Shorts về mèo trong 2 tuần'), s = o.x.slots; const r = o.x.sched.items.map(i => i.ready).sort((a, b) => a - b);
  s.at.forEach((a, i) => { assert.ok(a > T10); assert.ok(day(a) >= r[i]); s.at.forEach((b, j) => j > i && assert.ok(Math.abs(a - b) >= 3 * 36e5)); });
});
test('a brand-new company without a single record gets answers too, without made-up figures', () => {
  for (const g of ['Làm 3 video về mèo trong 1 tuần', 'Việc nào đang trễ?', 'So sánh kênh Gaming và Kinh dị', 'Lập mục tiêu quý cho toàn tập đoàn', 'Cắt giảm chi phí', 'Tình hình công ty', 'Xử lý việc trễ', 'Tuyển 2 editor cho Gaming', 'Kênh nào còn trống lịch đăng?']) { const o = solve(g); assert.doesNotMatch(o.text + o.plan.tasks.map(t => t.found + t.lines).join(), /undefined|NaN|null|Infinity/, g); }
  assert.match(solve('So sánh kênh Gaming và Kinh dị').text, /KPI chưa đo/);
});
test('five hundred requests put together at random: no crash, no holes in the text, no claim that is not true', () => {
  const r = W.rng(7), pick = a => a[Math.floor(r() * a.length)]; let S = W.init(), last = null, seen = new Set();
  const parts = [['Làm', 'Lên kế hoạch', '', 'Tuần này đăng'], ['3', 'hai', '10', '1', '25', '', '60'], ['video', 'Shorts', 'khóa học', 'chiến dịch', 'công cụ', 'sự kiện'], ['về mèo', 'chủ đề "Đêm 30, 7 ngày không ngủ"', '', 'giới thiệu sữa hạt'], ['cho kênh Gaming', 'cho nhóm Kinh dị', '', '3S Ads', 'phòng Marketing'], ['trong 5 ngày', '', 'trước Tết', 'trong 1 ngày', 'cuối năm'], ['ngân sách 20 triệu', 'dưới 5 triệu', '', 'ngân sách 30', 'đạt 1 triệu lượt xem', 'tăng 20% lượt xem']], next = ['rẻ hơn', 'nhanh hơn', 'rút còn 1 video', 'vì sao?', 'giảm 50% chi phí', 'thế còn kênh Kinh dị?', 'cho 3S Studio làm'];
  for (let i = 0; i < 500; i++) { const f = last && r() < .3, g = f ? pick(next) : parts.map(pick).filter(Boolean).join(' '), o = B.solve(g, ctx(S, { now: S.clock, last: f ? last : null })), u = o.u, x = o.x; seen.add(o.r.verdict);
    assert.doesNotMatch(o.text + o.r.why + o.plan.tasks.map(t => t.found + t.lines + t.task).join() + B.follow(u, o.r, ctx(S)), /undefined|NaN|null|Infinity|\[object|\{T\}|\{t\}/, g); assert.ok(o.plan.tasks.every(t => t.lines.length && W.PERSON[t.who]), g);
    if (u.kind === 'make') { x.sched.items.forEach(it => it.steps.reduce((p, s) => { assert.ok(s.d0 >= p && s.d1 >= s.d0 && (s.d1 + 4) % 7 !== 0, g); return s.d1; }, 0)); if (o.r.verdict === 'ok') assert.ok(x.opt.count >= u.count && (u.budget == null || x.cost.total <= u.budget) && (u.soft || (x.slots ? x.slots.last : x.sched.end) <= u.due), g); }
    if (!['why', 'unclear'].includes(u.kind)) last = lastOf(o); }
  assert.ok(seen.has('ok') && seen.has('part'));
});
