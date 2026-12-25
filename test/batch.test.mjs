/* Many things in one go: reading a pasted list, giving every row a channel, hour and deadline, handing tasks to colleagues, and the rules behind it. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { at, loadCore, task, T10 } from './helpers.mjs';
import { d1 } from './d1.mjs';
import { worker, W as SW } from './office.mjs';

const G = loadCore('work-rules.js'), Q = G.W3SSel, W = G.W3S, HOUR = 36e5, DAY = 24 * HOUR, day = d => Q.dayOf(T10) + d, read = t => Q.readList(t, T10, W.CHANNELS);
const opts = o => ({ now: T10, video: true, channel: 'auto', fit: topic => W.channelFor({ topic, team: 'gm' }), slots: true, from: Q.onDay(day(5), 0), work: 4 * DAY, due: at(17, 0, 10), gap: 1, posts: [], busy: [], ...o }), plan = (t, o) => Q.planList(typeof t === 'string' ? read(t) : t, opts(o));

test('a plain list: one line, one project; numbering and bullets go, numbers that belong to the name stay', () => {
  assert.deepEqual(read('1. Mèo Mun\n2) Bé học đếm\n- Leo rank\n• Top 5\n\n   \n10 sự thật về mèo\n24h ở Huế').map(r => [r.ln, r.topic]), [[0, 'Mèo Mun'], [1, 'Bé học đếm'], [2, 'Leo rank'], [3, 'Top 5'], [6, '10 sự thật về mèo'], [7, '24h ở Huế']]);
  assert.deepEqual(read('Mèo lạc | Truyện ngắn | Tập 2').map(r => r.topic), ['Mèo lạc | Truyện ngắn | Tập 2'], 'a name with a | of its own'); const l = read('x'.repeat(130))[0]; assert.equal(l.topic.length, 120); assert.equal(l.cut, true); assert.deepEqual(read(''), []); assert.deepEqual(read(null), []);
});
test('cells from Excel: heading row and row numbers are skipped; channel, day and hour are found in any order', () => {
  const l = read('STT\tTên video\tKênh\tNgày\tGiờ\tMục tiêu\r\n1\tBé học màu\tBaby Zoo Kids Songs\t26/12/2026\t19:00\t1 triệu lượt xem\r\n2\t"Mèo ""Mun"""\t\t\t\t\r\n3\tLeo rank\t20h30\t02/01\tlevel up'); assert.equal(l.length, 3);
  assert.deepEqual([l[0].topic, l[0].channel, l[0].day, l[0].hour, l[0].goal], ['Bé học màu', 'bz', day(3), 19 * HOUR, '1 triệu lượt xem']); assert.deepEqual([l[1].topic, l[1].channel, l[1].day, l[1].hour], ['Mèo "Mun"', '', null, null]);
  assert.deepEqual([l[2].channel, l[2].day, l[2].hour], ['lu', day(10), 20.5 * HOUR], 'no year: the next time that day comes, 2 January 2027'); const p = read('Top game | Level UP | 30/12 19h30')[0]; assert.deepEqual([p.topic, p.channel, p.day, p.hour], ['Top game', 'lu', day(7), 19.5 * HOUR]);
  assert.equal(read('A\thttps://www.youtube.com/@MAIPM1102')[0].channel, 'mp'); assert.equal(read('A\t2027-01-05 08:15')[0].hour, 8.25 * HOUR); assert.equal(read('A\t31/02/2027')[0].day, null, 'no such day'); assert.equal(read('A\t31/02/2027')[0].goal, '31/02/2027'); assert.equal(read('Tên\tKênh')[0], undefined);
});
test('every row gets the next free day of its channel; rows with a day of their own are placed first', () => {
  const l = plan('Mèo Mun\nVì sao mèo ngủ\nLeo rank\nMèo có ngày\tFunny Pet’s Life\t28/12\t19:00', { posts: [{ id: 'a', channel: 'lu', at: at(19, 0, 5) }] }); assert.deepEqual(l.map(x => x.channel), ['fp', 'fp', 'lu', 'fp']);
  assert.deepEqual(l.map(x => Q.dayOf(x.at)), [day(6), day(7), day(6), day(5)], 'the free days left by the row with a date and by the calendar'); assert.ok(l.every(x => !x.stop && !x.warn.length)); assert.deepEqual(l.map(x => x.due), l.map(x => Q.onDay(Q.dayOf(x.at) + 1, 17 * HOUR)), 'the project ends the day after');
});
test('what is wrong with a row is said; only a repeated name, a past day or a missing channel stops it', () => {
  const l = plan('Mèo Mun\nMÈO  MUN!\nTruyện ma\tKênh khác\t20/12/2025\nLeo rank\t\t24/12\t19:00\nChuyến tàu đêm', { busy: ['Chuyến tàu đêm'], posts: [{ id: 'a', channel: 'lu', at: at(20, 0, 1), p: { topic: 'Đã có' } }] });
  assert.deepEqual(l.map(x => x.warn), [[], ['twice'], ['past'], ['tight', 'clash'], ['running']]); assert.deepEqual(l.map(x => x.stop), [false, true, true, false, false]); assert.equal(l[3].with.p.topic, 'Đã có');
  const [a, b] = plan([{ ...read('Truyện ma')[0], at: at(19, 0, 9) }, { ...read('Mèo')[0], channel: 'none' }], { fit: () => 'other' }); assert.deepEqual([a.warn, a.stop, a.channel], [['no_channel'], true, '']); assert.deepEqual([b.channel, b.at, b.stop], ['', null, false], 'chosen by hand: later');
});
test('teams that publish nothing: a first deadline and a gap; without a free hour the deadline is used for videos too', () => {
  const l = plan('A một\nB hai\nC ba\t30/12', { video: false, gap: 2 }); assert.deepEqual(l.map(x => [x.channel, x.at]), [['', null], ['', null], ['', null]]); assert.deepEqual(l.map(x => x.due), [at(17, 0, 10), at(17, 0, 12), at(17, 0, 7)]);
  assert.deepEqual(plan('Mèo\nChó', { slots: false }).map(x => [x.at, x.due]), [[null, at(17, 0, 10)], [null, at(17, 0, 11)]]); assert.equal(plan([{ ...read('A')[0], due: at(9, 0, 3) }], { video: false })[0].due, at(9, 0, 3));
});

const P = [['gm-0', 'lead'], ['gm-1', 'bt'], ['gm-3', 'edit'], ['gm-4', 'edit'], ['gm-5', 'edit'], ['kd-3', 'edit']].map(([id, role]) => ({ id, role, team: id.slice(0, 2) })), T = (who, status = 'new', o = {}) => task({ assignee: who, status, due: at(17, 0, 3), ...o });
test('handing out: the same team and trade, never the reviewer or somebody away, the least busy first', () => {
  const l = [T('gm-3'), T('gm-3'), T('gm-3')], all = [...l, T('gm-4', 'doing'), T('kd-3', 'done')]; assert.deepEqual(Q.shareOut(l, all, P).map(x => x.to), ['gm-5', 'gm-4', 'gm-5']); assert.deepEqual(Q.shareOut(l, all, P.map(p => p.id === 'gm-5' ? { ...p, off: true } : p)).map(x => x.to), ['gm-4', 'gm-4', 'gm-4']);
  assert.deepEqual(Q.shareOut([T('gm-3', 'new', { reviewer: 'gm-4' })], [], P)[0].to, 'gm-5'); assert.equal(Q.shareOut([T('gm-1')], [], P)[0].to, 'gm-3', 'nobody else has that trade: anybody of the team but the lead'); assert.equal(Q.shareOut([T('kd-3', 'new', { team: 'kd' })], [], P)[0].to, '');
});
test('suggestions: only work nobody has begun leaves an overloaded person, and nobody else becomes overloaded', () => {
  const six = [1, 2, 0, 3].map(d => T('gm-3', 'new', { due: at(17, 0, d) })), all = [...six, T('gm-3', 'doing'), T('gm-3', 'review'), T('gm-4', 'doing')], r = Q.balance(all, P, null, T10);
  assert.deepEqual(r.moves.map(m => [m.t.id, m.to, m.a, m.b]), [[six[2].id, 'gm-5', [6, 5], [0, 1]], [six[0].id, 'gm-4', [5, 4], [1, 2]], [six[1].id, 'gm-5', [4, 3], [1, 2]]], 'the most urgent first, until nobody has three more than a colleague'); assert.deepEqual(r.stuck, []);
  const busy = Array.from({ length: 6 }, () => T('gm-3', 'doing')); assert.deepEqual(Q.balance(busy, P, null, T10), { moves: [], stuck: ['gm-3'] }); assert.deepEqual(Q.balance([T('gm-3'), T('gm-4')], P, null, T10), { moves: [], stuck: [] }); assert.equal(Q.balance(all, P, null, T10, () => false).moves.length, 0, 'only what this person may change');
  assert.deepEqual(Q.balance([T('gm-0', 'new', { k: 'plan' }), ...Array.from({ length: 5 }, () => T('gm-0', 'new', { k: 'plan' }))], P, null, T10).moves, [], 'plans stay with the lead'); const late = Array.from({ length: 5 }, () => T('gm-3', 'new', { due: at(9) })), m = Q.balance(late, P, null, T10); assert.ok(m.moves.length); assert.ok(['gm-4', 'gm-5'].every(id => m.moves.filter(x => x.to === id).length < 2), 'two late tasks would overload the next one');
});

test('the simulation: who may change people and deadlines, and what happens to work that was under way', () => {
  const S = W.init(), t = S.tasks.find(x => x.k !== 'accept' && x.k !== 'plan' && x.status !== 'done' && x.reviewer && !['ct', 'gd'].includes(x.reviewer)), mate = W.members(t.team).find(p => ![t.assignee, t.reviewer].includes(p.id)).id, act = (op, who, o) => W.applyAction({ op, who, t: t.id, ...o }); Object.assign(t, { status: 'doing', rev: 0, progress: 40 }); t.checklist[0].ok = true;
  assert.equal(act('assign', t.assignee, { to: mate }), 'forbidden'); assert.equal(act('assign', t.reviewer, { to: t.assignee }), 'nothing'); assert.equal(act('assign', 'gd', { to: t.reviewer }), 'self_review'); assert.equal(act('assign', 'gd', { to: W.PEOPLE.find(p => p.team && p.team !== t.team).id }), 'other_team'); assert.equal(act('assign', 'gd', { to: 'x' }), 'bad_person'); assert.equal(act('assign', 'gd', {}), 'bad_person');
  assert.equal(act('assign', t.reviewer, { to: mate, why: 'nghỉ <b>phép</b>' }), null); assert.deepEqual([t.assignee, t.status, t.progress, t.checklist.some(c => c.ok), t.hist.at(-1).s], [mate, 'new', 0, false, 'new']); assert.match(S.feed[0].text, /Lý do: nghỉ &lt;b&gt;phép&lt;\/b&gt;/); assert.equal(S.feed[0].kind, 'assign');
  Object.assign(t, { status: 'doing', rev: 1 }); assert.equal(act('assign', 'ct', { to: W.members(t.team).find(p => ![t.assignee, t.reviewer].includes(p.id)).id }), null); assert.equal(t.status, 'rework', 'a version sent back stays one to correct'); t.status = 'review'; assert.equal(act('assign', 'ct', { to: mate }), 'bad_state');
  assert.equal(act('reviewer', 'gd', { to: t.assignee }), 'self_review'); assert.equal(act('reviewer', 'gd', { to: W.members(t.team).find(p => p.role !== 'lead' && p.id !== t.assignee).id }), 'bad_reviewer'); assert.equal(act('reviewer', 'gd', { to: 'gd' }), null); assert.equal(t.reviewer, 'gd');
  const due = Math.ceil(S.clock / 6e4) * 6e4 + 3 * DAY; assert.equal(act('due', t.assignee, { due }), 'forbidden'); assert.equal(act('due', 'gd', { due: S.clock - 1 }), 'bad_due'); assert.equal(act('due', 'gd', { due: 'x' }), 'bad_due'); assert.equal(act('due', 'gd', { due }), null); assert.equal(t.due, due); assert.equal(act('due', 'gd', { due }), 'nothing'); t.status = 'done'; assert.equal(act('due', 'gd', { due: due + DAY }), 'bad_state');
  const acc = S.tasks.find(x => x.k === 'accept'); acc.status = 'new'; assert.equal(W.policy({ op: 'assign' }, 'ct', acc), 'bad_state'); assert.equal(W.applyAction({ op: 'create', who: 'gd', team: 'gm', topic: 'Có hạn riêng', due }), null); assert.equal(S.projects.at(-1).due, due); assert.equal(W.applyAction({ op: 'create', who: 'gd', team: 'gm', topic: 'Hạn đã qua', due: 5, days: 9 }), null); assert.equal(S.projects.at(-1).due, S.clock + 9 * DAY);
});
test('the simulation goes on by itself after a change of person, to the end of the project', () => {
  const S = W.init(); S.auto.mine = true; const t = S.tasks.find(x => x.k === 'edit' && ['new', 'doing'].includes(x.status)) || S.tasks.find(x => typeof x.stage === 'number' && ['new', 'doing'].includes(x.status)), p = W.P(t.pid), mate = W.members(t.team).find(m => ![t.assignee, t.reviewer].includes(m.id)).id; assert.equal(W.applyAction({ op: 'assign', who: 'ct', t: t.id, to: mate }), null); for (let i = 0; i < 24 * 40 && p.status !== 'done'; i++) W.step(HOUR); assert.equal(p.status, 'done'); assert.equal(t.status, 'done'); assert.equal(t.assignee, mate);
});

test('server and folding browser give the same answer for every person, state and change', async () => {
  const KEY = randomBytes(8).toString('hex'), S = SW.init(), db = d1(), env = { DB: db, WORK_KEY: KEY, ASSETS: {} }, call = async (p, b, raw) => (await worker.fetch(new Request('https://work.example.test/api/work/' + p, { method: b === undefined ? 'GET' : 'POST', headers: { 'x-work-key': KEY }, body: b === undefined ? undefined : raw ? b : JSON.stringify(b) }), env)).json();
  const t = S.tasks.find(x => x.k !== 'accept' && x.k !== 'plan' && x.reviewer && !['ct', 'gd'].includes(x.reviewer)), base = structuredClone(t), mate = SW.members(t.team).find(p => ![t.assignee, t.reviewer].includes(p.id)).id, far = SW.PEOPLE.find(p => p.team && p.team !== t.team && p.role !== 'lead').id, due = S.clock + 5 * DAY; let n = 0, yes = 0;
  for (const status of ['new', 'doing', 'review', 'rework']) { Object.assign(t, structuredClone(base), { status }); const s = await call('state?cid=lead1&lead=1'); assert.ok((await call(`snapshot?cid=lead1&base=${s.rev}&applied=${s.applied}`, JSON.stringify(SW.index()) + '\n' + JSON.stringify(S), true)).ok);
    for (const who of ['ct', 'gd', t.reviewer, t.assignee, far]) for (const b of [{ op: 'assign', to: mate }, { op: 'assign', to: t.assignee }, { op: 'assign', to: t.reviewer }, { op: 'assign', to: far }, { op: 'reviewer', to: 'gd' }, { op: 'reviewer', to: t.assignee }, { op: 'reviewer', to: mate }, { op: 'due', due }]) {
      const keep = structuredClone(t), srv = await call('act', { ...b, who, t: t.id }); db.raw.exec('DELETE FROM work_actions'); const br = SW.applyAction({ ...b, who, t: t.id }); assert.equal(srv.ok ? null : srv.error, br, `${status} ${who} ${JSON.stringify(b)}`); for (const k in t) delete t[k]; Object.assign(t, keep); n++; if (!br) yes++; } }
  assert.equal(n, 160); assert.ok(yes >= 30, String(yes));
  for (const b of [{ op: 'assign', to: 'nobody' }, { op: 'assign' }, { op: 'due', due: 'x' }, { op: 'due' }]) assert.equal((await call('act', { ...b, who: 'ct', t: t.id })).error, 'bad_action');
  Object.assign(t, structuredClone(base), { status: 'doing' }); const s = await call('state?cid=lead1&lead=1'); await call(`snapshot?cid=lead1&base=${s.rev}&applied=${s.applied}`, JSON.stringify(SW.index()) + '\n' + JSON.stringify(S), true); const act = (op, who, o) => call('act', { op, who, t: t.id, ...o });
  assert.ok((await act('assign', 'gd', { to: mate, why: 'x'.repeat(900) })).ok); assert.equal(JSON.parse(db.raw.prepare('SELECT body FROM work_actions').get().body).why.length, 300); assert.equal((await act('submit', base.assignee)).error, 'forbidden', 'what is waiting in the queue counts'); assert.equal((await act('submit', mate)).error, 'bad_state'); assert.ok((await act('start', mate)).ok); assert.ok((await act('reviewer', 'gd', { to: 'gd' })).ok); assert.equal((await act('due', base.reviewer, { due })).error, 'forbidden'); assert.ok((await act('due', 'gd', { due })).ok);
});
