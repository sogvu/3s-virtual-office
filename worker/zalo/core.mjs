/* Shared server code for the Zalo bot: settings, storage, Zalo API calls, auth, journal sanitising.
   Secrets are only read from environment variables (never stored in the web page):
     ZALO_BOT_TOKEN   – token Zalo sent you when you created the bot
     ZALO_ADMIN_KEY   – a password you choose (≥ 8 characters); the web page and /dangky use it
   Optional: ZALO_SEND_HOUR (0–23, Vietnam time, default 18), ZALO_CHAT_IDS (extra chat ids, comma separated) */
import { randomBytes, createHash, createHmac, timingSafeEqual } from 'node:crypto';
import { buildSummary, vnDate, vnHour } from './format.mjs';

export { buildSummary, vnDate, vnHour };

export const env = k => {
  const cf = globalThis.__ENV; if (cf) { const v = cf[k]; return v == null ? '' : String(v); } /* Cloudflare Worker bindings */
  return (typeof process !== 'undefined' && process.env?.[k]) ?? '';
};
const apiBase = () => (env('ZALO_API_BASE') || 'https://bot-api.zaloplatforms.com').replace(/\/+$/, '');
export const sendHour = () => { const h = parseInt(env('ZALO_SEND_HOUR'), 10); return h >= 0 && h <= 23 ? h : 18; };

export async function store() {
  if (globalThis.__KV) return globalThis.__KV; /* Cloudflare: D1-backed store set by the Worker */
  if (globalThis.__zaloStore) return globalThis.__zaloStore; // test hook
  throw new Error('no_store'); // set globalThis.__KV (see worker.mjs) before calling
}

export async function zalo(method, body) {
  const token = env('ZALO_BOT_TOKEN');
  if (!token) return { ok: false, error_code: 'no_token', description: 'Chưa đặt ZALO_BOT_TOKEN trên máy chủ' };
  try {
    const r = await fetch(`${apiBase()}/bot${token}/${method}`, {
      method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body || {}),
      signal: AbortSignal.timeout(15000)
    });
    const j = await r.json().catch(() => null);
    const out = j && typeof j === 'object' ? j : { ok: false, error_code: r.status, description: 'HTTP ' + r.status };
    /* log failures without the token: method, error code and Zalo's message, plus the token's shape */
    if (!out.ok) console.log('zalo_fail', method, out.error_code, String(out.description || '').slice(0, 120), 'tokenLen=' + token.length, 'hasColon=' + token.includes(':'));
    return out;
  } catch (e) {
    console.log('zalo_fail', method, 'network', String(e && e.message || e).slice(0, 120));
    return { ok: false, error_code: 'network', description: String(e && e.message || e).slice(0, 120) };
  }
}

const sha = s => createHash('sha256').update(String(s)).digest();
export function adminReady() { return env('ZALO_ADMIN_KEY').length >= 8; }
export function checkKey(given) {
  const admin = env('ZALO_ADMIN_KEY');
  if (admin.length < 8 || typeof given !== 'string' || !given) return false;
  return timingSafeEqual(sha(given), sha(admin));
}
/* webhook secret is derived from the admin key, so no third secret is needed */
export function webhookSecret() {
  const own = env('ZALO_WEBHOOK_SECRET'); // set this if you type the webhook into Zalo Bot Creator by hand
  if (own.length >= 8 && own.length <= 256) return own;
  return createHmac('sha256', env('ZALO_ADMIN_KEY') || 'unset').update('zalo-webhook-v1').digest('hex').slice(0, 48);
}
// Secret sent to Zalo by setWebhook. A random one is stored in Blobs, so changing ZALO_ADMIN_KEY no longer breaks the webhook.
export async function newWebhookSecret() {
  const own = env('ZALO_WEBHOOK_SECRET');
  if (own.length >= 8 && own.length <= 256) return own;
  const secret = randomBytes(24).toString('hex');
  await setMeta({ ...(await getMeta()), whSecret: secret });
  return secret;
}
export async function secretOk(header) {
  if (!adminReady() || typeof header !== 'string' || !header) return false;
  const ok = v => typeof v === 'string' && v.length >= 8 && timingSafeEqual(sha(header), sha(v));
  if (ok(webhookSecret())) return true; // ZALO_WEBHOOK_SECRET, or the legacy admin-key-derived secret
  return ok((await getMeta()).whSecret);
}

/* ---------- journal storage ---------- */
const S = (v, n) => String(v ?? '').slice(0, n);
const N = v => (Number.isFinite(Number(v)) ? Math.max(0, Math.floor(Number(v))) : 0);
const VID_ST = new Set(['Hoàn tất', 'Đang chạy', 'Đã dừng']), GOAL_ST = new Set(['done', 'run', 'stop']);
export function sanitizeJournal(j) {
  if (!j || typeof j !== 'object') return null;
  const date = S(j.date, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
  const dev = S(j.dev, 24).replace(/[^a-z0-9]/gi, '') || 'x';
  const arr = (a, n) => (Array.isArray(a) ? a.slice(-n) : []);
  const people = {};
  for (const [k, v] of Object.entries(j.people && typeof j.people === 'object' ? j.people : {}).slice(0, 120)) people[S(k, 40)] = N(v);
  return {
    v: 1, date, dev,
    videos: arr(j.videos, 200).map(v => ({ id: S(v.id, 40), code: S(v.code, 16), team: S(v.team, 8), teamName: S(v.teamName, 40), topic: S(v.topic, 120), format: S(v.format, 40), status: VID_ST.has(v.status) ? v.status : 'Đang chạy', step: S(v.step, 40), t0: N(v.t0), t1: N(v.t1) })),
    goals: arr(j.goals, 50).map(g => ({ id: S(g.id, 40), goal: S(g.goal, 200), status: GOAL_ST.has(g.status) ? g.status : 'run', tasks: N(g.tasks), doneTasks: N(g.doneTasks), agents: N(g.agents), summary: S(g.summary, 300), report: S(g.report, 600), t0: N(g.t0), t1: N(g.t1) })),
    monthly: arr(j.monthly, 10).map(m => ({ at: N(m.at), text: S(m.text, 800) })),
    people, events: N(j.events), first: N(j.first), last: N(j.last)
  };
}
export async function saveJournal(j) { const st = await store(); await st.setJSON(`day/${j.date}/${j.dev}`, j); }
export async function journalsFor(date) {
  const st = await store();
  const { blobs } = await st.list({ prefix: `day/${date}/` });
  const out = [];
  for (const b of blobs.slice(0, 50)) { const j = await st.get(b.key, { type: 'json' }); if (j) out.push(j); }
  return out;
}
export async function pruneJournals(keepDays = 30) {
  const st = await store(), limit = vnDate(new Date(Date.now() - keepDays * 864e5));
  const { blobs } = await st.list({ prefix: 'day/' });
  for (const b of blobs) if (b.key.slice(4, 14) < limit) await st.delete(b.key);
}

/* ---------- recipients ---------- */
export async function getSubs() { const st = await store(); return (await st.get('subscribers', { type: 'json' })) || []; }
export async function setSubs(list) { const st = await store(); await st.setJSON('subscribers', list.slice(0, 20)); }
export async function recipients() {
  const ids = new Set((await getSubs()).map(s => s.id));
  for (const x of env('ZALO_CHAT_IDS').split(',').map(s => s.trim()).filter(Boolean)) ids.add(x);
  return [...ids];
}
export async function getMeta() { const st = await store(); return (await st.get('meta', { type: 'json' })) || {}; }
export async function setMeta(m) { const st = await store(); await st.setJSON('meta', m); }

export async function sendText(chatId, text) { return zalo('sendMessage', { chat_id: String(chatId), text: String(text).slice(0, 2000) }); }

/* build today's (or a given day's) summary and send it to every recipient */
export async function sendSummary(date = vnDate(), only = null) {
  const prevDate = vnDate(new Date(Date.parse(date + 'T12:00:00+07:00') - 864e5));
  let prev = null; try { prev = await journalsFor(prevDate); if (!prev.length) prev = null; } catch (e) { prev = null; }
  const text = buildSummary(await journalsFor(date), date, { prev });
  const ids = only ? [only] : await recipients();
  const res = [];
  for (const id of ids) { const r = await sendText(id, text); res.push({ id, ok: !!r.ok, error: r.ok ? '' : `${r.error_code || ''} ${r.description || ''}`.trim() }); }
  return { text, sent: res.filter(r => r.ok).length, failed: res.filter(r => !r.ok), recipients: ids.length };
}

/* product announcement: link to the installable web app */
export function siteUrl(req) { return (env('URL') || (req ? new URL(req.url).origin : '')).replace(/\/+$/, ''); }
export function productText(site) {
  return [
    '📦 3S GROUP 3D – VĂN PHÒNG AI AGENT',
    'Phiên bản ' + vnDate().split('-').reverse().join('/'),
    '',
    '🌐 Mở ngay: ' + site + '/',
    '📲 Cài như ứng dụng: mở link trên, bấm nút "⬇ Cài app" (máy tính/Android) hoặc Chia sẻ → Thêm vào MH chính (iPhone).',
    '',
    'Có gì trong bản này:',
    '• Thành phố 3D, tòa 3S Tower 20 tầng, 300 nhân sự',
    '• Trung tâm AI Agent mới: đội agent trực tiếp, Kanban, sơ đồ quy trình, thanh tiến độ',
    '• Bot Zalo gửi tóm tắt công việc mỗi ngày (/baocao, /sanpham)',
    '',
    '— Bot 3S Office'
  ].join('\n');
}
export async function sendProduct(site, only = null) {
  const text = productText(site);
  const ids = only ? [only] : await recipients();
  const res = [];
  for (const id of ids) { const r = await sendText(id, text); res.push({ id, ok: !!r.ok, error: r.ok ? '' : `${r.error_code || ''} ${r.description || ''}`.trim() }); }
  return { text, sent: res.filter(r => r.ok).length, failed: res.filter(r => !r.ok), recipients: ids.length };
}

export const json = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
