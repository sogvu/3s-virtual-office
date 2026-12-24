/* Notices of real operation on phones and computers, also when 3S Work is closed (Web Push, RFC 8030 and 8292). Free, without a limit on the number of people.

   A push from here is EMPTY. It only wakes the service worker of that browser (sw.js), which then asks GET /api/ops/news with the person's own session.
   So no word about the work passes through Google, Apple, Mozilla or Microsoft, a signed-out or locked person gets no content,
   and the text is always what is true at that moment. It also keeps the Worker far below its 10 ms: nothing is encrypted here, one signature lasts 12 hours.

   Stored in the table `kv` that the Zalo bot already uses, so no new table was needed:
     push/<employee>/<SHA-256 of the device's address>  {url, p, dev, at, o: {w, c, d, m, q}, m: morning summary, t: last trial}
       w work and approvals · c comments · d private messages · m summary at 8:00 · q quiet from 21:00 to 7:00
   and in ops_meta, row `push`: the server's own key pair, made here on first use, never sent anywhere (only its public half). */
import '../public/work-core.js';
import '../public/work-rules.js';
import * as A from './auth.mjs';

const R = globalThis.W3SRules, HOUR = 36e5, DAY = 24 * HOUR, TZ = 7 * HOUR, enc = new TextEncoder();
export const OPTS = { w: 1, c: 1, d: 1, m: 1, q: 1 }, DEVICES = 5, KEEP = 60 * DAY;
/* the free plan allows 50 outgoing requests each time the Worker runs; the rest is for the database */
const MOST = 36;
/* the notification services of Chrome, Edge, Firefox and Safari. Any other address is refused, so this server can never be told to call somewhere else */
const HOSTS = /^(fcm\.googleapis\.com|([a-z0-9-]+\.)*push\.apple\.com|updates\.push\.services\.mozilla\.com|([a-z0-9-]+\.)*notify\.windows\.com)$/;
const no = error => ({ ok: false, error }), hour = t => new Date(t + TZ).getUTCHours(), dow = t => new Date(t + TZ).getUTCDay(), day = t => new Date(t + TZ).toISOString().slice(0, 10);
export const quiet = t => hour(t) >= 21 || hour(t) < 7;
const p2 = n => String(n).padStart(2, '0'); export const date = t => { const d = new Date(t + TZ); return `${p2(d.getUTCDate())}/${p2(d.getUTCMonth() + 1)} ${p2(d.getUTCHours())}:${p2(d.getUTCMinutes())}`; };
function address(env, v) {
  if (typeof v !== 'string' || v.length > 1200) return ''; if (env.PUSH_TEST && v.startsWith(env.PUSH_TEST)) return v; /* set by the tests only: a pretend service on the same computer */
  let u; try { u = new URL(v); } catch { return ''; } return u.protocol === 'https:' && !u.port && !u.username && HOSTS.test(u.hostname) ? u.href : '';
}
const device = req => { const a = req.headers.get('user-agent') || '', os = /iPhone/.test(a) ? 'iPhone' : /iPad/.test(a) ? 'iPad' : /Android/.test(a) ? 'Android' : /Mac OS X/.test(a) ? 'Mac' : /Windows/.test(a) ? 'Windows' : /Linux/.test(a) ? 'Linux' : 'Thiết bị', b = /Edg/.test(a) ? 'Edge' : /SamsungBrowser/.test(a) ? 'Samsung Internet' : /coc_coc/i.test(a) ? 'Cốc Cốc' : /Firefox|FxiOS/.test(a) ? 'Firefox' : /Chrome|CriOS/.test(a) ? 'Chrome' : /Safari|AppleWebKit/.test(a) ? 'Safari' : ''; return b ? `${os}, ${b}` : os; };
const opts = o => Object.fromEntries(Object.keys(OPTS).map(k => [k, o && typeof o === 'object' && k in o ? +!!o[k] : OPTS[k]]));
/* rows of one person, found through the primary key: `x` is an SQL expression for the employee code */
const OF = x => `k.k > 'push/' || ${x} || '/' AND k.k < 'push/' || ${x} || '0'`, ALL = "k.k > 'push/' AND k.k < 'push0'", HASH = /^[a-f0-9]{64}$/;

/* ---------- the server's key and the signed pass for each service ---------- */
async function keys(db, origin) {
  const get = () => db.prepare("SELECT v FROM ops_meta WHERE k = 'push'").first(); let r = await get();
  if (!r) { const k = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']), j = await crypto.subtle.exportKey('jwk', k.privateKey), pub = A.b64(await crypto.subtle.exportKey('raw', k.publicKey));
    await db.prepare("INSERT OR IGNORE INTO ops_meta (k, n, v) VALUES ('push', 1, ?)").bind(JSON.stringify({ jwk: { kty: j.kty, crv: j.crv, x: j.x, y: j.y, d: j.d }, pub, site: origin, pass: {} })).run(); r = await get(); } /* two people at the same moment: the first key stays */
  return JSON.parse(r.v);
}
async function pass(K, aud, now) {
  const key = await crypto.subtle.importKey('jwk', K.jwk, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']), part = o => A.b64(enc.encode(JSON.stringify(o))), until = now + 12 * HOUR;
  const s = part({ typ: 'JWT', alg: 'ES256' }) + '.' + part({ aud, exp: Math.floor(until / 1000), sub: K.site }); return [s + '.' + A.b64(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, enc.encode(s))), until];
}
/* wake these devices. One that was uninstalled or switched off answers 404 or 410 and is forgotten. Topic: a phone that was off gets one signal, not twenty */
async function ring(db, K, list, now, urgent = true) {
  let signed = false; const gone = [], bad = []; for (const a of new Set(list.map(x => new URL(x.url).origin))) if (!(K.pass[a] && K.pass[a][1] > now + HOUR)) { K.pass[a] = await pass(K, a, now); signed = true; }
  await Promise.all(list.map(async x => { const u = new URL(x.url); try {
    const r = await fetch(x.url, { method: 'POST', redirect: 'manual', signal: AbortSignal.timeout(9000), headers: { ttl: '86400', urgency: urgent ? 'high' : 'normal', topic: '3swork', authorization: `vapid t=${K.pass[u.origin][0]}, k=${K.pub}` } });
    if (r.status === 404 || r.status === 410) gone.push(x.k); else if (!r.ok) { bad.push(x.k); console.log('push_fail', r.status, u.hostname); } if (r.body) await r.body.cancel();
  } catch (e) { bad.push(x.k); console.log('push_fail', 'network', u.hostname); } }));
  const l = []; if (signed) l.push(db.prepare("UPDATE ops_meta SET v = json_set(v, '$.pass', json(?)) WHERE k = 'push'").bind(JSON.stringify(K.pass))); if (gone.length) l.push(db.prepare('DELETE FROM kv WHERE k IN (SELECT value FROM json_each(?))').bind(JSON.stringify(gone)));
  if (l.length) await db.batch(l); return { sent: list.length - gone.length - bad.length, gone, bad };
}

/* ---------- when something happens ---------- */
/* kind: w, c or d as above. Called after the answer has gone out, so nobody waits for it and a failure here can never undo saved work */
export async function tell(env, to, kind, now = Date.now()) {
  const db = env.DB, [d, m] = await db.batch([
    db.prepare(`SELECT k.k, k.v ->> '$.url' AS url FROM json_each(?1) j CROSS JOIN ops_users u CROSS JOIN kv k WHERE u.person = j.value AND u.status = 'active' AND ${OF('j.value')} AND k.v ->> ?2 = 1 ${quiet(now) ? "AND k.v ->> '$.o.q' = 0" : ''} LIMIT ${MOST}`).bind(JSON.stringify(to), '$.o.' + kind),
    db.prepare("SELECT v FROM ops_meta WHERE k = 'push'")]);
  if (!d.results.length || !m.results.length) return null; return ring(db, JSON.parse(m.results[0].v), d.results, now, kind !== 'c');
}
/* Monday to Friday, every five minutes from 8:00 to 8:55 until everybody was told once: what is late, due today or waiting for this person's decision,
   the same count as the page "Hôm nay". Whoever has nothing to do gets nothing, unless something arrived in the quiet hours */
export async function morning(env, now = Date.now()) {
  const h = hour(now), d = dow(now); if (h !== 8 || d === 0 || d === 6) return null; const db = env.DB, today = day(now), end = Math.floor((now + TZ) / DAY + 1) * DAY - TZ, night = now - (d === 1 ? 59 : 11) * HOUR;
  let got; try { got = await db.batch([
    db.prepare(`WITH open AS (SELECT t.assignee, t.reviewer, t.status, t.due FROM ops_tasks t JOIN ops_projects p ON p.id = t.pid WHERE t.status <> 'done' AND p.status <> 'pause' AND p.archived IS NULL),
      job AS (SELECT assignee AS who, due < ?1 AS late, due >= ?1 AND due < ?2 AS today, 0 AS judge FROM open WHERE status <> 'review' UNION ALL SELECT reviewer, due < ?1, due >= ?1 AND due < ?2, 1 FROM open WHERE status = 'review'),
      sum1 AS (SELECT who, sum(late) AS late, sum(today) AS today, sum(judge) AS judge, count(*) AS n FROM job GROUP BY who)
      SELECT k.k, k.v ->> '$.url' AS url, coalesce(s.late, 0) AS late, coalesce(s.today, 0) AS today, coalesce(s.judge, 0) AS judge, coalesce(s.n, 0) AS n
      FROM kv k JOIN ops_users u ON u.person = k.v ->> '$.p' AND u.status = 'active' LEFT JOIN sum1 s ON s.who = u.person
      WHERE ${ALL} AND k.v ->> '$.o.m' = 1 AND coalesce(k.v ->> '$.m.d', '') <> ?3
        AND (coalesce(s.late + s.today + s.judge, 0) > 0 OR (k.v ->> '$.o.q' = 1 AND (SELECT l.at FROM ops_notes n JOIN ops_log l ON l.id = n.log WHERE n.person = u.person ORDER BY n.log DESC LIMIT 1) > ?4)) LIMIT ${MOST}`).bind(now, end, today, night),
    db.prepare("SELECT v FROM ops_meta WHERE k = 'push'")]); } catch (e) { if (/no such table/.test(e.message)) return null; throw e; }
  const l = got[0].results; if (!l.length || !got[1].results.length) return null;
  /* written down first: told twice is worse than told a little later by the next piece of news */
  await db.prepare("UPDATE kv SET v = json_set(kv.v, '$.m', json(j.value ->> 1)) FROM json_each(?) j WHERE kv.k = j.value ->> 0").bind(JSON.stringify(l.map(x => [x.k, JSON.stringify({ d: today, late: x.late, today: x.today, judge: x.judge, n: x.n })]))).run();
  return ring(db, JSON.parse(got[1].results[0].v), l, now, false);
}

/* ---------- what the device shows ---------- */
const TITLE = (l, me) => { const d = l.d, mine = d.to === me; switch (l.op) {
  case 'create': return 'Dự án mới giao cho bạn'; case 'quick': return 'Việc mới cho bạn'; case 'submit': return 'Chờ bạn duyệt'; case 'approve': return d.nextWho === me ? 'Đến lượt bạn' : 'Bản nộp đã được duyệt'; case 'rework': return 'Cần sửa lại';
  case 'accept': return 'Dự án đã nghiệm thu'; case 'comment': return 'Trao đổi mới'; case 'assign': return mine ? 'Việc mới cho bạn' : 'Việc đã chuyển người khác'; case 'reviewer': return mine ? 'Bạn là người duyệt' : 'Đã đổi người duyệt'; case 'due': return 'Việc của bạn đổi hạn';
  case 'pause': return d.on ? 'Dự án tạm dừng' : 'Dự án chạy lại'; case 'edit': return 'Dự án có thay đổi'; case 'post': return d.at ? 'Lịch đăng mới' : 'Lịch đăng có thay đổi'; case 'member': return 'Bạn được thêm vào dự án'; default: return 'Thông báo mới'; } };
const cut = (s, n) => { s = String(s).replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n - 1).trimEnd() + '…' : s; }, count = (l, sep) => l.filter(x => x[0]).map(x => x.join(' ')).join(sep);
export function daily(m) { const l = count([[m.late, 'việc quá hạn'], [m.today, 'việc đến hạn hôm nay'], [m.judge, 'bản chờ bạn duyệt']], ', '), rest = m.late || m.today ? 0 : m.n - m.judge; return { d: m.d, title: 'Hôm nay của bạn', body: l ? l + (rest ? `, ${rest} việc khác đang mở.` : '.') : 'Có thông báo mới trong đêm. Mở để xem.', tag: 'day', url: 'du-an.html#/today', ...(l ? {} : { soft: true }) }; }
/* the newest notices of this person, newest first, only of the kinds this device wants. `see` = which projects this person may see (from ops.mjs) */
export async function news(db, me, q, now, see) {
  const h = HASH.test(q.h || '') ? q.h : ''; if (!h) return no('bad_req');
  const [dv, lg, ch, top] = (await db.batch([
    db.prepare('SELECT v FROM kv WHERE k = ?').bind(`push/${me.id}/${h}`),
    db.prepare(`SELECT l.id, l.at, l.who, l.op, l.p, l.t, l.d, (SELECT t.data ->> 'name' FROM ops_tasks t WHERE t.id = l.t) AS tn, p.data ->> 'topic' AS pn, p.data ->> 'kind' AS pk,
      (SELECT json_group_object(x.id, x.name) FROM ops_people x WHERE x.id IN (l.who, l.d ->> 'lead', l.d ->> 'to', l.d ->> 'from', l.d ->> 'nextWho')) AS names
      FROM (SELECT log FROM ops_notes WHERE person = ?1 ORDER BY log DESC LIMIT 12) n JOIN ops_log l ON l.id = n.log JOIN ops_projects p ON p.id = l.p WHERE ${see} AND l.at > ?3 ORDER BY l.id DESC`).bind(me.id, me.team, now - 4 * DAY),
    db.prepare(`SELECT c.id, c.at, c.ch, c.text, p.name FROM (SELECT * FROM ops_chat ORDER BY id DESC LIMIT 150) c JOIN ops_people p ON p.id = c.who WHERE substr(c.ch, 1, 3) = 'dm:' AND c.who <> ?1 AND instr('|' || substr(c.ch, 4) || '|', '|' || ?1 || '|') > 0 AND c.at > ?2 ORDER BY c.id DESC LIMIT 6`).bind(me.id, now - 2 * DAY),
    db.prepare('SELECT (SELECT coalesce(max(id), 0) FROM ops_log) AS l, (SELECT coalesce(max(id), 0) FROM ops_chat) AS c')
  ])).map(r => r.results); if (!dv.length) return no('not_found'); /* this browser was registered by somebody else, or not at all */
  const D = JSON.parse(dv[0].v), o = D.o, items = [];
  for (const x of lg) { if (!(x.op === 'comment' ? o.c : o.w)) continue; const l = { ...x, d: JSON.parse(x.d) }, N = JSON.parse(x.names), nm = id => id === me.id ? 'bạn' : N[id] || id;
    items.push({ l: l.id, at: l.at, title: TITLE(l, me.id), body: cut(`${nm(l.who)} ${R.say(l, l.tn ? l.tn + (l.pk !== 'quick' ? ' · ' + l.pn : '') : '', l.pn, { nm, esc: s => String(s ?? ''), date }).replace(/<\/?b>/g, '')}`, 220), tag: l.t ? 't-' + l.t : 'p-' + l.p, url: 'du-an.html#' + (l.t ? '/today?src=that&task=' + encodeURIComponent(l.t) : '/project/' + encodeURIComponent(l.p)) }); }
  if (o.d) for (const c of ch) items.push({ c: c.id, at: c.at, title: `Tin nhắn từ ${c.name}`, body: cut(c.text, 220), tag: 'c-' + c.ch, url: 'du-an.html#/chat/' + encodeURIComponent(c.ch) });
  items.sort((a, b) => b.at - a.at); if (o.m && D.m && D.m.d === day(now)) items.unshift(daily(D.m));
  if (D.t > now - 2 * 6e4) items.unshift({ t: D.t, title: 'Thông báo đã hoạt động', body: `Thiết bị này sẽ báo khi có việc cho ${me.name}.`, tag: 'test', url: 'du-an.html#/today' });
  return { ok: true, l: top[0].l, c: top[0].c, items: items.slice(0, 12) };
}

/* ---------- my devices ---------- */
export async function devices(db, me, q, origin) {
  const K = await keys(db, origin), l = (await db.prepare(`SELECT k.k, k.v FROM kv k WHERE ${OF('?1')} ORDER BY k.v ->> '$.at' DESC`).bind(me.id).all()).results.map(r => ({ h: r.k.slice(-64), ...JSON.parse(r.v) })), mine = l.find(x => x.h === q.h);
  return { ok: true, key: K.pub, on: !!mine, o: mine ? opts(mine.o) : null, list: l.map(x => ({ h: x.h, dev: x.dev, at: x.at })) };
}
export async function change(req, env, me, b, now, origin, note) {
  const db = env.DB, act = String(b.act || ''), h = HASH.test(b.h || '') ? b.h : '', key = `push/${me.id}/${h}`;
  if (act === 'on') {
    const url = address(env, b.url); if (!url) return no('push_host'); await keys(db, origin); const id = await A.sha(url), k = `push/${me.id}/${id}`, dev = device(req);
    const [had] = await db.batch([db.prepare('SELECT 1 AS ok FROM kv WHERE k = ?').bind(k), db.prepare(`DELETE FROM kv AS k WHERE ${ALL} AND substr(k.k, -64) = ?1 AND k.k <> ?2`).bind(id, k), /* one browser belongs to the person who is signed in there now */
      db.prepare("INSERT INTO kv (k, v, at) VALUES (?1, ?2, ?3) ON CONFLICT (k) DO UPDATE SET v = json_set(kv.v, '$.at', ?3, '$.dev', ?4), at = ?3").bind(k, JSON.stringify({ url, p: me.id, dev, at: now, o: opts(b.o), m: null, t: 0 }), now, dev),
      db.prepare(`DELETE FROM kv AS k WHERE ${OF('?1')} AND k.k NOT IN (SELECT x.k FROM kv x WHERE ${OF('?1').replaceAll('k.k', 'x.k')} ORDER BY x.at DESC LIMIT ${DEVICES})`).bind(me.id)]);
    if (!had.results.length) await note('device', { dev }).run(); return { ok: true, h: id };
  }
  if (!h) return no('bad_req');
  if (act === 'still') { const r = await db.prepare("UPDATE kv SET v = json_set(v, '$.at', ?2), at = ?2 WHERE k = ?1").bind(key, now).run(); return { ok: true, on: r.meta.changes > 0 }; }
  if (act === 'set') { const r = await db.prepare("UPDATE kv SET v = json_set(v, '$.o', json(?2)) WHERE k = ?1").bind(key, JSON.stringify(opts(b.o))).run(); return r.meta.changes ? { ok: true } : no('push_gone'); }
  /* whoever knows this long random address holds the device itself, so a leftover of the previous user may be removed too */
  if (act === 'off') { const r = await db.prepare(`DELETE FROM kv AS k WHERE ${ALL} AND substr(k.k, -64) = ?`).bind(h).run(); if (r.meta.changes) await note('undevice', {}).run(); return { ok: true }; }
  if (act === 'test') {
    const r = await db.prepare("UPDATE kv SET v = json_set(v, '$.t', ?2) WHERE k = ?1 AND v ->> '$.t' < ?2 - 10000").bind(key, now).run(), x = await db.prepare("SELECT k, v ->> '$.url' AS url FROM kv WHERE k = ?").bind(key).first(); if (!x) return no('push_gone'); if (!r.meta.changes) return no('push_wait');
    const s = await ring(db, await keys(db, origin), [x], now); return s.sent ? { ok: true } : no(s.gone.length ? 'push_gone' : 'push_fail');
  }
  return no('bad_op');
}
/* signed out everywhere, locked, or left: nothing rings any more. Never stops the change it belongs to */
export const forget = (db, person, h) => (h ? HASH.test(h) ? db.prepare('DELETE FROM kv WHERE k = ?').bind(`push/${person}/${h}`).run() : Promise.resolve() : db.prepare(`DELETE FROM kv AS k WHERE ${OF('?1')}`).bind(person).run()).catch(() => {});
export const prune = (db, now) => db.prepare(`DELETE FROM kv AS k WHERE ${ALL} AND k.at < ?`).bind(now - KEEP).run().catch(() => {});
