/* The Zalo bot through the Worker, with a stand-in for Zalo itself. Every request is caught here: a message to a real person is impossible. The keys are made up on the spot. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { d1 } from './d1.mjs';
import worker from '../worker/worker.mjs';
import { office, video } from './office.mjs';
import { readFileSync } from 'node:fs';
import { buildSummary, message, ZALO_MAX } from '../worker/zalo/format.mjs';

const hex = n => randomBytes(n).toString('hex'), hour = () => new Date(Date.now() + 7 * 36e5).getUTCHours();
function bot() {
  const sent = [], reply = { next: null }, env = { DB: d1(), ZALO_BOT_TOKEN: 'test-' + hex(8), ZALO_ADMIN_KEY: 'test-' + hex(6), ZALO_WEBHOOK_SECRET: hex(12), ZALO_SEND_HOUR: String(hour()), ZALO_API_BASE: 'https://zalo.example.test', WORK_KEY: hex(8), ASSETS: { fetch: async () => new Response('', { status: 404 }) } }, real = globalThis.fetch;
  globalThis.fetch = async (u, o) => { assert.ok(String(u).startsWith('https://zalo.example.test/bot'), 'only the stand-in is ever called: ' + String(u).slice(0, 40)); sent.push({ method: String(u).split('/').pop(), ...JSON.parse(o.body) }); const f = reply.next && reply.next(sent.at(-1)); return new Response(f || '{"ok":true,"result":{"message_id":"1"}}'); };
  const call = (p, body, h = {}) => worker.fetch(new Request('https://work.example.test/api/zalo/' + p, { method: 'POST', body: JSON.stringify(body), headers: h }), env);
  const say = (text, chat = 'c1', secret = env.ZALO_WEBHOOK_SECRET) => call('webhook', { event_name: 'message.text.received', message: { chat: { id: chat }, from: { display_name: 'Người thử' }, text } }, { 'x-bot-api-secret-token': secret });
  const hourly = async () => { env.ZALO_SEND_HOUR = String(hour()); /* also when the clock strikes during the test */ const l = []; await worker.scheduled({}, env, { waitUntil: p => l.push(p) }); await Promise.all(l); }; return { sent, reply, env, call, say, hourly, end: () => { globalThis.fetch = real; } };
}

test('Zalo bot: a wrong secret is refused, registering needs the admin key, the daily summary goes out once, leaving stops it', async () => {
  const b = bot(); try {
    assert.equal((await b.say('/id', 'c1', 'wrong')).status, 403); assert.equal(b.sent.length, 0); await b.hourly(); assert.equal(b.sent.length, 0, 'nobody registered: nothing is sent');
    await b.say('/dangky sai-ma'); assert.match(b.sent.at(-1).text, /không đúng/); await b.say('/dangky ' + b.env.ZALO_ADMIN_KEY); assert.match(b.sent.at(-1).text, /Đã đăng ký/); assert.ok(b.sent.every(x => !x.text.includes(b.env.ZALO_ADMIN_KEY)), 'the key is never repeated');
    let n = b.sent.length; await b.hourly(); assert.ok(b.sent.length > n); assert.ok(b.sent.slice(n).every(x => x.chat_id === 'c1')); assert.ok(b.sent.slice(n).every(x => !x.text || x.text.length <= 2000), 'within the length Zalo accepts'); n = b.sent.length; await b.hourly(); assert.equal(b.sent.length, n, 'not twice on one day');
    await b.say('/baocao'); assert.ok(b.sent.length > n); await b.say('/huy'); assert.match(b.sent.at(-1).text, /ngừng gửi/); n = b.sent.length; b.env.DB.raw.prepare("DELETE FROM kv WHERE k LIKE '%meta%'").run(); await b.hourly(); assert.equal(b.sent.length, n, 'nobody left to write to');
  } finally { b.end(); }
});

test('Zalo bot: five wrong keys lock that chat for an hour; the web panel needs the admin key', async () => {
  const b = bot(); try { for (let i = 0; i < 5; i++) await b.say('/dangky doan-' + i, 'c9'); await b.say('/dangky ' + b.env.ZALO_ADMIN_KEY, 'c9'); assert.match(b.sent.at(-1).text, /quá nhiều lần/); assert.equal((await b.call('status', {})).status, 401); const s = await (await b.call('status', {}, { 'x-admin-key': b.env.ZALO_ADMIN_KEY })).json(); assert.equal(s.ok, true); assert.ok(!JSON.stringify(s).includes(b.env.ZALO_BOT_TOKEN)); } finally { b.end(); }
});

test('real operation never reaches the bot: a project is given, handed in, sent back and approved without one Zalo message', async () => {
  const b = bot(), O = office(); try { Object.assign(O.env, { ZALO_BOT_TOKEN: b.env.ZALO_BOT_TOKEN, ZALO_API_BASE: b.env.ZALO_API_BASE, ZALO_CHAT_IDS: 'c1' }); await O.first(); await O.add('gd', 'gm-0', 'gm-1', 'gm-2'); const id = await video(O); assert.ok((await O.judge('gd', await O.hand(id), 'approve')).ok); assert.ok((await O.judge('gm-0', await O.hand(id), 'rework', 'Cần rõ hơn')).ok); assert.equal(O.cur(id).status, 'rework'); assert.equal(b.sent.length, 0); } finally { b.end(); }
});

/* every style run must sit on real characters, in order, with a code Zalo documents */
const CODES = new Set(['b', 'i', 'u', 's', 'f_13', 'f_15', 'f_18', 'f_20', 'c_050a19', 'c_15a85f', 'c_f7b503', 'c_f27806', 'c_db342e']);
const sound = m => { let at = 0; assert.ok(m.text.length > 0 && m.text.length <= ZALO_MAX, m.text.length + ' characters'); for (const r of m.styles) { assert.ok(r.start >= at && r.len > 0 && r.start + r.len <= m.text.length, JSON.stringify(r)); at = r.start + r.len; assert.ok(r.st.every(c => CODES.has(c)), r.st.join()); assert.ok(!m.text.slice(r.start, at).includes('\n')); } return m; };
const bold = m => m.styles.filter(r => r.st.includes('b')).map(r => m.text.slice(r.start, r.start + r.len));
const T = Date.parse('2026-12-23T09:30:00+07:00'), vid = (i, status, o = {}) => ({ id: 'v' + i, code: 'VID-' + String(i).padStart(3, '0'), team: 'gm', teamName: 'Gaming', topic: 'Đề tài số ' + i, status, step: 'Dựng', t0: T + i, t1: 0, ...o });
const goal = (status, o = {}) => ({ id: 'g' + status, goal: 'Lập kế hoạch quý', status, tasks: 6, doneTasks: status === 'done' ? 6 : 2, agents: 4, summary: 'Tóm tắt', report: '', t0: T, t1: 0, ...o }), day = o => ({ v: 1, date: '2026-12-23', dev: 'a', videos: [], goals: [], monthly: [], people: {}, events: 0, first: T, last: T + 36e5, ...o });

test('Zalo report: the result first, then what needs a look, then what is done; no emoji, no drawn lines, no word cut in half', () => {
  const report = '• Kết luận: ' + 'chọn nội dung theo số liệu của kênh '.repeat(9) + '\n• Đã hoàn thành 6/6 việc: A, B\n• Tiếp theo: Mai theo dõi KPI 48 giờ';
  const m = sound(buildSummary([day({ videos: [vid(1, 'Hoàn tất'), vid(2, 'Đã dừng'), vid(3, 'Đang chạy')], goals: [goal('done', { report }), goal('run')], people: { Mai: 3, An: 1 } })], '2026-12-23', { prev: [day({ goals: [goal('done'), goal('stop')] })] })), at = x => { const i = m.text.indexOf(x); assert.ok(i >= 0, x + '\n' + m.text); return i; };
  assert.ok(at('2 việc đã xong, 2 việc đang làm, 1 việc cần xem lại.') < at('Số liệu chính')); assert.ok(at('Số liệu chính') < at('Cần xem lại (1)')); assert.ok(at('Cần xem lại (1)') < at('Đã xong (2)')); assert.ok(at('Đã xong (2)') < at('Đang làm (2)')); at('Thứ Tư, 23/12/2026'); at('1/2 (hôm qua 1/2)'); at('Mai (3 việc)'); at('VID-002, nhóm Gaming, dừng ở bước Dựng'); at('Tiếp theo: Mai theo dõi KPI 48 giờ.'); at('Số liệu mô phỏng');
  assert.ok(!/\p{Extended_Pictographic}|[━▰▱▸]/u.test(m.text), m.text); const l = m.text.split('\n').find(x => x.startsWith('Kết luận: ')); assert.match(l, /(chọn|nội|dung|theo|số|liệu|của|kênh)…$/); assert.ok(bold(m).includes('Báo cáo công việc ngày') && bold(m).includes('Lập kế hoạch quý'));
});

test('Zalo report: an empty day, a report written by Claude, and the busiest day all give a sound message', () => {
  assert.match(sound(buildSummary([], '2026-12-23')).text, /chưa ghi nhận công việc nào/);
  const free = '**1) Kết luận chính:**\n- Tăng ngân sách kênh Gaming\n**2) Quyết định và phân công:** An dựng bản thử'; const m = sound(buildSummary([day({ goals: [goal('done', { report: free })] })], '2026-12-23')); assert.match(m.text, /Kết luận: Tăng ngân sách kênh Gaming\.\nTiếp theo: An dựng bản thử\./); assert.ok(!m.text.includes('*'));
  const long = '👩‍💻 ' + 'rất dài '.repeat(14), st = ['Hoàn tất', 'Đang chạy', 'Đã dừng'], big = day({ videos: Array.from({ length: 200 }, (_, i) => vid(i, st[i % 3], { topic: long + i, teamName: 'Nhóm có tên rất dài số ' + i % 9 })), goals: Array.from({ length: 50 }, (_, i) => goal(['done', 'run', 'stop'][i % 3], { goal: long + long, report: '• Kết luận: ' + long.repeat(5) })), monthly: [{ at: T, text: '• Đề xuất: ' + long.repeat(4) }], people: Object.fromEntries(Array.from({ length: 120 }, (_, i) => ['Người ' + i, 1])) });
  const b = sound(buildSummary([big, big], '2026-12-23')); assert.match(b.text, /Và \d+ việc khác\./); assert.match(b.text, /Gõ \/baocao/, 'the end is not cut off'); assert.ok(!/[\uD800-\uDBFF](?![\uDC00-\uDFFF])/.test(b.text), 'no half character');
  sound(message(['x'.repeat(1990), ['y', ['z'.repeat(50), ['b']]]]));
});

test('Zalo bot: styles go beside the text; if Zalo refuses them the same words go out once without; no dead download link', async () => {
  const b = bot(); try {
    await b.say('/dangky ' + b.env.ZALO_ADMIN_KEY); const n = b.sent.length; for (const c of ['/baocao', '/sanpham', '/id', '/gi-do']) await b.say(c); const l = b.sent.slice(n); assert.equal(l.length, 4); for (const x of l) { assert.equal(x.method, 'sendMessage'); assert.equal(x.chat_id, 'c1'); sound({ text: x.text, styles: x.text_styles }); assert.ok(!/\p{Extended_Pictographic}/u.test(x.text), x.text); }
    assert.match(l[1].text, /https:\/\/work\.example\.test\/du-an\.html/); assert.ok(!l[1].text.includes('.zip')); assert.match(l[3].text, /\/baocao: nhận báo cáo hôm nay/);
    b.reply.next = x => (x.text_styles ? '{"ok":false,"error_code":400,"description":"bad text_styles"}' : ''); await b.say('/baocao'); const [a, c] = b.sent.slice(n + 4); assert.equal(b.sent.length, n + 6); assert.ok(a.text_styles && !c.text_styles); assert.equal(a.text, c.text);
    b.reply.next = () => '{"ok":false,"error_code":429,"description":"quota"}'; await b.say('/baocao'); assert.equal(b.sent.length, n + 7, 'any other refusal is not sent again');
  } finally { b.end(); }
});

test('Zalo report: the preview in the 3D office is written by the very same code', () => {
  const lib = readFileSync(new URL('../worker/zalo/format.mjs', import.meta.url), 'utf8').replace(/^export /gm, '').trim(); assert.ok(readFileSync(new URL('../public/index.html', import.meta.url), 'utf8').includes(lib), 'copy worker/zalo/format.mjs into index.html again');
});
