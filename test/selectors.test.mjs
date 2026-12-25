/* Hôm nay (A1.1, A1.2), the shared filter (A2.1, A2.2) and the figures. Fixed clock, made-up tasks. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { load, loadCore, state, task, at, T10 } from './helpers.mjs';

const Q = load('work-selectors.js').W3SSel, ids = l => l.map(x => (x.t || x).id);
const ctxOf = (S, me, now = T10) => ({ me, now, projOf: id => S.projects.find(p => p.id === id), stageName: t => t.title.split(' · ')[0], nm: id => ({ 'gm-0': 'Hoàng Đức', 'gm-1': 'Lan', 'gm-2': 'Nam', gd: 'Gia Huy', ct: 'Minh Khôi' })[id] || id || '', teamName: id => ({ gm: 'Gaming', th: 'Tổng hợp' })[id] || id });

test('A1.1 the example of the spec: need 3, review 2, late 1, waiting 1, and the late one comes first', () => {
  const rvLate = task({ assignee: 'gm-1', status: 'review', due: at(9, 25), submitted: at(8, 30) }), rv = task({ assignee: 'gm-2', status: 'review', due: at(16, 30), submitted: at(9) }),
    mine = task({ assignee: 'gm-0', reviewer: 'gd', status: 'doing', due: at(14) }), sent = task({ assignee: 'gm-0', reviewer: 'gd', creator: 'gd', status: 'review', due: at(17), submitted: at(9) });
  const r = Q.selectToday(state([mine, rv, sent, rvLate]), 'gm-0', T10);
  assert.deepEqual(r.n, { need: 3, mine: 1, review: 2, late: 1, waiting: 1 });
  assert.deepEqual(ids(r.need), [rvLate.id, mine.id, rv.id]);
  assert.equal(r.need[0].act, 'review');
  assert.deepEqual(ids(r.waiting), [sent.id]);
});

test('A1.2 exactly at the deadline is not late, one millisecond later it is', () => {
  const S = state([task({ assignee: 'gm-1', due: T10 })]);
  assert.equal(Q.selectToday(S, 'gm-1', T10).n.late, 0);
  assert.equal(Q.selectToday(S, 'gm-1', T10 + 1).n.late, 1);
});

test('A1.2 each role sees only its own queue; the chairman is not handed the whole company', () => {
  const S = state([task({ status: 'doing' }), task({ status: 'review', submitted: at(9) }), task({ k: 'accept', stage: 'accept', assignee: 'ct', reviewer: null, creator: 'ct', status: 'new' })]);
  assert.deepEqual(Q.selectToday(S, 'gm-1', T10).n, { need: 1, mine: 1, review: 0, late: 0, waiting: 1 });
  assert.deepEqual(Q.selectToday(S, 'gm-0', T10).n, { need: 1, mine: 0, review: 1, late: 0, waiting: 1 });
  assert.deepEqual(Q.selectToday(S, 'ct', T10).n, { need: 1, mine: 1, review: 0, late: 0, waiting: 0 });
});

test('A1.2 a task I both do and review is counted once, and an empty queue is really empty', () => {
  const S = state([task({ assignee: 'gm-0', reviewer: 'gm-0', status: 'review', submitted: at(9) })]);
  assert.equal(Q.selectToday(S, 'gm-0', T10).n.need, 1);
  assert.deepEqual(Q.selectToday(state([]), 'gm-0', T10).n, { need: 0, mine: 0, review: 0, late: 0, waiting: 0 });
});

test('order: late, then rework, then due today, then the rest; inside a group the nearest deadline', () => {
  const rest = task({ assignee: 'x', due: at(9, 0, 3) }), today = task({ assignee: 'x', due: at(23) }), rework = task({ assignee: 'x', status: 'rework', due: at(9, 0, 5) }), late2 = task({ assignee: 'x', due: at(9) }), late1 = task({ assignee: 'x', status: 'rework', due: at(8) });
  assert.deepEqual(ids(Q.selectToday(state([rest, today, rework, late2, late1]), 'x', T10).need), [late1.id, late2.id, rework.id, today.id, rest.id]);
});

test('"today" follows Vietnam time, not the clock of the computer', () => {
  assert.equal(Q.isDueToday(task({ due: Date.UTC(2026, 11, 23, 16, 59) }), T10), true);  /* 23:59 in Vietnam */
  assert.equal(Q.isDueToday(task({ due: Date.UTC(2026, 11, 23, 17, 1) }), T10), false);  /* 00:01 the next day */
});

test('tasks of a paused or archived project leave the queue', () => {
  const S = state([task({ assignee: 'x' })]); S.projects[0].status = 'pause';
  assert.equal(Q.selectToday(S, 'x', T10).n.need, 0);
  S.projects[0].status = 'run'; S.projects[0].archived = 1;
  assert.equal(Q.selectToday(S, 'x', T10).n.need, 0);
});

test('A2.1 Vietnamese search works with and without marks, in any word order', () => {
  const S = state([task({}), task({ title: 'Viết kịch bản · Bếp phố cổ', assignee: 'gm-2' })]), f = q => Q.queryTasks(S, Q.readFilter({ q }), ctxOf(S, 'gm-0')).length;
  assert.equal(f('chuyến tàu đêm'), 2); assert.equal(f('CHUYEN TAU DEM'), 2); assert.equal(f('dem dung video'), 1); assert.equal(f('nam'), 1); assert.equal(f('không có'), 0);
});

test('A2.1 a filter survives the trip through the address bar and back', () => {
  const flt = Q.readFilter({ role: 'give', f: 'late', team: 'gm', who: 'gm-1', by: 'gm-0', rv: 'gd', due: 'week', q: 'dựng video', s: 'code' });
  assert.deepEqual(Q.readFilter(Object.fromEntries(new URLSearchParams(Q.writeFilter(flt).slice(1)))), flt);
  assert.equal(Q.readFilter({ mine: '1' }).role, 'mine');
  assert.equal(Q.readFilter({ role: 'constructor', f: '__proto__' }).role, 'all');
});

test('A2.1 list and board give the same set for the same filter, and "related to me" includes the one who assigned it', () => {
  const S = state([task({ creator: 'gm-2', assignee: 'gm-1' }), task({ creator: 'gd', assignee: 'gm-2', reviewer: null }), task({ team: 'th' })]), c = ctxOf(S, 'gm-2');
  const l = Q.queryTasks(S, Q.readFilter({ role: 'mine', team: 'gm', f: 'open' }), c);
  assert.equal(l.length, 2);
  const list = Q.writeFilter(Q.readFilter({ role: 'mine', team: 'gm' }, { role: 'all', f: 'open' }), { role: 'all', f: 'any' }, true);
  assert.deepEqual(ids(Q.queryTasks(S, Q.readFilter(Object.fromEntries(new URLSearchParams(list.slice(1))), { f: 'any' }), c)), ids(l));
});

test('A2.1 the counter on every tab equals the length of the list it opens', () => {
  const { W3S: W } = loadCore(), S = W.S, c = { me: 'gm-0', now: S.clock, projOf: W.P, stageName: W.stageName, nm: W.nm, teamName: id => W.TEAM[id].short };
  for (const base of [{}, { team: 'gm' }, { role: 'mine', q: 'game' }, { due: 'week' }]) {
    const flt = Q.readFilter(base);
    for (const key of ['role', 'f']) { const n = Q.countBy(S, flt, c, key); for (const k in n) assert.equal(n[k], Q.queryTasks(S, { ...flt, [key]: k }, c).length, key + ' ' + k + ' ' + JSON.stringify(base)); }
  }
});

test('figures: no sample means no percentage, zero stays zero', () => {
  assert.deepEqual(Q.onTime([]), { n: 0, of: 0, pct: null });
  assert.equal(Q.onTime([task({ status: 'done', done: at(19), due: at(18) })]).pct, 0);
  const m = Q.measure([task({ status: 'done', done: at(9), rev: 1, hist: [{ at: at(6), s: 'new' }, { at: at(7), s: 'doing' }, { at: at(8), s: 'review' }, { at: at(9), s: 'done' }] }), task({ due: at(9) })], [], null, T10);
  assert.equal(m.done, 1); assert.equal(m.late, 1); assert.equal(m.workH, 1); assert.equal(m.waitH, 1); assert.equal(m.firstPass.pct, 0); assert.equal(m.completion.pct, 50);
  const none = Q.measure([], [], null, T10);
  for (const k of ['workH', 'waitH', 'cycleH', 'avgRework']) assert.equal(none[k], null, k);
});

test('results are judged metric by metric: waiting, missing, zero, missed and reached are five different things', () => {
  const s = k => Q.metricState(k, T10);
  assert.equal(s({ target: 50000, actual: null, dueAt: at(12) }), 'wait');
  assert.equal(s({ target: 50000, actual: null, dueAt: at(9) }), 'none');
  assert.equal(s({ target: 50000, actual: 0 }), 'miss');
  assert.equal(s({ target: 50000, actual: 52000 }), 'hit');
  assert.equal(s({ target: 6, actual: 5.4 }), 'miss');
  assert.equal(s({ target: 2500, actual: 2100, dir: 'max' }), 'hit');
  assert.equal(s({ actual: 12 }), 'info');
});

test('v35 the 3D office: who has something to do right now, and which of their tasks comes first', () => {
  const l = [task({ assignee: 'gm-1', status: 'new', due: at(11) }), task({ assignee: 'gm-1', status: 'doing', due: at(17) }), task({ assignee: 'gm-1', status: 'rework', due: at(10, 30) }),
    task({ assignee: 'gm-2', status: 'review', reviewer: 'gm-0', due: at(16) }), task({ assignee: 'gm-3', status: 'done', due: at(9) }), task({ assignee: 'gm-4', status: 'doing', due: at(18), openAt: at(15) }),
    task({ assignee: 'gd', status: 'new', due: at(15), reviewer: null }), task({ assignee: 'gm-5', status: 'review', reviewer: 'gd', due: at(12) }), task({ assignee: 'gm-6', status: 'doing', due: at(16) }), task({ assignee: 'gm-6', status: 'doing', due: at(13) })];
  const S = state(l), m = Q.onDuty(S, T10), of = id => l.indexOf(m.get(id)); assert.deepEqual([...m.keys()].sort(), ['gd', 'gm-0', 'gm-1', 'gm-6']);
  assert.equal(of('gm-1'), 1, 'what is being done'); assert.equal(of('gm-0'), 3, 'the approver, not the one who waits'); assert.equal(of('gd'), 7, 'others wait for the approval'); assert.equal(of('gm-6'), 9, 'the nearer deadline');
  assert.equal(l.indexOf(Q.onDuty(S, at(15)).get('gm-4')), 5, 'the figures can be measured now');
  S.projects.forEach(p => { p.status = 'pause'; }); assert.equal(Q.onDuty(S, T10).size, 0); S.projects.forEach(p => { p.status = 'run'; p.archived = 1; }); assert.equal(Q.onDuty(S, T10).size, 0);
});
