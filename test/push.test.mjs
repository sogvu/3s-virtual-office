/* Notices on phones and computers: who is woken, what the device then shows, and everything that must never be sent. The notification service is a pretend one on this computer. */
import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { createHash, createPublicKey, verify } from 'node:crypto';
import { office, video, rid, W, worker } from './office.mjs';
import { morning, tell, daily } from '../worker/push.mjs';
import '../public/work-selectors.js';

const h64 = s => createHash('sha256').update(s).digest('hex'), H = 36e5, MON = Date.UTC(2027, 0, 4, 1, 0); /* Monday 4 January 2027, 8:00 in Vietnam */
async function company(t, people) {
  const got = [], answer = {}, srv = http.createServer((q, r) => { let n = 0; q.on('data', b => n += b.length); q.on('end', () => { const to = q.url.slice(1); got.push({ to, method: q.method, bytes: n, ...q.headers }); r.writeHead(answer[to] || 201); r.end(); }); });
  await new Promise(r => srv.listen(0, '127.0.0.1', r)); t.after(() => { srv.closeAllConnections(); srv.close(); });
  const O = office(); await O.first(); if (people.length) await O.add(...people); const base = O.env.PUSH_TEST = `http://127.0.0.1:${srv.address().port}/`;
  const push = (p, body) => O.call('push', { cookie: O.as(p), body }), on = async (p, name = p, o) => { const r = await push(p, { act: 'on', url: base + name, ...(o ? { o } : {}) }); assert.ok(r.ok, r.error); return r.h; };
  const news = (p, h) => O.call('news?h=' + h, { cookie: O.as(p) }), rung = async () => { await O.settle(); return got.splice(0).map(x => x.to).sort(); };
  const rows = () => O.db.raw.prepare("SELECT k, v FROM kv WHERE k LIKE 'push/%' ORDER BY k").all().map(r => ({ k: r.k, ...JSON.parse(r.v) })); return { O, got, answer, base, push, on, news, rung, rows };
}
/* the clock of these tests must not fall into the quiet hours by accident */
const loud = { w: 1, c: 1, d: 1, m: 1, q: 0 };

test('a device is switched on for one person; only the four known services are accepted, so the server cannot be told to call anything else', async t => {
  const { O, push, on, rows, base } = await company(t, ['gm-1', 'gm-2']);
  for (const url of ['http://fcm.googleapis.com/x', 'https://example.com/x', 'https://fcm.googleapis.com.evil.test/x', 'https://evil.test/#fcm.googleapis.com', 'https://169.254.169.254/latest', 'https://user@fcm.googleapis.com/x', 'https://fcm.googleapis.com:8443/x', 'https://notpush.apple.com/x', 'file:///etc/passwd', '', null, {}]) assert.equal((await push('gm-1', { act: 'on', url })).error, 'push_host', String(url));
  assert.equal(rows().length, 0); for (const url of ['https://fcm.googleapis.com/fcm/send/abc', 'https://web.push.apple.com/abc', 'https://updates.push.services.mozilla.com/wpush/v2/abc', 'https://wns2-sg2p.notify.windows.com/w/?token=abc']) assert.ok((await push('gm-1', { act: 'on', url })).ok, url);
  const a = await O.call('push?h=', { cookie: O.as('gm-1') }), b = await O.call('push?h=' + h64('https://web.push.apple.com/abc'), { cookie: O.as('gm-2') }); assert.equal(a.key, b.key, 'one key for the whole company'); assert.equal(Buffer.from(a.key, 'base64url').length, 65); assert.equal(a.list.length, 4); assert.deepEqual([b.on, b.list.length], [false, 0], 'nobody sees the devices of others');
  const secret = JSON.parse(O.db.raw.prepare("SELECT v FROM ops_meta WHERE k = 'push'").get().v).jwk.d; for (const r of [a, b, await O.sync('gm-1'), await O.call('admin', { cookie: O.as('hc-0') })]) assert.ok(!JSON.stringify(r).includes(secret), 'the private half stays in the database');
  /* a sixth device pushes out the oldest; the same browser used by somebody else changes hands */
  await on('gm-1', 'tablet'); await on('gm-1', 'laptop'); assert.equal(rows().length, 5); const h = await on('gm-2', 'laptop'); assert.deepEqual(rows().filter(x => x.url === base + 'laptop').map(x => x.p), ['gm-2']); assert.equal((await push('gm-1', { act: 'set', h, o: {} })).error, 'push_gone');
  assert.equal((await O.call('push', { body: { act: 'on', url: base + 'x' } })).error, 'login'); assert.equal((await O.call('push', { cookie: O.as('gm-1'), headers: { origin: 'https://evil.test' }, body: { act: 'on', url: base + 'x' } })).error, 'bad_origin');
});

test('the right people are woken, with an empty and correctly signed message, and never the one who did it', async t => {
  const { O, got, on, push, rung, base } = await company(t, ['ct', 'gd', 'gm-0', 'gm-1', 'gm-2', 'kd-0']); for (const p of ['ct', 'gd', 'gm-0', 'gm-1', 'gm-2', 'kd-0']) await on(p, p, loud); await on('gm-0', 'gm-0-phone', loud);
  const pid = await video(O); assert.deepEqual(await (async () => { await O.settle(); return got.map(x => x.to).sort(); })(), ['gm-0', 'gm-0-phone'], 'the lead hears of a new project on both devices');
  const m = got[0], [, jwt, key] = /^vapid t=([^,]+), k=(.+)$/.exec(m.authorization), [a, b, sig] = jwt.split('.'), raw = Buffer.from(key, 'base64url'), pub = createPublicKey({ format: 'jwk', key: { kty: 'EC', crv: 'P-256', x: raw.subarray(1, 33).toString('base64url'), y: raw.subarray(33).toString('base64url') } }), c = JSON.parse(Buffer.from(b, 'base64url'));
  assert.ok(verify('sha256', Buffer.from(a + '.' + b), { key: pub, dsaEncoding: 'ieee-p1363' }, Buffer.from(sig, 'base64url')), 'signature'); assert.equal(c.aud, base.slice(0, -1)); assert.ok(c.exp > Date.now() / 1000 && c.exp < Date.now() / 1000 + 86400); assert.equal(c.sub, O.origin); assert.deepEqual([m.method, m.bytes, m.ttl, m.urgency], ['POST', 0, '86400', 'high']); assert.ok(m.topic.length <= 32); assert.equal(m['content-type'], undefined);
  assert.equal(new Set(got.map(x => x.authorization)).size, 1); const first = got[0].authorization; got.length = 0;
  const t1 = await O.hand(pid); assert.deepEqual(await rung(), ['gd'], 'handed in: the reviewer, once; starting and ticking wake nobody'); assert.ok((await O.judge('gd', t1, 'rework', 'Thiếu mốc thời gian')).ok); await O.settle(); assert.deepEqual(got.map(x => x.to).sort(), ['gm-0', 'gm-0-phone']); assert.equal(got[0].authorization, first, 'one signature is used for hours'); got.length = 0;
  await O.hand(pid); await rung(); assert.ok((await O.judge('gd', O.cur(pid), 'approve')).ok); const nx = O.cur(pid); assert.deepEqual(await rung(), [nx.assignee, 'gm-0', 'gm-0-phone'].sort(), 'approved: who handed it in, and whose turn it is now');
  /* sending the same command again changes nothing and wakes nobody */
  const req = rid(), say = { op: 'comment', t: nx.id, text: 'Nhớ dùng nhạc có bản quyền' }; assert.ok((await O.do('gm-0', say, req)).ok); assert.deepEqual(await rung(), [nx.assignee]); assert.ok((await O.do('gm-0', say, req)).again); assert.deepEqual(await rung(), []);
  /* chat: a private message wakes the other person; a room wakes nobody */
  for (const [ch, who] of [['dm:gm-1|gm-2', ['gm-2']], ['all', []], ['team:gm', []]]) { assert.ok((await O.call('chat', { cookie: O.as('gm-1'), body: { req: rid(), ch, text: 'Chào' } })).ok); assert.deepEqual(await rung(), who, ch); }
  /* each device decides for itself */
  const h = h64(base + 'gm-0'); assert.ok((await push('gm-0', { act: 'set', h, o: { ...loud, w: 0 } })).ok); await O.do('gd', { op: 'pause', p: pid, on: true, why: 'Chờ kịch bản', ver: O.proj(pid).ver }); assert.deepEqual(await rung(), ['gm-0-phone']);
});

test('what the device shows: only this person\'s news, in words, and only with their own session', async t => {
  const { O, on, news, base } = await company(t, ['gd', 'gm-0', 'gm-1', 'gm-2', 'kd-0']), h = { gd: await on('gd'), lead: await on('gm-0'), kd: await on('kd-0'), g1: await on('gm-1') }; O.db.raw.prepare("UPDATE ops_people SET name = 'Trần Bình An' WHERE id = 'gm-0'").run();
  const pid = await video(O, 'Chuyến tàu <b>đêm</b>'), t1 = await O.hand(pid); let j = await news('gm-0', h.lead); assert.ok(j.ok, j.error); assert.equal(j.items[0].title, 'Dự án mới giao cho bạn'); assert.match(j.items[0].body, /giao dự án .*Chuyến tàu .*cho bạn, hạn \d\d\/\d\d/); assert.doesNotMatch(j.items[0].body, /<\/?b>/);
  j = await news('gd', h.gd); assert.equal(j.items[0].title, 'Chờ bạn duyệt'); assert.match(j.items[0].body, /^Trần Bình An nộp bản v1 của Lập kế hoạch/); assert.equal(j.items[0].url, `du-an.html#/today?src=that&task=${t1.id}`); assert.equal(j.items[0].tag, 't-' + t1.id); assert.equal(j.l, O.n('ops_log'));
  await O.judge('gd', O.task(t1.id), 'rework', 'Thiếu mốc thời gian'); j = await news('gm-0', h.lead); assert.equal(j.items[0].title, 'Cần sửa lại'); assert.match(j.items[0].body, /Thiếu mốc thời gian/); assert.ok(j.items[0].l > j.items[1].l, 'newest first');
  assert.deepEqual((await news('kd-0', h.kd)).items, [], 'another department hears nothing'); assert.equal((await news('kd-0', h.lead)).error, 'not_found', 'a device registered by somebody else'); assert.equal((await O.call('news?h=' + h.lead)).error, 'login'); assert.equal((await news('gm-0', 'x')).error, 'bad_req');
  await O.call('chat', { cookie: O.as('gm-0'), body: { req: rid(), ch: 'dm:gm-0|gm-1', text: 'Mai họp lúc 9 giờ nhé' } }); j = await news('gm-1', h.g1); assert.deepEqual([j.items[0].title, j.items[0].body, j.items[0].url], ['Tin nhắn từ Trần Bình An', 'Mai họp lúc 9 giờ nhé', 'du-an.html#/chat/dm%3Agm-0%7Cgm-1']); assert.deepEqual((await news('gm-0', h.lead)).items.filter(x => x.c), [], 'not my own message');
  /* a phone that asks by itself does not keep a forgotten session alive; an old session shows nothing */
  O.db.raw.exec(`UPDATE ops_sessions SET seen = ${Date.now() - 5 * H}`); const seen = () => O.db.raw.prepare('SELECT min(seen) AS n FROM ops_sessions').get().n, was = seen(); await news('gd', h.gd); assert.equal(seen(), was); O.db.raw.exec(`UPDATE ops_sessions SET seen = ${Date.now() - 49 * H}`); assert.equal((await news('gd', h.gd)).error, 'login');
});

test('leaving: sign-out, lock, lost device, left the company, or a device that no longer exists', async t => {
  const { O, answer, on, push, rung, rows } = await company(t, ['gd', 'gm-0', 'gm-1']), admin = (act, more = {}) => O.call('admin', { cookie: O.as('hc-0'), body: { act, person: 'gm-1', ...more } }), n = () => rows().filter(x => x.p === 'gm-1').length;
  for (const [act, more] of [['out'], ['lock'], ['active', { on: false }], ['invite', { lost: true }]]) { O.db.raw.exec("UPDATE ops_users SET status = 'active'; UPDATE ops_people SET active = 1"); const c = await O.call('admin', { cookie: O.as('hc-0'), body: { act: 'invite', person: 'gm-1' } }); O.users['gm-1'] = await O.join(c.code); await on('gm-1', 'a'); await on('gm-1', 'b'); assert.equal(n(), 2); const r = await admin(act, more); assert.ok(r.ok, act + ' ' + r.error); assert.equal(n(), 0, act); }
  /* signing out here stops this device; "everywhere" stops all of them; the others of the company keep theirs */
  const g = await on('gd', 'gd-1', loud); await on('gd', 'gd-2', loud); await on('gm-0', 'lead', loud); const s = O.as('gd'); O.users.gd = { cookie: s }; assert.ok((await O.call('logout', { cookie: s, body: { all: false, h: g } })).ok); assert.deepEqual(rows().map(x => x.url.split('/').pop()), ['gd-2', 'lead']);
  /* a locked person is not woken even if a row was left behind */
  O.db.raw.exec("UPDATE ops_users SET status = 'locked' WHERE person = 'gm-0'"); await tell(O.env, ['gm-0'], 'w'); assert.deepEqual(await rung(), []); O.db.raw.exec("UPDATE ops_users SET status = 'active' WHERE person = 'gm-0'");
  /* 410: forgotten. 500, or no answer at all: kept, and the saved work is not touched */
  answer.lead = 500; await tell(O.env, ['gm-0'], 'w'); assert.deepEqual(await rung(), ['lead']); assert.equal(rows().length, 2); answer.lead = 410; const l = rows().find(x => x.p === 'gm-0').k.slice(-64); assert.equal((await push('gm-0', { act: 'test', h: l })).error, 'push_gone'); assert.deepEqual(rows().map(x => x.p), ['gd']);
  const old = O.env.PUSH_TEST; await push('gm-0', { act: 'on', url: old + 'x', o: loud }); O.db.raw.exec("UPDATE kv SET v = json_set(v, '$.url', 'http://127.0.0.1:1/x') WHERE v ->> '$.p' = 'gm-0'"); const r = await O.do('hc-0', { op: 'create', team: 'gm', topic: 'x', days: 5 }); assert.equal(r.error, 'forbidden'); await tell(O.env, ['gm-0'], 'w'); assert.equal(rows().length, 2);
  /* a browser nobody opened for 60 days */
  O.db.raw.exec(`UPDATE kv SET at = ${Date.now() - 61 * 24 * H} WHERE k LIKE 'push/gd/%'`); O.db.raw.prepare("INSERT INTO kv VALUES ('meta', '{}', 1)").run(); const jobs = []; await worker.scheduled({ cron: '0 * * * *' }, O.env, { waitUntil: x => jobs.push(x) }); await Promise.allSettled(jobs); assert.deepEqual(rows().map(x => x.p), ['gm-0']); assert.equal(O.n('kv', "k = 'meta'"), 1, 'the data of the Zalo bot is not touched');
});

test('trial message: arrives, is limited, and says that it works', async t => {
  const { O, on, push, news, rung } = await company(t, ['gm-1']), h = await on('gm-1'); assert.ok((await push('gm-1', { act: 'test', h })).ok); assert.deepEqual(await rung(), ['gm-1']); const j = await news('gm-1', h); assert.equal(j.items[0].title, 'Thông báo đã hoạt động'); assert.equal((await push('gm-1', { act: 'test', h })).error, 'push_wait'); assert.deepEqual(await rung(), []);
  O.db.raw.exec("UPDATE kv SET v = json_set(v, '$.t', 1000)"); assert.deepEqual((await news('gm-1', h)).items, []);
});

test('quiet at night: nothing from 21:00 to 7:00 unless the person wants it', async t => {
  const { O, on, rung } = await company(t, ['gm-1', 'gm-2']); await on('gm-1'); await on('gm-2', 'gm-2', loud); const at = h => MON - 8 * H + h * H, both = ['gm-1', 'gm-2'];
  for (const [h, who] of [[7, both], [12, both], [20.99, both], [21, ['gm-2']], [23.5, ['gm-2']], [24, ['gm-2']], [30.99, ['gm-2']], [31, both]]) { await tell(O.env, both, 'w', at(h)); assert.deepEqual(await rung(), who, h + 'h'); }
});

test('the morning summary: the same numbers as the page, once a day, working days, 36 devices at a time', async t => {
  const { O, on, news, rung, rows } = await company(t, ['gd', 'gm-0', 'gm-1', 'gm-2', 'kd-0']), h = await on('gm-1'); await on('gm-2'); await on('kd-0'); await on('gm-0', 'gm-0', { ...loud, m: 0 });
  const pid = await video(O), pj = O.proj(pid), t0 = O.cur(pid), put = (i, x, p = pid) => O.db.raw.prepare('INSERT INTO ops_tasks (id, no, seq, data) VALUES (?, ?, 1, ?)').run('x' + i, 500 + i, JSON.stringify({ ...t0, id: 'x' + i, pid: p, stage: 's' + i, assignee: 'gm-1', reviewer: 'gm-0', status: 'doing', due: MON + 90 * H, ...x })); await rung();
  O.db.raw.prepare('INSERT INTO ops_projects (id, no, seq, data) VALUES (?, 99, 1, ?)').run('pz', JSON.stringify({ ...pj, id: 'pz', status: 'pause' }));
  put(1, { due: MON - H }); put(2, { due: MON - 50 * H, status: 'rework' }); put(3, { due: MON + 3 * H }); put(4, { due: MON + 15.9 * H, status: 'new' }); put(5, { due: MON + 16.1 * H }); put(6, { status: 'review', reviewer: 'gm-1', assignee: 'gm-2' }); put(7, { status: 'done', due: MON - H }); put(8, { due: MON - H }, 'pz'); put(9, { assignee: 'gm-2', due: MON + 200 * H });
  const S = { projects: O.db.raw.prepare('SELECT data FROM ops_projects').all().map(r => JSON.parse(r.data)), tasks: O.db.raw.prepare('SELECT data FROM ops_tasks').all().map(r => JSON.parse(r.data)) }, page = globalThis.W3SSel.selectToday(S, 'gm-1', MON);
  for (const [name, at] of [['Sunday', MON - 24 * H], ['Saturday', MON - 48 * H], ['7:55', MON - 5 * 6e4], ['9:00', MON + H]]) { assert.equal(await morning(O.env, at), null, name); assert.deepEqual(await rung(), [], name); }
  await morning(O.env, MON); assert.deepEqual(await rung(), ['gm-1'], 'who has something late, due today or to decide; not who only has work for next week, not who switched it off'); const m = rows().find(x => x.p === 'gm-1').m; assert.deepEqual(m, { d: '2027-01-04', late: 2, today: 2, judge: 1, n: 6 }); assert.equal(m.late, page.n.late); assert.equal(m.n, page.n.need); assert.equal(m.judge, page.n.review); assert.equal(m.today, page.need.filter(x => x.t.due >= MON && x.t.due < MON + 16 * H).length);
  assert.deepEqual([daily(m).title, daily(m).body], ['Hôm nay của bạn', '2 việc quá hạn, 2 việc đến hạn hôm nay, 1 bản chờ bạn duyệt.']); assert.equal(daily({ late: 0, today: 0, judge: 3, n: 5 }).body, '3 bản chờ bạn duyệt, 2 việc khác đang mở.'); await morning(O.env, MON + 5 * 6e4); assert.deepEqual(await rung(), [], 'once a day'); await morning(O.env, MON + 24 * H); assert.deepEqual(await rung(), ['gm-1'], 'and again the next day'); assert.deepEqual((await news('gm-1', h)).items.filter(x => x.d), [], 'yesterday\'s or tomorrow\'s numbers are never shown');
  /* something arrived during the night: told in the morning although nothing is late */
  O.db.raw.exec(`UPDATE ops_tasks SET data = json_set(data, '$.status', 'done'); INSERT INTO ops_log (id, at, who, op, p) VALUES (9001, ${MON - 9 * H}, 'gd', 'edit', '${pid}'); INSERT INTO ops_notes VALUES ('kd-0', 9001)`); await morning(O.env, MON + 48 * H); assert.deepEqual(await rung(), [], 'two nights ago does not count'); O.db.raw.exec(`UPDATE ops_log SET at = ${MON + 39.5 * H} WHERE id = 9001`); await morning(O.env, MON + 48 * H); assert.deepEqual(await rung(), ['kd-0']);
  /* a whole company: several runs, everybody exactly once */
  const l = W.PEOPLE.slice(0, 90).map(p => p.id); O.db.raw.exec("DELETE FROM kv; UPDATE ops_tasks SET data = json_set(data, '$.status', 'doing', '$.due', 5) WHERE id = 'x1'"); for (const [i, p] of l.entries()) { O.db.raw.prepare("INSERT OR IGNORE INTO ops_users (id, person, status, created) VALUES (?, ?, 'active', 1)").run('uz' + i, p); O.db.raw.prepare('INSERT INTO kv VALUES (?, ?, 1)').run(`push/${p}/${h64(p)}`, JSON.stringify({ url: O.env.PUSH_TEST + p, p, dev: 'x', at: 1, o: loud, m: null, t: 0 })); put(100 + i, { assignee: p, due: MON }); }
  const all = [], sizes = []; for (let i = 0; i < 12; i++) { O.db.st.calls = 0; await morning(O.env, MON + 72 * H + i * 5 * 6e4); const r = await rung(); sizes.push(r.length); all.push(...r); assert.ok(O.db.st.calls + r.length <= 50, 'free plan'); } assert.deepEqual(sizes.slice(0, 4), [36, 36, 18, 0]); assert.deepEqual(all.sort(), [...l].sort());
});
