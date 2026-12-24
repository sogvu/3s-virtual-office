/* Finished videos on Zalo: when a reviewer approves a video in real operation, the bot sends its name and its link.

   This is the only part of real operation that leaves the server for Zalo, so nobody receives it by default. An administrator switches it on for one person at a time,
   among those who registered with the bot (which needs the bot's own admin code), and both on and off are written in the account history.
   Whoever is switched on hears about the videos of every department. Only the topic, the department, two names, the time and the link are sent; never the file, comments or notes.

   Stored with the bot's own list, `kv` row "subscribers": v = 1 means "send finished videos". No new table. */
import * as A from './auth.mjs';
import { date } from './push.mjs';
import { env as conf, getSubs, setSubs, sendText, message, ST, ZALO_MAX } from './zalo/core.mjs';

/* the free plan allows 50 outgoing requests per run, and one message may take two (see sendText); the devices of push.mjs need the rest */
export const MOST = 10;
const no = error => ({ ok: false, error });

/* ---------- what counts as a finished video ----------
   the steps whose result is a video, plus odd jobs and steps people named themselves when the link or the name says so.
   A script, a title or a thumbnail for a video is not a video */
const FILM = new Set(['edit', 'publish', 'post', 'record']), OWN = /^(quick|kv|step)/, NAMED = /(^|[^\p{L}])(video|clip|reels?|shorts?)(?![\p{L}])/iu, PART = /^((viết|sửa|lên|làm|soạn|chỉnh|thiết kế|kiểm tra)\s+)*(kịch bản|ý tưởng|tiêu đề|mô tả|thumbnail|ảnh bìa|phụ đề)/iu, PAPER = /^https:\/\/(docs|sheets|slides|forms)\.google\.com\//;
const WATCH = /^https:\/\/((www\.|m\.)?youtube\.com\/(watch|shorts|live)|youtu\.be\/|([a-z]+\.)?tiktok\.com\/|(www\.|player\.)?vimeo\.com\/|fb\.watch\/|(www\.|m\.)?facebook\.com\/(watch|reel|share\/[rv]\/|[^?#]*\/videos\/)|[^?#]+\.(mp4|mov|m4v|webm)([?#]|$))/i;
export const isFilm = (k, name, url) => !!url && (FILM.has(k) || (OWN.test(k) && !PART.test(name) && (WATCH.test(url) || (k !== 'kv' && NAMED.test(name) && !PAPER.test(url)))));

/* ---------- the messages ---------- */
const people = x => `${x.team ? `Nhóm ${x.team}, ` : ''}${x.by} làm, ${x.who} duyệt lúc ${x.when}.`;
export const card = x => message([[[x.k === 'publish' ? 'Video đã đăng' : 'Video đã xong', ST.good]], [[x.topic, ST.b]], people(x), '', [['Xem video:', ST.b]], x.url]);
const HELLO = () => message([[['Đã bật báo video', ST.head]], 'Khi một video trong 3S Work được duyệt xong, bot gửi tên video, người làm và liên kết xem vào đây.', '', 'Gõ /video để xem lại các video vừa xong. Gõ /huy nếu không muốn nhận tin nữa.']);

/* after the approval was saved and answered: nobody waits for Zalo, and Zalo being down can never undo an approval. A message that got lost is still found with /video */
export async function announce(env, x) {
  if (!conf('ZALO_BOT_TOKEN')) return 0; const to = (await getSubs()).filter(s => s.v).slice(0, MOST); if (!to.length) return 0;
  const n = await env.DB.prepare('SELECT (SELECT name FROM ops_people WHERE id = ?1) AS by, (SELECT name FROM ops_people WHERE id = ?2) AS who, (SELECT short FROM ops_teams WHERE id = ?3) AS team').bind(x.by, x.who, x.team).first();
  const m = card({ ...x, by: n.by || x.by, who: n.who || x.who, team: n.team || '', when: date(x.at).slice(6) }); return (await Promise.all(to.map(s => sendText(s.id, m)))).filter(r => r.ok).length;
}
/* the answer to /video: the latest approved ones, as many as fit in one message, a link is never cut in half */
export async function recent(db) {
  let l; try { l = (await db.prepare(`SELECT l.at, s.url, t.data ->> 'k' AS k, t.data ->> 'name' AS name, p.data ->> 'topic' AS topic, m.short AS team, b.name AS "by", w.name AS who
    FROM (SELECT id, at, who, t, d FROM ops_log WHERE id > (SELECT coalesce(max(id), 0) - 20000 FROM ops_log) AND op = 'approve' AND area = 'work' ORDER BY id DESC LIMIT 100) l
    JOIN ops_subs s ON s.id = l.t || '.' || (l.d ->> 'v') JOIN ops_tasks t ON t.id = l.t JOIN ops_projects p ON p.id = t.pid JOIN ops_teams m ON m.id = p.team JOIN ops_people b ON b.id = s.by JOIN ops_people w ON w.id = l.who
    WHERE s.url <> '' ORDER BY l.id DESC`).all()).results; } catch (e) { if (!/no such table/.test(e.message)) throw e; l = []; }
  l = l.filter(x => isFilm(x.k, x.name, x.url)); if (!l.length) return message([[['Chưa có video nào được duyệt', ST.head]], 'Video sẽ hiện ở đây sau khi người duyệt bấm Duyệt trong 3S Work.']);
  const L = [[['Video vừa xong', ST.head]]]; let size = 40;
  for (const x of l.slice(0, 5)) { const a = ['', [[x.topic, ST.b]], `${x.k === 'publish' ? 'Đã đăng. ' : ''}${people({ ...x, when: date(x.at) })}`, x.url], n = x.topic.length + a[2].length + x.url.length + 4; if (size + n > ZALO_MAX) break; size += n; L.push(...a); }
  return message(L);
}

/* ---------- the switch on the administrator's page ---------- */
const mark = async id => (await A.sha('zalo:' + id)).slice(0, 16); /* the page gets this instead of the chat's own number */
export async function receivers() {
  const l = await getSubs().catch(() => []); return { on: !!conf('ZALO_BOT_TOKEN'), list: await Promise.all(l.map(async s => ({ h: await mark(s.id), name: s.name || 'Không tên', at: s.at || 0, v: !!s.v }))) };
}
export async function choose(h, on, note) {
  const find = async l => { for (const s of l) if (await mark(s.id) === h) return s; return null; }; let l = await getSubs(), s = await find(l); if (!s) return no('not_found');
  if (on && !s.v) {
    if (l.filter(x => x.v).length >= MOST) return no('too_many');
    /* the first message is the proof that it works: if Zalo does not take it, nothing is switched on */
    if (!(await sendText(s.id, HELLO())).ok) return no('zalo_fail'); l = await getSubs(); s = await find(l); if (!s) return no('not_found'); /* somebody may have registered or left meanwhile */
  }
  if (!!s.v === on) return { ok: true }; if (on) s.v = 1; else delete s.v; await setSubs(l); await note(on ? 'zalo' : 'unzalo', { name: s.name || 'Không tên' }); return { ok: true };
}
