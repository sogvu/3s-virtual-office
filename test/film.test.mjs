/* Finished videos on Zalo: who hears about which one, and that nothing leaves without an administrator's switch. Zalo is a stand-in inside this process: a message to a real person is impossible. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { office, video, rid, worker } from './office.mjs';
import { isFilm, card, recent, MOST } from '../worker/film.mjs';

const hex = n => randomBytes(n).toString('hex');
async function studio(t, people = ['gd', 'gm-0', 'gm-1', 'gm-2']) {
  const O = office(), sent = [], z = { answer: () => ({ ok: true, result: {} }) }, real = globalThis.fetch; t.after(() => { globalThis.fetch = real; });
  Object.assign(O.env, { ZALO_BOT_TOKEN: 'test-' + hex(8), ZALO_ADMIN_KEY: 'test-' + hex(6), ZALO_WEBHOOK_SECRET: hex(12), ZALO_API_BASE: 'https://zalo.example.test' });
  globalThis.fetch = async (u, o) => { assert.ok(String(u).startsWith('https://zalo.example.test/bot'), 'only the stand-in is ever called'); const m = { method: String(u).split('/').pop(), ...JSON.parse(o.body) }; sent.push(m); const a = await z.answer(m); return new Response(JSON.stringify(a)); };
  await O.first(); await O.add(...people);
  const say = async (text, chat = 'chat-1', name = 'Sếp') => { await worker.fetch(new Request(O.origin + '/api/zalo/webhook', { method: 'POST', headers: { 'x-bot-api-secret-token': O.env.ZALO_WEBHOOK_SECRET }, body: JSON.stringify({ event_name: 'message.text.received', message: { chat: { id: chat }, from: { display_name: name }, text } }) }), O.env); return sent.at(-1).text; };
  const join = (chat, name) => say('/dangky ' + O.env.ZALO_ADMIN_KEY, chat, name), list = async () => (await O.call('admin', { cookie: O.as('hc-0') })).zalo, turn = async (on, name = 'Sếp', who = 'hc-0') => O.call('admin', { cookie: O.as(who), body: { act: 'zalo', h: (await list()).list.find(x => x.name === name).h, on } });
  const news = async () => { await O.settle(); return sent.splice(0); }, step = async (pid, o) => { const x = await O.hand(pid, o), r = await O.judge(x.reviewer, x, 'approve'); assert.ok(r.ok, r.error); return x; };
  return { O, z, sent, say, join, list, turn, news, step };
}
/* styles sit on real characters, in order */
const sound = m => { let at = 0; assert.ok(m.text.length > 0 && m.text.length <= 2000, String(m.text.length)); for (const r of m.text_styles || m.styles) { assert.ok(r.start >= at && r.len > 0 && r.start + r.len <= m.text.length); at = r.start + r.len; } return m; };

test('a finished video reaches only the person an administrator switched on, once, with its name and link', async t => {
  const { O, join, list, turn, news, step } = await studio(t); await join('chat-1', 'Sếp'); await join('chat-2', 'Kế toán'); await news();
  const a = await list(); assert.equal(a.on, true); assert.deepEqual(a.list.map(x => [x.name, x.v]), [['Sếp', false], ['Kế toán', false]]); assert.ok(!JSON.stringify(a).includes('chat-1'), 'the chat number stays on the server');
  assert.equal((await O.call('admin', { cookie: O.as('gd'), body: { act: 'zalo', h: a.list[0].h, on: true } })).error, 'forbidden'); assert.equal((await O.call('admin', { cookie: O.as('hc-0'), body: { act: 'zalo', h: 'x', on: true } })).error, 'not_found'); assert.deepEqual(await news(), []);
  assert.ok((await turn(true)).ok); let l = await news(); assert.deepEqual(l.map(x => x.chat_id), ['chat-1']); assert.match(l[0].text, /^Đã bật báo video/); assert.ok((await turn(true)).ok); assert.deepEqual(await news(), [], 'pressing twice says it once'); assert.deepEqual((await list()).list.map(x => x.v), [true, false]);
  O.db.raw.prepare("UPDATE ops_people SET name = 'Trần Bình An' WHERE id IN ('gm-1', 'gm-2')").run(); const pid = await video(O, 'Hậu trường gói bánh chưng Tết'), got = {};
  while (O.proj(pid).status !== 'accept' && O.cur(pid).k !== 'report48') { const x = await step(pid), m = await news(); if (m.length) got[x.k] = m; }
  assert.deepEqual(Object.keys(got), ['edit', 'publish'], 'the plan, the script, the thumbnail and the title are not videos'); assert.ok(Object.values(got).every(m => m.length === 1 && m[0].chat_id === 'chat-1'));
  const e = sound(got.edit[0]).text.split('\n'); assert.equal(e[0], 'Video đã xong'); assert.equal(e[1], 'Hậu trường gói bánh chưng Tết'); assert.match(e[2], /^Nhóm Gaming, Trần Bình An làm, .+ duyệt lúc \d\d:\d\d\.$/); assert.match(e.at(-1), /^https:\/\/drive\.example\.com\/t-?[a-z0-9-]+$/i); assert.match(got.publish[0].text, /^Video đã đăng\n/);
  const log = (await O.call('admin', { cookie: O.as('hc-0') })).log.filter(x => /zalo/.test(x.op)); assert.deepEqual(log.map(x => [x.who, x.op, x.d.name]), [['hc-0', 'zalo', 'Sếp']]);
});

test('sent back, repeated, switched off or left: no message', async t => {
  const { O, say, join, list, turn, news, step } = await studio(t); await join('chat-1', 'Sếp'); await turn(true); const pid = await video(O); while (O.cur(pid).k !== 'edit') await step(pid); await news();
  let x = await O.hand(pid); assert.ok((await O.judge(x.reviewer, x, 'rework', 'Nhạc quá to')).ok); assert.deepEqual(await news(), [], 'sent back'); x = await O.hand(pid, { url: 'https://drive.example.com/v2' });
  const req = rid(), ok = { op: 'approve', t: x.id, ver: x.ver, sub: x.id + '.' + (x.rev + 1), note: '' }; assert.ok((await O.do(x.reviewer, ok, req)).ok); const l = await news(); assert.equal(l.length, 1); assert.match(l[0].text, /\/v2$/, 'the approved version, not the first one'); assert.ok((await O.do(x.reviewer, ok, req)).again); assert.deepEqual(await news(), [], 'the same command again');
  const p2 = await video(O); while (O.cur(p2).k !== 'edit') await step(p2); await news(); assert.ok((await turn(false)).ok); await step(p2); assert.deepEqual(await news(), [], 'switched off'); await turn(true); await say('/huy'); await news(); while (O.cur(p2).k !== 'report48') await step(p2); assert.deepEqual(await news(), [], 'left the bot');
  await join('chat-1', 'Sếp'); assert.deepEqual((await list()).list.map(y => y.v), [false], 'coming back does not switch it on again');
});

test('Zalo refuses or is down: nothing is switched on, and the approval is saved all the same', async t => {
  const { O, z, join, list, turn, news, step } = await studio(t); await join('chat-1', 'Sếp'); await news(); const good = z.answer;
  z.answer = () => ({ ok: false, error_code: 403, description: 'blocked' }); assert.equal((await turn(true)).error, 'zalo_fail'); assert.equal((await list()).list[0].v, false); z.answer = good; assert.ok((await turn(true)).ok); const pid = await video(O); while (O.cur(pid).k !== 'edit') await step(pid); await news();
  z.answer = () => { throw new Error('network'); }; const x = await step(pid); await news(); assert.equal(O.task(x.id).status, 'done'); assert.equal(O.cur(pid).k, 'thumb');
  z.answer = m => m.text_styles ? { ok: false, error_code: 400, description: 'styles' } : { ok: true }; while (O.cur(pid).k !== 'report48') await step(pid); const l = await news(); assert.equal(l.length, 2); assert.equal(l[0].text, l[1].text, 'the same words once more without styles');
  delete O.env.ZALO_BOT_TOKEN; assert.equal((await list()).on, false); const p2 = await video(O); while (O.cur(p2).k !== 'thumb') await step(p2); assert.deepEqual(await news(), [], 'no bot, no request');
});

test('/video answers only who was switched on, newest first, and never cuts a link', async t => {
  const { O, say, join, turn, step } = await studio(t); assert.match(await say('/video'), /chưa đăng ký/); await join('chat-1', 'Sếp'); assert.match(await say('/video'), /Chưa bật báo video/); assert.match(await say('/giup'), /\/video/); await turn(true); assert.match(await say('/video'), /Chưa có video nào được duyệt/);
  for (let i = 1; i <= 6; i++) { const pid = await video(O, `Tập ${i} ` + 'rất dài '.repeat(12)); while (O.cur(pid).k !== 'edit') await step(pid); await step(pid, { url: `https://drive.example.com/tap-${i}-` + 'x'.repeat(420) }); }
  const m = await say('/VIDEO'), links = m.split('\n').filter(x => x.startsWith('https://')); assert.ok(m.length <= 2000); assert.ok(links.length >= 2 && links.length <= 5, String(links.length)); assert.ok(links.every(x => x.length === 'https://drive.example.com/tap-1-'.length + 420), 'whole links'); assert.match(links[0], /tap-6-/); assert.match(links[1], /tap-5-/); sound(await recent(O.db));
  O.db.raw.exec("UPDATE ops_subs SET url = ''"); assert.match(await say('/video'), /Chưa có video/);
});

test('what counts as a video', () => {
  const D = 'https://drive.google.com/file/d/abc/view', Y = 'https://www.youtube.com/watch?v=abc';
  for (const [k, n, u] of [['edit', 'Dựng video', D], ['publish', 'Đăng video', Y], ['post', 'Hậu kỳ & highlight', D], ['record', 'Quay & dựng bài học', D], ['quick', 'Cắt clip 30 giây', D], ['quick', 'Video chúc Tết', D], ['quick', 'Làm lại đoạn cuối', 'https://youtu.be/abc'], ['quick', 'Bản cuối', 'https://cdn.example.com/a/b.mp4?x=1'], ['kv', 'Key visual & TVC', Y], ['step3', 'Quay video phỏng vấn', D], ['quick', 'Dựng bản dọc', 'https://www.tiktok.com/@a/video/1']]) assert.ok(isFilm(k, n, u), n + ' ' + u);
  for (const [k, n, u] of [['edit', 'Dựng video', ''], ['idea', 'Lên ý tưởng', Y], ['script', 'Viết kịch bản', D], ['thumb', 'Thiết kế thumbnail', D], ['kv', 'Key visual & TVC', D], ['quick', 'Viết kịch bản video', D], ['quick', 'Sửa tiêu đề video', Y], ['quick', 'Kế hoạch video quý 1', 'https://docs.google.com/document/d/a'], ['quick', 'Báo giá quà Tết', D], ['quick', 'Bảng chấm công', 'https://example.com/a.pdf'], ['quick', 'videogame', D]]) assert.ok(!isFilm(k, n, u), n + ' ' + u);
});

test('many receivers: never more than ten messages for one video, so the free plan is not exceeded', async t => {
  const { O, join, list, turn, news, step } = await studio(t); for (let i = 0; i < MOST + 2; i++) await join('chat-' + i, 'Người ' + i); for (let i = 0; i < MOST; i++) assert.ok((await turn(true, 'Người ' + i)).ok); assert.equal((await turn(true, 'Người ' + MOST)).error, 'too_many'); assert.equal((await list()).list.filter(x => x.v).length, MOST); await news();
  const pid = await video(O); while (O.cur(pid).k !== 'edit') await step(pid); await news(); await step(pid); const l = await news(); assert.equal(l.length, MOST); assert.equal(new Set(l.map(x => x.chat_id)).size, MOST); sound(card({ k: 'edit', topic: 'x'.repeat(120), team: 'Gaming', by: 'A', who: 'B', when: '10:00', url: 'https://a.example/' + 'y'.repeat(480) }));
});
