/* The business rules on their own: full YouTube flow (A3.1), refusals (B2.1), one decision per version (B2.2), honest results. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { desk as makeDesk, loadCore, T10 } from './helpers.mjs';

const G = loadCore('work-rules.js'), R = G.W3SRules, W = G.W3S, HOUR = 36e5, DAY = 24 * HOUR, desk = at => makeDesk(G, at);
const video = db => { const r = db.run({ op: 'create', who: 'gd', team: 'gm', topic: 'Chuyến tàu đêm', days: 14 }); assert.ok(r.ok, r.error); return r.p.id; };

test('A3.1 the whole YouTube flow: plan, steps, v1 sent back, v2 approved once, publish, wait 48 h, measure, accept once', () => {
  const db = desk(), id = video(db); db.ok(id);
  const p = () => db.p.get(id); assert.equal(p().status, 'run'); assert.deepEqual(p().stages.map(s => s.k), ['idea', 'script', 'edit', 'thumb', 'seo', 'publish', 'report48']);
  db.ok(id); db.ok(id); /* idea, script */
  const v1 = db.hand(id), edit = v1.t; assert.equal(edit.k, 'edit'); const back = db.do('rework', edit.reviewer, edit, { sub: v1.sub.id, note: 'Ở 00:12 giảm nhạc nền để nghe rõ lời dẫn' }); assert.ok(back.ok);
  assert.equal(p().cur, edit.id); assert.equal(db.t.get(edit.id).fb.text, 'Ở 00:12 giảm nhạc nền để nghe rõ lời dẫn');
  assert.equal(db.do('approve', edit.reviewer, edit, { sub: v1.sub.id }).error, 'stale_sub');
  const v2 = db.hand(id, { note: 'Đã giảm nhạc ở 00:12' }); assert.equal(v2.sub.v, 2); const n = db.t.size, cmd = { op: 'approve', who: edit.reviewer, t: edit.id, ver: v2.t.ver, sub: v2.sub.id };
  assert.ok(db.run(cmd).ok); assert.equal(db.t.size, n + 1); assert.equal(db.run(cmd).error, 'conflict'); assert.equal(db.do('approve', edit.reviewer, edit, { sub: v2.sub.id }).error, 'stale_sub'); assert.equal(db.t.size, n + 1);
  assert.equal(db.s.get(v1.sub.id).reason, 'Ở 00:12 giảm nhạc nền để nghe rõ lời dẫn'); assert.equal(db.s.get(v1.sub.id).url, 'https://drive.example.com/v1'); assert.equal(db.s.get(v2.sub.id).decision, 'approve');
  const thumb = db.cur(id); assert.equal(thumb.k, 'thumb'); assert.deepEqual([thumb.input.v, thumb.input.url], [2, 'https://drive.example.com/v2']);
  db.ok(id); db.ok(id); /* thumbnail, SEO */
  const aired = db.now - HOUR; db.ok(id, { url: 'https://youtube.example.com/watch?v=1', at: aired }); const rep = db.cur(id); assert.equal(rep.k, 'report48'); assert.equal(rep.openAt, aired + 48 * HOUR); assert.equal(p().kpis[0].dueAt, aired + 48 * HOUR);
  const [views, ctr] = p().kpis; assert.equal(db.hand(id, { values: { [views.id]: 1 }, source: 'YouTube Studio' }).r.error, 'too_early');
  db.now = aired + 49 * HOUR; assert.equal(db.hand(id, { text: '' }).r.error, 'need_measure'); assert.equal(db.hand(id, { values: { [views.id]: 52000 } }).r.error, 'need_source');
  db.ok(id, { values: { [views.id]: 52000, [ctr.id]: '5,4' }, source: 'YouTube Studio' }); const S = G.W3SSel, st = p().kpis.map(k => S.metricState(k, db.now)); assert.deepEqual(st, ['hit', 'miss']);
  assert.equal(p().status, 'accept'); const acc = db.cur(id); assert.equal(acc.assignee, 'gd'); assert.equal(acc.reviewer, null); db.ok(id, { text: 'Đạt lượt xem, CTR cần cải thiện' }); assert.equal(p().status, 'done'); assert.equal(p().cur, null); assert.equal(p().result, undefined);
  assert.equal(db.do('submit', 'gd', acc, { text: 'lần hai' }).error, 'bad_state'); assert.equal([...db.t.values()].filter(t => t.k === 'accept').length, 1);
  assert.equal(new Set([...db.t.values()].map(t => t.pid + '/' + t.stage)).size, db.t.size); assert.ok(db.log.every(l => R.say(l, 'việc', 'dự án', { nm: W.nm, esc: W.esc, date: String })));
});

test('B2.1 every wrong move is refused and changes nothing', () => {
  const db = desk(), id = video(db), t = db.cur(id), snap = () => JSON.stringify([[...db.p], [...db.t], [...db.s]]), no = (op, who, o, e) => { const s = snap(), r = db.do(op, who, t, o); assert.equal(r.error, e, op + ' by ' + who); assert.equal(snap(), s); };
  no('start', 'gm-1', {}, 'forbidden'); no('start', 'ct', {}, 'forbidden'); no('submit', 'gm-0', { items: [] }, 'bad_state'); no('check', 'gm-0', { i: 0, ok: true }, 'bad_state');
  db.do('start', 'gm-0', t); no('check', 'gm-0', { i: 2, ok: true }, 'bad_order'); no('submit', 'gm-0', { items: [] }, 'need_checklist'); db.ticks(t); no('submit', 'gm-0', { items: [] }, 'need_plan'); no('check', 'gm-0', { i: 0, ok: false }, 'bad_order');
  const h = db.hand(id); no('rework', 'gd', { sub: h.sub.id, note: '  ' }, 'need_reason'); no('approve', 'ct', { sub: h.sub.id }, 'forbidden'); no('approve', 'gm-0', { sub: h.sub.id }, 'forbidden'); no('approve', 'gd', { sub: 'khac.1' }, 'stale_sub');
  assert.equal(db.run({ op: 'approve', who: 'gd', t: t.id, ver: 1, sub: h.sub.id }).error, 'conflict'); assert.equal(db.run({ op: 'xoa', who: 'gd', t: t.id }).error, 'bad_op');
});

test('content rules: HTTPS links only, change note on a resubmission, no self-review', () => {
  assert.equal(R.link('http://a.com/x'), null); assert.equal(R.link('javascript:alert(1)'), null); assert.equal(R.link('https://user:pass@a.com'), null); assert.equal(R.link('https://a.com/x'), 'https://a.com/x'); assert.equal(R.link(''), '');
  const db = desk(), id = video(db); db.ok(id); db.ok(id); db.ok(id); const t = db.cur(id);
  assert.equal(db.hand(id, { url: '' }).r.error, 'need_link'); assert.equal(db.hand(id, { url: 'ftp://x.y/z' }).r.error, 'bad_url'); const h = db.hand(id); db.do('rework', h.t.reviewer, t, { sub: h.sub.id, note: 'Chậm nhịp' }); assert.equal(db.hand(id, { note: '' }).r.error, 'need_change_note');
  assert.equal(db.do('reviewer', 'gm-0', t, { to: t.assignee, why: 'bận họp' }).error, 'self_review');
});

test('a plan needs people, a reviewer other than the doer, and deadlines in order; late steps only warn', () => {
  const db = desk(), id = video(db), p = db.p.get(id), c = db.ctx({ p: id }), items = R.draftPlan(p, c), bad = f => { const l = structuredClone(items); f(l); return R.readPlan(l, c).error; };
  assert.ok(R.readPlan(items, c).items); assert.equal(bad(l => { l[1].assignee = ''; }), 'bad_plan'); assert.equal(bad(l => { l[1].reviewer = l[1].assignee; }), 'self_review'); assert.equal(bad(l => { l[2].due = l[1].due - 1; }), 'plan_order'); assert.equal(bad(l => { l[0].assignee = 'nguoi-la'; }), 'bad_person'); assert.equal(bad(l => { l[0].due = c.now - 1; }), 'bad_due');
  const l = structuredClone(items); l.forEach(x => { x.criteria = 'Đủ nội dung'; }); assert.deepEqual(R.planWarnings(p, l), []); l[6].due = p.due + DAY; assert.equal(R.planWarnings(p, l).length, 1);
  for (let d = 2; d < 40; d++) { const q = { ...p, due: R.evening(db.now + d * DAY) }; assert.equal(R.readPlan(R.draftPlan(q, c), c).error, undefined, d + ' days'); }
});

test('changing the person, reviewer or deadline keeps the old value and the reason', () => {
  const db = desk(), id = video(db); db.ok(id); const t = db.cur(id), old = t.due; db.do('start', t.assignee, t);
  assert.equal(db.do('due', 'gm-0', t, { due: old + DAY, why: '' }).error, 'need_reason'); assert.equal(db.do('due', t.assignee, t, { due: old + DAY, why: 'thêm cảnh' }).error, 'forbidden'); assert.ok(db.do('due', 'gm-0', t, { due: old + DAY, why: 'Khách thêm cảnh' }).ok);
  assert.deepEqual(db.log.at(-1).d, { from: old, to: old + DAY, why: 'Khách thêm cảnh' }); const to = t.assignee === 'gm-5' ? 'gm-6' : 'gm-5'; assert.ok(db.do('assign', 'gm-0', t, { to, why: 'Nghỉ phép' }).ok); assert.equal(db.t.get(t.id).status, 'new'); assert.equal(db.log.at(-1).d.from, t.assignee); assert.deepEqual(db.log.at(-1).to.sort(), [to, t.assignee].sort());
});

test('a quick job is one step: assigned, submitted, approved, finished', () => {
  const db = desk(), r = db.run({ op: 'quick', who: 'gm-0', team: 'gm', topic: 'Sửa tiêu đề video trước 16 giờ', assignee: 'gm-2', due: db.now + 6 * HOUR }); assert.ok(r.ok, r.error); assert.equal(db.run({ op: 'quick', who: 'gm-2', team: 'gm', topic: 'x', assignee: 'gm-3', due: db.now + HOUR }).error, 'forbidden'); assert.equal(db.run({ op: 'quick', who: 'gm-0', team: 'th', topic: 'x', assignee: 'th-2', due: db.now + HOUR }).error, 'forbidden');
  db.ok(r.p.id, { text: 'Tiêu đề mới' }); assert.equal(db.p.get(r.p.id).status, 'done'); assert.equal(db.t.size, 1);
});

test('a paused project stands still, an archived one is read-only, and both can come back', () => {
  const db = desk(), r = db.run({ op: 'quick', who: 'gd', team: 'gm', topic: 'Việc nhỏ', assignee: 'gm-2', due: db.now + DAY }), id = r.p.id, P = (op, o) => db.run({ op, who: 'gd', p: id, ver: db.p.get(id).ver, ...o });
  assert.ok(P('pause', { on: true, why: 'Chờ khách' }).ok); assert.equal(db.do('start', 'gm-2', r.add).error, 'paused'); assert.ok(P('pause', { on: false, why: 'Khách đã chốt' }).ok); assert.equal(P('archive', { on: true }).error, 'bad_state'); db.ok(id, { text: 'xong' }); assert.ok(P('archive', { on: true }).ok); assert.equal(db.run({ op: 'comment', who: 'gd', t: r.add.id, text: 'a' }).error, 'archived'); assert.ok(P('archive', { on: false }).ok);
});

test('work and waiting time add up from the real moments', () => {
  const db = desk(), r = db.run({ op: 'quick', who: 'gm-0', team: 'gm', topic: 'Đo giờ', assignee: 'gm-2', due: db.now + DAY }), t = r.add; db.do('start', 'gm-2', t); db.now += 2 * HOUR; const h = db.hand(r.p.id, { text: 'v1' }); db.now += HOUR; db.do('rework', 'gm-0', t, { sub: h.sub.id, note: 'Thiếu nguồn' }); db.now += HOUR; db.do('start', 'gm-2', t); db.now += HOUR; const h2 = db.hand(r.p.id, { text: 'v2' }); db.now += HOUR / 2; db.do('approve', 'gm-0', t, { sub: h2.sub.id });
  const x = db.t.get(t.id); assert.equal(x.workMs, 3 * HOUR); assert.equal(x.waitMs, 1.5 * HOUR); assert.equal(x.rev, 1);
});
