/* The publishing calendar: which video goes out on which channel and when. Rules for real work, the simulation's own calendar, and the pure helpers of the page. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { desk as makeDesk, loadCore, T10, at } from './helpers.mjs';

const G = loadCore('work-rules.js'), R = G.W3SRules, W = G.W3S, Q = G.W3SSel, HOUR = 36e5, DAY = 24 * HOUR, desk = t => makeDesk(G, t), H = { nm: W.nm, esc: W.esc, date: Q.dayOf };
const video = (db, o = {}) => { const r = db.run({ op: 'create', who: 'gd', team: 'gm', topic: 'Chuyến tàu đêm', days: 14, ...o }); assert.ok(r.ok, r.error); return r.p.id; };
const real = (p, t = [], clock = T10) => { const keep = W.S; W.use({ v: 1, real: true, clock, projects: [p], tasks: t, feed: [], auto: {} }); try { return W.postOf(p); } finally { W.use(keep); } };

test('channels have their own lasting id, and every one leads to YouTube', () => {
  assert.equal(new Set(W.CHANNELS.map(c => c.id)).size, W.CHANNELS.length); assert.deepEqual(W.CHANNELS.map(c => c.id).join(), 'cz,fp,lu,mp,bz,dp,ds,nd');
  for (const c of W.CHANNELS) { assert.match(c.url, /^https:\/\/www\.youtube\.com\/@/); assert.equal(W.channelName(c.id), c.name); }
  assert.equal(W.channelName('other'), 'Kênh khác'); assert.equal(W.isChannel('constructor'), false); assert.equal(W.isChannel(''), false); assert.equal(W.channelName('__proto__'), 'Chưa chọn kênh');
});

test('real work: who may choose the channel and the hour, and what is refused', () => {
  const db = desk(), id = video(db), p = () => db.p.get(id), post = (who, o) => db.run({ op: 'post', p: id, ver: p().ver, who, channel: 'lu', at: at(19, 0, 5), ...o });
  assert.equal(post('gm-1', {}).error, 'forbidden'); assert.equal(post('d2-0', {}).error, 'forbidden'); assert.equal(post('gm-0', { channel: 'xx' }).error, 'bad_channel'); assert.equal(post('gm-0', { channel: '' }).error, 'need_channel');
  for (const bad of [T10, T10 - 1, NaN, 'mai', T10 + 731 * DAY]) assert.equal(post('gm-0', { at: bad }).error, 'bad_post', String(bad)); assert.equal(post('gm-0', { ver: 99 }).error, 'conflict'); assert.equal(p().postAt, undefined);
  const r = post('gm-0', {}); assert.ok(r.ok); assert.deepEqual([p().channel, p().postAt], ['lu', at(19, 0, 5)]); assert.equal(post('gm-0', {}).error, 'nothing'); assert.match(R.say(r.log, '', p().topic, H), /^xếp lịch đăng <b>Chuyến tàu đêm<\/b>: kênh <b>Level UP<\/b>/);
  const moved = post('gd', { channel: 'cz', at: at(20, 0, 6) }); assert.match(R.say(moved.log, '', 'x', H), /^đổi lịch đăng/); const off = post('gd', { channel: 'cz', at: null }); assert.match(R.say(off.log, '', 'x', H), /^bỏ lịch đăng/); assert.deepEqual([p().channel, p().postAt], ['cz', null]);
  assert.match(R.say(post('gd', { channel: 'nd', at: '' }).log, '', 'x', H), /^chọn kênh/);
  const quick = db.run({ op: 'quick', who: 'gm-0', team: 'gm', topic: 'Sửa tiêu đề', assignee: 'gm-1', due: at(16) }).p; assert.equal(db.run({ op: 'post', p: quick.id, ver: quick.ver, who: 'gd', channel: 'lu', at: at(19) }).error, 'not_video');
  assert.ok(R.OPS.includes('post')); assert.ok(R.KIND.post);
});

test('real work: whoever does the SEO or the publishing may move the hour, also after the job changed hands', () => {
  const db = desk(), id = video(db); db.ok(id); const p = () => db.p.get(id), st = k => p().stages.find(s => s.k === k), seo = st('seo').assignee, edit = st('edit').assignee; assert.notEqual(seo, edit);
  const go = (who, t, o = {}) => db.run({ op: 'post', p: id, t, ver: p().ver, who, channel: 'lu', at: at(19, 0, 5), ...o }); if (!['gm-0', 'gd', seo, st('publish').assignee].includes(edit)) assert.equal(go(edit).error, 'forbidden');
  const r = go(seo); assert.ok(r.ok, r.error); assert.deepEqual(R.notify(r, db.ctx({ op: 'post', p: id })).sort(), [...new Set(['gm-0', seo, st('publish').assignee])].sort());
  db.ok(id); db.ok(id); db.ok(id); db.ok(id); const t = db.cur(id); assert.equal(t.k, 'seo'); const other = W.members('gm').find(m => ![p().lead, seo, st('publish').assignee, t.reviewer].includes(m.id) && m.role !== 'lead').id;
  assert.equal(go(other, t.id, { at: at(20, 0, 5) }).error, 'forbidden'); assert.ok(db.do('assign', 'gm-0', t, { to: other, why: 'nghỉ phép' }).ok); assert.ok(go(other, t.id, { at: at(20, 0, 5) }).ok);
});

test('real work: once the video is out the hour is a fact, only the channel can still be put right', () => {
  const db = desk(), id = video(db, { channel: 'lu', postAt: at(19, 0, 9) }), p = () => db.p.get(id); assert.deepEqual([p().channel, p().postAt], ['lu', at(19, 0, 9)]);
  for (let i = 0; i < 6; i++) db.ok(id); assert.equal(db.cur(id).k, 'publish'); assert.equal(db.hand(id, { url: 'https://youtube.example.com/w', at: db.now - HOUR, channel: 'zz' }).r.error, 'bad_channel');
  db.ok(id, { url: 'https://youtube.example.com/w', at: db.now - HOUR, channel: 'cz' }); assert.deepEqual([p().channel, p().publishedAt], ['cz', db.now - HOUR]);
  const x = real(p(), [...db.t.values()], db.now); assert.equal(x.live, true); assert.equal(x.at, db.now - HOUR); assert.equal(x.url, 'https://youtube.example.com/w'); assert.equal(Q.postState(x, db.now), 'live');
  const go = o => db.run({ op: 'post', p: id, ver: p().ver, who: 'gd', ...o }); assert.equal(go({ channel: 'cz', at: at(9, 0, 30) }).error, 'nothing'); assert.equal(go({ channel: '' }).error, 'need_channel');
  const r = go({ channel: 'nd', at: at(9, 0, 30) }); assert.ok(r.ok); assert.deepEqual([p().channel, p().postAt, p().publishedAt], ['nd', at(19, 0, 9), db.now - HOUR]); assert.match(R.say(r.log, '', 'x', H), /^chọn kênh/);
});

test('creating with a channel and hour: same checks, and the suggested plan is counted back from that hour', () => {
  const db = desk(), make = o => db.run({ op: 'create', who: 'gd', team: 'gm', topic: 'Video', days: 20, ...o }); assert.equal(make({ channel: 'xx' }).error, 'bad_channel'); assert.equal(make({ postAt: at(19, 0, 6) }).error, 'need_channel'); assert.equal(make({ channel: 'lu', postAt: at(9) }).error, 'bad_post');
  assert.equal(db.p.size, 0); assert.equal(make({ who: 'ct', team: 'ads', channel: 'lu', postAt: at(19, 0, 6) }).p.channel, undefined, 'only videos go on the calendar');
  const out = at(19, 0, 6), r = make({ channel: 'lu', postAt: out }), c = { ...db.ctx({ p: r.p.id }), members: id => W.members(id), load: () => 0 }, plan = R.draftPlan(r.p, c), of = k => plan.find(s => s.k === k);
  for (const k of ['idea', 'script', 'edit', 'thumb', 'seo']) assert.ok(of(k).due <= out - HOUR, k); assert.equal(of('publish').due, out + 2 * HOUR); assert.ok(of('report48').due >= out + 2 * DAY); plan.reduce((a, s) => (assert.ok(s.due >= a), s.due), 0);
  assert.ok(!R.readPlan(plan, c).error); assert.ok(!R.planWarnings(r.p, plan).some(x => /giờ đăng/.test(x))); of('seo').due = out + HOUR; assert.deepEqual(R.planWarnings(r.p, plan).filter(x => /giờ đăng/.test(x)), ['Bước 5 “SEO & lịch đăng” kết thúc sau giờ đăng đã hẹn.']);
});

test('the state of a video is worked out from its steps', () => {
  const p = { id: 'p1', tpl: 'video', topic: 'x', team: 'gm', status: 'run', stage: 2, cur: 't1', channel: 'lu', postAt: at(19, 0, 3), stages: R.stagesOf('video').map((s, i) => ({ ...s, due: at(9, 0, Math.min(i, 3)) })) }, t = { id: 't1', pid: 'p1', k: 'edit', stage: 2, status: 'doing', progress: 0, due: at(17) }, st = (o = {}, u = {}) => { const x = real({ ...p, ...o }, [{ ...t, ...u }]); return x && Q.postState(x, T10); };
  assert.equal(st(), 'make'); assert.equal(st({}, { due: T10 - 1 }), 'risk', 'the present step is late'); assert.equal(st({}, { due: at(20, 0, 3) }), 'risk', 'the present step ends after the hour'); assert.equal(st({ postAt: at(8, 0, 3) }), 'risk', 'a later step ends after the hour');
  assert.equal(st({ stage: 5 }, { stage: 5, k: 'publish' }), 'ready'); assert.equal(st({ postAt: T10 }), 'miss'); assert.equal(st({ postAt: null }), 'none'); assert.equal(st({ status: 'plan', stage: -1, stages: null }, { stage: 'plan', k: 'plan' }), 'make'); assert.equal(st({ publishedAt: at(9) }), 'live');
  assert.equal(st({ status: 'done', cur: null }), null, 'finished without a word about publishing: nothing is claimed'); assert.equal(real({ ...p, tpl: 'ads' }), null); assert.equal(real({ ...p, kind: 'quick' }), null); assert.equal(real({ ...p, stages: p.stages.filter(s => s.k !== 'publish'), stage: 1 }).ready, false);
});

test('the simulation: every running video has a channel that suits it and an evening hour, without storing or drawing anything', () => {
  const core = loadCore(), S = core.W3S.S, P = core.W3S.postOf, before = JSON.stringify(S), v = S.projects.filter(p => p.tpl === 'video'), l = v.map(p => ({ p, x: P(p) })); assert.ok(l.length > 20); assert.ok(l.every(o => o.x && W.isChannel(o.x.channel) && o.x.auto)); assert.equal(JSON.stringify(S), before); assert.deepEqual(v.map(P), l.map(o => o.x));
  for (const { p, x } of l) { if (p.status === 'done') assert.ok(x.live, 'accepted, so it is out: ' + p.topic); if (x.live) assert.ok(x.at <= S.clock && x.at > p.created); else if (x.at) { const h = Q.hourOf(x.at) / HOUR; assert.ok(h >= 17 && h <= 21, String(h)); } if (p.status === 'plan') assert.equal(x.at, null); }
  assert.ok(l.some(o => o.x.live)); assert.ok(l.some(o => !o.x.live && o.x.at)); assert.equal(S.projects.filter(p => p.tpl !== 'video').map(P).filter(Boolean).length, 0);
  const f = (team, topic) => W.channelFor({ team, topic }); assert.deepEqual([f('d2', 'Chú mèo phi hành gia – tập 1'), f('kid', 'Bé học màu sắc cùng gấu Bông'), f('kid', '10 bài hát vui cho bé'), f('th', '10 kỳ quan thiên nhiên ít người biết'), f('gm', 'Mẹo leo rank nhanh cho người mới'), f('kd', 'Người lạ trong gương'), f('nt', 'Mùa hạ năm ấy')], ['fp', 'ds', 'bz', 'nd', 'lu', 'other', 'other']);
});

test('the simulation: a person’s choice wins and stays, with the same limits as in real work', () => {
  const { W3S: C } = loadCore(), S = C.S, p = C.createProject({ team: 'gm', topic: 'Video của tôi', owner: 'gd', manual: true }), act = o => C.applyAction({ op: 'post', p: p.id, who: 'gd', ...o }), t0 = S.clock + 3 * DAY, clean = Math.floor(t0 / 6e4) * 6e4;
  assert.deepEqual([C.postOf(p).at, C.postOf(p).channel], [null, 'lu'], 'a project somebody gave waits for a person to choose the hour'); assert.equal(act({ who: 'gm-1', channel: 'cz', at: t0 }), 'forbidden'); assert.equal(act({ p: 'p999', channel: 'cz', at: t0 }), 'bad_task'); assert.equal(act({ channel: 'cz', at: S.clock - 1 }), 'bad_post'); assert.equal(act({ channel: '<b>', at: t0 }), 'bad_channel'); assert.equal(act({ channel: '', at: t0 }), 'need_channel');
  assert.equal(act({ channel: 'cz', at: t0 }), null); assert.deepEqual([C.postOf(p).channel, C.postOf(p).at, C.postOf(p).auto], ['cz', clean, false]); assert.match(S.feed[0].text, /^xếp lịch đăng <b>Video của tôi<\/b>: kênh <b>Comfort Zone TV<\/b>, \d\d:\d\d ngày/);
  assert.equal(act({ channel: 'cz', at: null }), null); assert.equal(C.postOf(p).at, null); assert.match(S.feed[0].text, /^bỏ lịch đăng/); assert.equal(act({ channel: 'cz', at: null }), 'nothing');
  assert.equal(C.applyAction({ op: 'create', who: 'gd', team: 'd2', topic: 'Có lịch sẵn', nonce: 'abc123', channel: 'dp', postAt: t0 }), null); const q = S.projects.at(-1); assert.deepEqual([q.channel, q.postAt], ['dp', clean]); C.applyAction({ op: 'create', who: 'gd', team: 'd2', topic: 'Lịch hỏng', nonce: 'abc124', channel: 'dp', postAt: 5 }); assert.equal(S.projects.at(-1).channel, undefined);
  const old = S.projects.find(x => x.tpl === 'video' && C.postOf(x).live && x.id !== p.id), was = C.postOf(old).at; assert.equal(C.applyAction({ op: 'post', who: 'ct', p: old.id, channel: 'mp', at: t0 }), null); assert.deepEqual([C.postOf(old).channel, C.postOf(old).at, C.postOf(old).live], ['mp', was, true]);
  assert.equal(C.applyAction({ op: 'post', who: 'ct', p: S.projects.find(x => x.tpl !== 'video').id, channel: 'mp', at: t0 }), 'bad_task');
});

test('free hours, hours too close to each other, and weeks', () => {
  const l = [{ id: 'a', channel: 'lu', at: at(19) }, { id: 'b', channel: 'lu', at: at(19, 0, 2) }, { id: 'c', channel: 'lu', at: at(20, 0, 3) }, { id: 'd', channel: 'cz', at: at(19, 0, 1) }];
  assert.equal(Q.usualHour(l, 'lu'), 19 * HOUR); assert.equal(Q.usualHour([], 'lu'), 19 * HOUR); assert.equal(Q.usualHour([{ channel: 'x', at: at(7, 30) }], 'x'), 7.5 * HOUR);
  assert.deepEqual(Q.freeSlots(l, 'lu', T10, 3), [at(19, 0, 1), at(19, 0, 4), at(19, 0, 5)]); assert.deepEqual(Q.freeSlots(l, 'lu', T10, 1, 'a'), [at(20)]); assert.deepEqual(Q.freeSlots([], 'lu', at(19), 1), [at(19, 0, 1)]);
  assert.equal(Q.clash(l, 'lu', at(21), 'x').id, 'a'); assert.equal(Q.clash(l, 'lu', at(22), 'x'), null); assert.equal(Q.clash(l, 'lu', at(19), 'a'), null); assert.equal(Q.clash([{ id: 'z', channel: 'other', at: at(19) }], 'other', at(19), 'x'), null);
  const day = Q.dayOf(T10); assert.equal(Q.slotOn(l, 'lu', day + 1, null, T10), at(19, 0, 1)); assert.equal(Q.slotOn(l, 'lu', day + 1, 9 * HOUR, T10), at(9, 0, 1)); assert.equal(Q.slotOn(l, 'lu', day, 9 * HOUR, T10, 'x'), at(11)); assert.equal(Q.slotOn(l, 'lu', day + 2, null, T10, 'x'), at(22, 0, 2)); assert.equal(Q.slotOn([], 'lu', day, 9 * HOUR, at(23, 30)), null);
  assert.equal(Q.monday(T10), Q.dayOf(at(12, 0, -2))); assert.equal(Q.monday(at(0, 0, 5)), Q.dayOf(at(0, 0, 5))); assert.equal(Q.monday(at(23, 59, 4)), Q.dayOf(at(12, 0, -2)));
});
