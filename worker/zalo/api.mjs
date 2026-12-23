/* HTTP API for the Zalo bot
   POST /api/zalo/report   (x-admin-key) – save today's work journal; {send:true} also sends the summary now
   POST /api/zalo/status   (x-admin-key) – bot / recipients / schedule status for the web panel
   POST /api/zalo/setup    (x-admin-key) – point the Zalo bot's webhook at this site
   POST /api/zalo/webhook  (Zalo)        – messages sent to the bot: /dangky <mã>, /baocao, /huy, /id */
import {
  json, checkKey, adminReady, env, zalo, sanitizeJournal, saveJournal, sendSummary, sendText, secretOk, newWebhookSecret,
  getSubs, setSubs, recipients, getMeta, setMeta, sendHour, vnDate, store, siteUrl, sendProduct
} from './core.mjs';

const MAX_BODY = 96 * 1024;
async function readJson(req) {
  const t = await req.text();
  if (t.length > MAX_BODY) throw Object.assign(new Error('too_large'), { status: 413 });
  try { return t ? JSON.parse(t) : {}; } catch { throw Object.assign(new Error('bad_json'), { status: 400 }); }
}

export default async (req) => {
  const route = new URL(req.url).pathname.replace(/^\/api\/zalo\/?/, '').replace(/\/+$/, '');
  if (req.method !== 'POST') return json({ ok: false, error: 'method' }, 405);
  try {
    if (route === 'webhook') return await webhook(req);
    if (!adminReady()) return json({ ok: false, error: 'no_admin_key', server: true }, 503);
    if (!checkKey(req.headers.get('x-admin-key') || '')) return json({ ok: false, error: 'bad_key', server: true }, 401);
    if (route === 'report') return await report(req);
    if (route === 'status') return await status();
    if (route === 'setup') return await setup(req);
    if (route === 'product') return await product(req);
    return json({ ok: false, error: 'not_found' }, 404);
  } catch (e) {
    return json({ ok: false, error: e.message || 'error' }, e.status || 500);
  }
};

async function report(req) {
  const body = await readJson(req);
  const j = sanitizeJournal(body.journal);
  if (!j) return json({ ok: false, error: 'bad_journal' }, 400);
  if (j.date !== vnDate() && j.date !== vnDate(new Date(Date.now() - 864e5))) return json({ ok: false, error: 'old_date' }, 400);
  await saveJournal(j);
  if (!body.send) return json({ ok: true, saved: true });
  if (!env('ZALO_BOT_TOKEN')) return json({ ok: false, error: 'no_token' }, 503);
  if (!(await recipients()).length) return json({ ok: false, error: 'no_recipients' }, 409);
  const r = await sendSummary(j.date);
  return json({ ok: r.sent > 0, sent: r.sent, recipients: r.recipients, failed: r.failed });
}

async function status() {
  const out = { ok: true, server: true, token: !!env('ZALO_BOT_TOKEN'), sendHour: sendHour(), bot: null, webhook: null };
  if (out.token) {
    const me = await zalo('getMe', {});
    out.bot = me.ok ? { name: me.result?.account_name || '', id: me.result?.id || '' } : { error: `${me.error_code || ''} ${me.description || ''}`.trim() };
    const wh = await zalo('getWebhookInfo', {});
    if (wh.ok) out.webhook = { url: wh.result?.url || '', ours: (wh.result?.url || '').endsWith('/api/zalo/webhook') };
  }
  out.subscribers = (await getSubs()).map(s => s.name || 'Không tên');
  out.extraIds = env('ZALO_CHAT_IDS').split(',').filter(s => s.trim()).length;
  const m = await getMeta();
  out.lastSent = m.lastSent || '';
  return json(out);
}

async function setup(req) {
  if (!env('ZALO_BOT_TOKEN')) return json({ ok: false, error: 'no_token' }, 503);
  const site = (env('URL') || new URL(req.url).origin).replace(/\/+$/, '');
  if (!site.startsWith('https://')) return json({ ok: false, error: 'need_https', url: site }, 400);
  const url = site + '/api/zalo/webhook';
  const r = await zalo('setWebhook', { url, secret_token: await newWebhookSecret() });
  return json({ ok: !!r.ok, url, verification: r.result?.verification?.outcome || '', error: r.ok ? '' : `${r.error_code || ''} ${r.description || ''}`.trim() }, r.ok ? 200 : 502);
}

async function product(req) {
  if (!env('ZALO_BOT_TOKEN')) return json({ ok: false, error: 'no_token' }, 503);
  const r = await sendProduct(siteUrl(req));
  if (!r.recipients) return json({ ok: false, error: 'no_recipients' }, 400);
  return json({ ok: r.sent > 0, sent: r.sent, recipients: r.recipients, failed: r.failed });
}

/* ---------- messages sent to the bot ---------- */
const HELP = 'Bot 3S Office gửi tóm tắt công việc văn phòng mỗi ngày.\n\nLệnh:\n/dangky <mã quản trị> – nhận tóm tắt hằng ngày (gõ mã không cần dấu < >)\n/baocao – xem tóm tắt hôm nay ngay\n/sanpham – nhận link sản phẩm và bản cài đặt\n/huy – ngừng nhận\n/id – xem mã cuộc trò chuyện';
async function webhook(req) {
  if (!await secretOk(req.headers.get('x-bot-api-secret-token') || '')) return json({ ok: false }, 403);
  const body = await readJson(req);
  const msg = body.message || {};
  const chatId = String(msg.chat?.id || '');
  if (!chatId || body.event_name !== 'message.text.received') return json({ ok: true });
  const name = String(msg.from?.display_name || '').slice(0, 40);
  const text = String(msg.text || '').trim();
  const [cmd0, ...rest] = text.split(/\s+/);
  const cmd = cmd0.toLowerCase().replace(/^\//, '');
  const subs = await getSubs();
  const isSub = subs.some(s => s.id === chatId);

  if (cmd === 'dangky' || cmd === 'đăngký' || cmd === 'dang-ky') {
    const st = await store();
    const fk = 'fail/' + chatId.replace(/[^\w.-]/g, '').slice(0, 40);
    const f = (await st.get(fk, { type: 'json' })) || { n: 0, until: 0 };
    if (f.until > Date.now()) { await sendText(chatId, '⏳ Bạn nhập sai mã quá nhiều lần. Thử lại sau 1 giờ.'); return json({ ok: true }); }
    // accept "/dangky <code>", "/dangky code", quotes, or extra words after the code
    const strip = v => v.replace(/^[<«"'“‘\[(]+|[>»"'”’\])]+$/g, '').trim();
    const full = rest.join(' ').trim();
    const tries = [...new Set([full, strip(full), strip(rest[0] || ''), strip(full.split(/\s+[-–—:]\s+/)[0] || '')])].filter(Boolean);
    if (!tries.some(v => checkKey(v))) {
      f.n++; if (f.n >= 5) { f.n = 0; f.until = Date.now() + 3600e3; }
      await st.setJSON(fk, f);
      await sendText(chatId, '❌ Mã quản trị không đúng. Gõ /dangky rồi dấu cách rồi mã, ví dụ: /dangky ma-cua-ban (không cần dấu < >). Sai 5 lần sẽ bị khoá 1 giờ.');
      return json({ ok: true });
    }
    await st.delete(fk);
    if (!isSub) { subs.push({ id: chatId, name, at: Date.now() }); await setSubs(subs); }
    await sendText(chatId, `✅ Đã đăng ký! Bot sẽ gửi tóm tắt công việc lúc ${String(sendHour()).padStart(2, '0')}:00 mỗi ngày.\nGõ /baocao để xem ngay bản hôm nay.`);
  } else if (cmd === 'huy' || cmd === 'hủy') {
    if (isSub) await setSubs(subs.filter(s => s.id !== chatId));
    await sendText(chatId, isSub ? '👋 Đã ngừng gửi tóm tắt cho bạn.' : 'Bạn chưa đăng ký.');
  } else if (cmd === 'baocao' || cmd === 'báocáo') {
    if (!isSub) await sendText(chatId, 'Bạn chưa đăng ký. Gõ: /dangky <mã quản trị>');
    else await sendSummary(vnDate(), chatId);
  } else if (cmd === 'sanpham' || cmd === 'sảnphẩm') {
    if (!isSub) await sendText(chatId, 'Bạn chưa đăng ký. Gõ: /dangky <mã quản trị>');
    else await sendProduct(siteUrl(req), chatId);
  } else if (cmd === 'id') {
    await sendText(chatId, 'Mã cuộc trò chuyện (chat_id): ' + chatId);
  } else {
    await sendText(chatId, HELP);
  }
  return json({ ok: true });
}

export const config = { path: '/api/zalo/*' };
