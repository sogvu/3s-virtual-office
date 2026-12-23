/* Scheduled function: runs every hour, sends the daily summary once a day at ZALO_SEND_HOUR (Vietnam time, default 18:00). */
import { env, vnDate, vnHour, sendHour, getMeta, setMeta, sendSummary, recipients, pruneJournals } from './core.mjs';

export default async (req) => {
  const now = new Date();
  const today = vnDate(now);
  if (vnHour(now) !== sendHour()) return new Response('not yet');
  const meta = await getMeta();
  if (meta.lastSent === today) return new Response('already sent');
  if (!env('ZALO_BOT_TOKEN') || !(await recipients()).length) return new Response('not configured');
  const r = await sendSummary(today);
  await setMeta({ ...meta, lastSent: today, lastResult: { sent: r.sent, failed: r.failed.length, at: Date.now() } });
  try { await pruneJournals(30); } catch {}
  return new Response(`sent ${r.sent}/${r.recipients}`);
};

export const config = { schedule: '0 * * * *' };
