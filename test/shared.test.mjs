/* The shared simulation: the server and the browser that folds actions give the same answer, an action sent twice is queued once, private messages stay private. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { randomBytes } from 'node:crypto';
import { d1 } from './d1.mjs';
import { worker, W } from './office.mjs';
const KEY = randomBytes(8).toString('hex'), site = 'https://work.example.test/api/work/';
const company = () => { const db = d1(), env = { DB: db, WORK_KEY: KEY, ASSETS: {} }, call = async (p, b, raw) => (await worker.fetch(new Request(site + p, { method: b === undefined ? 'GET' : 'POST', headers: { 'x-work-key': KEY }, body: b === undefined ? undefined : raw ? b : JSON.stringify(b) }), env)).json(); return { db, call, put: async () => { const s = await call('state?cid=lead1&lead=1'); return call(`snapshot?cid=lead1&base=${s.rev}&applied=${s.applied}`, JSON.stringify(W.index()) + '\n' + JSON.stringify(W.S), true); } }; };

test('one rule set: server and folding browser agree on every action, role, state and step (B2.1)', async () => {
  const S = W.init(), t = S.tasks.find(x => x.k !== 'accept' && x.reviewer), other = W.PEOPLE.find(p => ![t.assignee, t.reviewer, 'ct'].includes(p.id)).id, base = structuredClone(t), C = company(); let n = 0, yes = 0;
  for (const status of ['new', 'doing', 'review', 'rework']) for (const done of [0, 1, base.checklist.length]) {
    const set = () => Object.assign(t, structuredClone(base), { status, checklist: base.checklist.map((c, i) => ({ t: c.t, ok: i < done })) }); set(); assert.ok((await C.put()).ok);
    for (const who of [t.assignee, t.reviewer, 'ct', other]) for (const b of [{ op: 'start' }, { op: 'submit' }, { op: 'approve' }, { op: 'rework', note: 'Sửa mở bài' }, { op: 'rework', note: ' ' }, { op: 'check', i: 0, ok: true }, { op: 'check', i: 1, ok: true }, { op: 'check', i: 0, ok: false }, { op: 'check', i: 99, ok: true }]) {
      const c = { ...b, who, t: t.id }, keep = JSON.stringify(W.S), srv = await C.call('act', c); C.db.raw.exec('DELETE FROM work_actions'); const br = W.applyAction(c); assert.equal(srv.ok ? null : srv.error, br, `${status} ${done} ${who} ${JSON.stringify(b)}`); n++; if (!br) yes++; W.use(JSON.parse(keep)); Object.assign(t, W.T(t.id)); W.S.tasks[W.S.tasks.findIndex(x => x.id === t.id)] = t; W.use({ ...W.S, tasks: W.S.tasks.slice() });
    } }
  assert.equal(n, 432); assert.ok(yes > 30);
});
test('actions waiting on the server count: start, tick every step, submit, approve in one go without a new snapshot', async () => {
  const S = W.init(), t = S.tasks.find(x => x.status === 'new' && x.reviewer) || S.tasks.find(x => x.reviewer), C = company(); Object.assign(t, { status: 'new', checklist: t.checklist.map(c => ({ ...c, ok: false })) }); await C.put(); const a = t.assignee, go = o => C.call('act', { t: t.id, who: a, ...o });
  assert.equal((await go({ op: 'submit' })).error, 'bad_state'); assert.ok((await go({ op: 'start' })).ok); assert.equal((await go({ op: 'start' })).error, 'bad_state'); assert.equal((await go({ op: 'submit' })).error, 'need_checklist'); for (let i = 0; i < t.checklist.length; i++) assert.ok((await go({ op: 'check', i, ok: true })).ok); assert.ok((await go({ op: 'submit' })).ok); assert.ok((await go({ op: 'approve', who: t.reviewer })).ok); assert.equal((await go({ op: 'rework', who: t.reviewer, note: 'muộn' })).error, 'bad_task', 'only one decision');
});
test('the same action sent again is queued once; an old page without a number still works', async () => {
  const S = W.init(), t = S.tasks.find(x => x.status !== 'done'), C = company(); await C.put(); const n = randomBytes(10).toString('hex'), b = { op: 'comment', who: 'gd', t: t.id, text: 'một lần', n }; const [x, y] = await Promise.all([C.call('act', b), C.call('act', b)]); assert.ok(x.ok); assert.equal(x.id, y.id); assert.ok(x.again || y.again); assert.equal(C.db.raw.prepare('SELECT count(*) AS n FROM work_actions').get().n, 1); assert.ok((await C.call('act', { op: 'comment', who: 'gd', t: t.id, text: 'cũ' })).ok);
  C.db.raw.prepare("UPDATE work_state SET idx = json_replace(idx, '$.t', json(?)) WHERE id = 1").run(JSON.stringify({ [t.id]: [t.assignee, t.reviewer, 'doing'] })); assert.ok((await C.call('act', { op: 'check', who: t.assignee, t: t.id, i: 2, ok: true })).ok, 'a list written by an older page has no steps: the folding browser decides');
});
test('chat: a role hears its own private messages only', async () => {
  const C = company(); W.init(); await C.call('chat', { ch: 'dm:gm-1|kd-1', who: 'gm-1', text: 'riêng' }); await C.call('chat', { ch: 'all', who: 'gm-1', text: 'chung' }); const hear = async q => (await C.call('chat' + q)).msgs.map(m => m.text); assert.deepEqual(await hear('?who=kd-1'), ['riêng', 'chung']); assert.deepEqual(await hear('?who=kd-1&since=1'), ['chung']); assert.deepEqual(await hear('?who=ct'), ['chung']); assert.deepEqual(await hear(''), ['chung']);
});
test('a video link: cleaned by the server, taken for finished work too, refused by the folding browser when the person may not', async () => {
  const S = W.init(), t = S.tasks.find(x => x.k === 'edit' && x.status === 'done'), C = company(); await C.put(); const put = (who, url) => C.call('act', { op: 'video', who, t: t.id, url }), last = () => JSON.parse(C.db.raw.prepare('SELECT body FROM work_actions ORDER BY id DESC LIMIT 1').get().body);
  assert.ok((await put('ct', 'xem nhé youtu.be/3wMNUz_D91M')).ok); assert.equal(last().url, 'https://youtu.be/3wMNUz_D91M'); assert.equal(W.applyAction(last()), null); assert.equal(t.video, 'https://youtu.be/3wMNUz_D91M');
  assert.equal((await put('ct', 'javascript:alert(1)')).ok, false); const other = W.PEOPLE.find(p => !['ct', 'gd', t.assignee, t.reviewer, W.P(t.pid).owner].includes(p.id)).id; assert.ok((await put(other, 'https://youtu.be/6Dp3xGBgku8')).ok); assert.equal(W.applyAction(last()), 'forbidden');
  assert.ok((await put('ct', '')).ok); assert.equal(W.applyAction(last()), null); assert.equal(t.video, undefined);
});
test('a publishing hour: cleaned by the server, checked by the folding browser, kept when a project is given with it', async () => {
  const S = W.init(), C = company(); await C.put(); const p = S.projects.find(x => x.tpl === 'video' && x.status === 'run' && x.stage < 3), at = Math.ceil((S.clock + 3 * 864e5) / 6e4) * 6e4, post = (who, channel, t) => C.call('act', { op: 'post', who, p: p.id, channel, at: t }), last = () => JSON.parse(C.db.raw.prepare('SELECT body FROM work_actions ORDER BY id DESC LIMIT 1').get().body);
  assert.ok((await post('ct', 'cz', at)).ok); assert.deepEqual([last().channel, last().at], ['cz', at]); assert.equal(W.applyAction(last()), null); assert.deepEqual([p.channel, p.postAt, W.postOf(p).at], ['cz', at, at]);
  const other = W.PEOPLE.find(x => !W.POSTERS.includes(x.k) && x.team !== p.team && !['ct', 'gd', p.owner, p.lead].includes(x.id) && x.role !== 'lead').id; assert.ok((await post(other, 'lu', at)).ok); assert.equal(W.applyAction(last()), 'forbidden'); assert.equal(p.channel, 'cz');
  assert.equal((await post('ct', 'not-a-channel', at)).ok, false); assert.ok((await post('ct', 'cz', null)).ok); assert.equal(W.applyAction(last()), null); assert.equal(W.postOf(p).at, null);
  assert.ok((await C.call('act', { op: 'create', who: 'gd', team: 'gm', topic: 'Video có lịch', tpl: 'video', channel: 'lu', postAt: at })).ok); assert.equal(W.applyAction(last()), null); const n = S.projects.at(-1); assert.deepEqual([n.topic, n.channel, n.postAt], ['Video có lịch', 'lu', at]);
});
