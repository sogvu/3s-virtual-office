/* 3S Work, real operation: /api/ops/*. The server decides. A browser sends what a person wants to do, never what the data should become.
   Every command is checked here with the same rules the page uses (work-rules.js) and saved in ONE transaction together with its receipt:
   either the version check, the decision, the task, the next step and the history all go in, or none of them do.
   Free plan: one or two D1 calls per request; lists are put together by SQLite and passed on as text, so the Worker does not spend its 10 ms on them.

   GET  ping                     – is it installed, does it still need a first administrator
   POST login/start · login/finish · login/sso · invite/open · invite/finish · setup · logout
   GET  sync?g=&ep=&pc=&tc=&lc=&cc=&old=  – what changed since then, only what this person may see
   GET  task?id=  · project?id=  – every version, decision, comment and history line
   POST do {req, op, ver, …}     – one command, see work-rules.js
   POST chat {req, ch, text} · POST people {list}
   GET  news?h=  – what a device shows after an empty push (see push.mjs) · GET push?h= · POST push {act, …}  – my devices
   GET  admin · POST admin {act, …} – accounts only */
import '../public/work-core.js';
import '../public/work-rules.js';
import * as A from './auth.mjs';
import * as P from './push.mjs';
import * as F from './film.mjs';

const W = globalThis.W3S, R = globalThis.W3SRules, DAY = 864e5;
const HDR = { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' };
const send = (o, more) => new Response(typeof o === 'string' ? o : JSON.stringify(o), { headers: more ? { ...HDR, ...more } : HDR });
const no = (error, info) => ({ ok: false, error, ...(info ? { info } : {}) });
const str = (v, n) => R.line(v, n), idOk = s => typeof s === 'string' && /^[a-z0-9-]{1,40}$/.test(s);
const PAGE = 900, BYTES = 9e5, WINDOW = 120 * DAY, SEQ = "(SELECT n FROM ops_meta WHERE k = 'seq')", BUMP = "UPDATE ops_meta SET n = n + 1 WHERE k = 'seq'";

/* ?1 = employee, ?2 = their department. The chairman sees every project; a director those of the departments they own; everybody those of their department and those they take part in */
const SEE = `(?1 = 'ct' OR p.team = ?2 OR p.team IN (SELECT id FROM ops_teams WHERE owner = ?1) OR EXISTS (SELECT 1 FROM ops_members m WHERE m.person = ?1 AND m.pid = p.id))`;
/* a private message belongs to its two people. Nobody else, the chairman and administrators included */
const HEAR = `(c.ch = 'all' OR c.ch = 'team:' || ?2 OR (substr(c.ch, 1, 5) = 'team:' AND (?1 = 'ct' OR substr(c.ch, 6) IN (SELECT id FROM ops_teams WHERE owner = ?1)))
  OR (substr(c.ch, 1, 3) = 'dm:' AND instr('|' || substr(c.ch, 4) || '|', '|' || ?1 || '|') > 0) OR (substr(c.ch, 1, 2) = 'p:' AND EXISTS (SELECT 1 FROM ops_projects p WHERE p.id = substr(c.ch, 3) AND ${SEE})))`;

let known = false;
async function meta(db) { try { const r = await db.prepare("SELECT (SELECT v FROM ops_meta WHERE k = 'key') AS key, (SELECT count(*) FROM ops_users WHERE admin = 1 AND status = 'active') AS admins").first(); known = !!(r && r.key); return r; } catch (e) { if (/no such table/.test(e.message)) return null; throw e; } }
async function who(req, db, now, look) {
  const c = A.cookieOf(req); if (!c) return null; const hash = await A.sha(c);
  const r = await db.prepare(`SELECT u.id AS user, u.admin, u.status, s.seen, s.expires, p.id, p.name, p.title, p.role, p.team, p.active, p.scope, ${SEQ} AS seq, (SELECT coalesce(max(id), 0) FROM ops_chat) AS chat
    FROM ops_sessions s JOIN ops_users u ON u.id = s.user JOIN ops_people p ON p.id = u.person WHERE s.hash = ?`).bind(hash).first();
  if (!r || r.status !== 'active' || !r.active || r.expires <= now || r.seen <= now - A.SESSION.idle) return null;
  if (!look && r.seen < now - A.SESSION.touch) await db.prepare('UPDATE ops_sessions SET seen = ? WHERE hash = ?').bind(now, hash).run();
  return { ...r, hash, admin: !!r.admin, team: r.team || '' };
}
const note = (db, now, whoId, op, d) => db.prepare("INSERT INTO ops_log (at, area, who, op, d) VALUES (?, 'account', ?, ?, ?)").bind(now, whoId, op, JSON.stringify(d || {}));

/* ---------- reading ---------- */
const cur = s => { const m = /^(\d{1,15})\.([a-z0-9~-]{0,40})$/.exec(s || ''); return m ? [+m[1], m[2]] : [0, '']; };
/* one page of rows: at most `lim` of them and about BYTES of text, whichever comes first, so an answer never grows too big for the Worker's 10 ms.
   The first row always goes: a page is never empty while something is left. `at` = where the next page starts */
const key = a => `${a}.seq || '.' || ${a}.id AS k`, page = (rows, lim, g) => { let n = 0, size = 0; while (n < rows.length && (!n || size + rows[n].j.length < BYTES)) size += rows[n++].j.length; const more = rows.length >= lim || n < rows.length; return { more, at: more ? rows[n - 1].k : g + '.~', j: '[' + rows.slice(0, n).map(r => r.j).join(',') + ']' }; };
/* agreed steps without their long texts; those come with the project page */
const SLIM = `CASE WHEN json_type(p.data, '$.stages') = 'array' THEN json_set(p.data, '$.stages', json((SELECT json_group_array(json_object('k', s.value ->> 'k', 'name', s.value ->> 'name', 'role', s.value ->> 'role', 'assignee', s.value ->> 'assignee', 'reviewer', s.value ->> 'reviewer', 'est', s.value ->> 'est', 'due', s.value ->> 'due')) FROM json_each(p.data, '$.stages') s))) ELSE p.data END`;
async function sync(db, me, q, now, every) {
  const same = +q.g === me.seq && +q.ep === me.scope && +q.cc === me.chat && q.more !== '1', head = `{"ok":true,"now":${now},"v":${R.VERSION},"me":${JSON.stringify({ id: me.id, admin: me.admin })},"ep":${me.scope}${every ? `,"every":${every}` : ''}`;
  if (same) return head + ',"same":true}';
  const reset = +q.ep !== me.scope, g = reset ? 0 : +q.g || 0, [ps, pi] = cur(reset ? '' : q.pc), [ts, ti] = cur(reset ? '' : q.tc), lc = reset ? 0 : +q.lc || 0, cc = reset ? 0 : +q.cc || 0, cut = q.old === '1' ? 0 : now - WINDOW, two = [me.id, me.team];
  const first = !g, win = "(p.status <> 'done' OR p.done > ?5)", narrow = first && me.role !== 'ct' && me.role !== 'gd';
  const LOG = "json_object('id', l.id, 'at', l.at, 'who', l.who, 'op', l.op, 'p', l.p, 't', l.t, 'd', json(l.d), 'to', json(l.tos))", chatNew = me.chat > cc;
  const l = [
    db.prepare(`SELECT '{"no":' || p.no || ',"d":' || ${SLIM} || '}' AS j, ${key('p')} FROM ops_projects p WHERE (p.seq, p.id) > (?3, ?4) AND ${first ? win : '?5 = ?5'} AND ${SEE} ORDER BY p.seq, p.id LIMIT 250`).bind(...two, ps, pi, cut),
    /* a small department: go from its projects to their tasks. Everything else: go through the changes in order */
    db.prepare(`SELECT '{"no":' || t.no || ',"nc":' || t.nc || ',"d":' || t.data || '}' AS j, ${key('t')} FROM ${narrow ? 'ops_projects p CROSS JOIN ops_tasks t' : 'ops_tasks t CROSS JOIN ops_projects p'} WHERE ${narrow ? 't.pid = p.id' : 'p.id = t.pid'} AND (${narrow ? '+t.seq, +t.id' : 't.seq, t.id'}) > (?3, ?4) AND ${first ? win : '?5 = ?5'} AND ${SEE} ORDER BY t.seq, t.id LIMIT ${PAGE}`).bind(...two, ts, ti, cut),
    db.prepare(`SELECT '[' || coalesce(group_concat(${LOG}, ','), '') || ']' AS j, max(l.id) AS last FROM (SELECT l.* FROM ${narrow ? 'ops_projects p CROSS JOIN ops_log l' : 'ops_log l CROSS JOIN ops_projects p'} WHERE l.p = p.id AND l.id > (CASE WHEN ?3 > 0 THEN ?3 ELSE (SELECT coalesce(max(id), 0) - 4000 FROM ops_log) END) AND l.area = 'work' AND l.op <> 'check' AND ${SEE} ORDER BY l.id DESC LIMIT 250) l`).bind(...two, lc),
    db.prepare("SELECT json_group_array(json_array(id, name, title, active, cap)) AS j FROM ops_people WHERE seq > ?").bind(g),
    db.prepare(`SELECT ${SEQ} AS g, (SELECT coalesce(max(id), 0) FROM ops_log) AS log, (SELECT coalesce(max(id), 0) FROM ops_chat) AS chat${first ? `, (SELECT count(*) FROM ops_projects p WHERE p.status = 'done' AND p.done <= ?3 AND ${SEE}) AS older` : ''}`).bind(...(first ? [...two, cut] : []))
  ];
  if (!lc) l.push(db.prepare(`SELECT '[' || coalesce(group_concat(${LOG}, ','), '') || ']' AS j FROM (SELECT l.* FROM ops_notes n JOIN ops_log l ON l.id = n.log JOIN ops_projects p ON p.id = l.p WHERE n.person = ?1 AND ${SEE} ORDER BY n.log DESC LIMIT 60) l`).bind(...two));
  if (chatNew) l.push(db.prepare(`SELECT '[' || coalesce(group_concat(j, ','), '') || ']' AS j FROM (SELECT json_object('id', c.id, 'at', c.at, 'ch', c.ch, 'who', c.who, 'text', c.text) AS j FROM (SELECT * FROM ops_chat WHERE id > ?3 ORDER BY id DESC LIMIT 3000) c WHERE ${HEAR} ORDER BY c.id DESC LIMIT 400)`).bind(...two, cc));
  const got = await db.batch(l), x = got.map(r => r.results[0]), [, , log, ppl, top] = x, p = page(got[0].results, 250, top.g), t = page(got[1].results, PAGE, top.g), notes = lc ? null : x[5], chat = chatNew ? x[lc ? 5 : 6] : null;
  const more = p.more || t.more;
  return `${head},"reset":${reset || (!g && q.more !== '1')},"g":${more ? g : top.g},"pc":"${p.at}","tc":"${t.at}","lc":${top.log},"cc":${top.chat},"more":${more}${first ? `,"older":${top.older}` : ''},"p":${p.j},"t":${t.j},"log":${log.j},"people":${ppl.j}${notes ? `,"mine":${notes.j}` : ''}${chat ? `,"chat":${chat.j}` : ''}}`;
}
const subRow = s => ({ id: s.id, t: s.t, v: s.v, by: s.by, at: s.at, url: s.url, text: s.text, note: s.note, data: s.data ? JSON.parse(s.data) : null, decision: s.decision || null, who: s.who || null, reason: s.reason || '', decidedAt: s.dat || null });
const SUBS = 'SELECT s.*, d.decision, d.who, d.reason, d.at AS dat FROM ops_subs s LEFT JOIN ops_decisions d ON d.sub = s.id WHERE s.t = ';
const logRow = l => ({ id: l.id, at: l.at, who: l.who, op: l.op, p: l.p, t: l.t, d: JSON.parse(l.d), to: JSON.parse(l.tos) });
async function task(db, me, id) {
  const [a, s, c, l] = await db.batch([db.prepare(`SELECT t.ver, t.nc FROM ops_tasks t JOIN ops_projects p ON p.id = t.pid WHERE t.id = ?3 AND ${SEE}`).bind(me.id, me.team, id), db.prepare(SUBS + '? ORDER BY s.v').bind(id), db.prepare('SELECT * FROM (SELECT * FROM ops_comments WHERE t = ? ORDER BY id DESC LIMIT 300) ORDER BY id').bind(id), db.prepare("SELECT * FROM (SELECT * FROM ops_log WHERE t = ? AND area = 'work' ORDER BY id DESC LIMIT 300) ORDER BY id").bind(id)]);
  return a.results[0] ? { ok: true, id, ...a.results[0], subs: s.results.map(subRow), comments: c.results, log: l.results.map(logRow) } : no('not_found');
}
async function project(db, me, id) {
  const [a, s, m, l] = await db.batch([db.prepare(`SELECT p.ver FROM ops_projects p WHERE p.id = ?3 AND ${SEE}`).bind(me.id, me.team, id), db.prepare(SUBS + "(SELECT id FROM ops_tasks WHERE pid = ? AND stage = 'plan') ORDER BY s.v").bind(id), db.prepare('SELECT person FROM ops_members WHERE pid = ? ORDER BY at, person').bind(id), db.prepare("SELECT * FROM (SELECT * FROM ops_log WHERE p = ? AND area = 'work' ORDER BY id DESC LIMIT 400) ORDER BY id").bind(id)]);
  return a.results[0] ? { ok: true, id, ver: a.results[0].ver, plans: s.results.map(subRow), members: m.results.map(x => x.person), log: l.results.map(logRow) } : no('not_found');
}

/* ---------- one command ---------- */
const person = r => r && { id: r.id, name: r.name, title: r.title, role: r.role, team: r.team || null, active: !!r.active };
const bare = o => { const { no: a, code: b, nc: c, seq: d, ...x } = o; return JSON.stringify(x); };
async function act(db, me, b, now, tell, film) {
  const ids = [b.to, b.lead, b.assignee, b.reviewer, ...(Array.isArray(b.items) ? b.items.slice(0, 20).flatMap(x => x ? [x.assignee, x.reviewer] : []) : [])].filter(idOk), tid = R.TASK_OPS.has(b.op) || b.op === 'measure' || b.op === 'post' ? (idOk(b.t) ? b.t : '') : '', pid = R.TASK_OPS.has(b.op) ? '' : idOk(b.p) ? b.p : '', sub = typeof b.sub === 'string' ? b.sub.slice(0, 60) : '';
  for (let turn = 0; turn < 3; turn++) {
    const [rc, tr, pr, sr, pe, te, hold] = (await db.batch([
      db.prepare('SELECT user, result FROM ops_receipts WHERE req = ?').bind(b.req),
      db.prepare('SELECT no, nc, data FROM ops_tasks WHERE id = ?').bind(tid),
      db.prepare(`SELECT p.no, p.data FROM ops_projects p WHERE p.id = coalesce(nullif(?3, ''), (SELECT pid FROM ops_tasks WHERE id = ?4)) AND ${SEE}`).bind(me.id, me.team, pid, tid),
      db.prepare('SELECT s.id, s.t, s.v, s.by, s.at, s.url, s.text, s.note, s.data, d.decision FROM ops_subs s LEFT JOIN ops_decisions d ON d.sub = s.id WHERE s.id = ?').bind(sub),
      db.prepare('SELECT id, name, title, role, team, active FROM ops_people WHERE id = ? OR id IN (SELECT value FROM json_each(?)) OR id = (SELECT lead FROM ops_teams WHERE id = ?)').bind(me.id, JSON.stringify(ids), idOk(b.team) ? b.team : ''),
      db.prepare('SELECT id, name, short, tpl, owner, lead FROM ops_teams WHERE active = 1'),
      db.prepare("SELECT count(*) AS n FROM ops_tasks WHERE pid = ?1 AND status <> 'done' AND (assignee = ?2 OR reviewer = ?2)").bind(pid, idOk(b.to) ? b.to : '')
    ])).map(r => r.results);
    if (rc[0]) return rc[0].user === me.user ? { ok: true, again: true, ...JSON.parse(rc[0].result) } : no('bad_req');
    const t = tr[0] && pr[0] ? { ...JSON.parse(tr[0].data), no: tr[0].no, nc: tr[0].nc } : null, p = pr[0] ? { ...JSON.parse(pr[0].data), no: pr[0].no } : null, P = new Map(pe.map(x => [x.id, person(x)])), T = new Map(te.map(x => [x.id, x]));
    const c = { now, p, t: t && p && t.pid === p.id ? t : null, sub: sr[0] && p ? { ...sr[0], data: sr[0].data ? JSON.parse(sr[0].data) : null } : null, stageTask: () => null /* the unique rule (project, step) in the database answers this */, person: x => P.get(x), team: x => T.get(x), inUse: () => hold[0].n > 0, newId: k => A.newId(k) };
    const r = R.run({ ...b, who: me.id }, c); if (r.error) return no(r.error, r.info);
    const out = { op: b.op, ...(r.p ? { p: { id: r.p.id } } : {}), ...(r.t ? { t: { id: r.t.id, ver: r.t.ver, status: r.t.status } } : {}), ...(r.add ? { add: { id: r.add.id, name: r.add.name, assignee: r.add.assignee } } : {}) }, l = [], q = (s, ...a) => l.push(db.prepare(s).bind(...a));
    /* the receipt goes first: if the session ended or a record moved on, `guard` is NULL and the whole transaction is refused */
    const ok = ["EXISTS (SELECT 1 FROM ops_sessions s JOIN ops_users u ON u.id = s.user WHERE s.hash = ? AND u.status = 'active')"], ga = [me.hash];
    if (r.t) { ok.push('(SELECT ver FROM ops_tasks WHERE id = ?) = ?'); ga.push(t.id, t.ver); } if (p && b.op !== 'comment') { ok.push('(SELECT ver FROM ops_projects WHERE id = ?) = ?'); ga.push(p.id, p.ver); }
    q(`INSERT INTO ops_receipts (req, user, at, guard, result) VALUES (?, ?, ?, (SELECT CASE WHEN ${ok.join(' AND ')} THEN 1 END), ?)`, b.req, me.user, now, ...ga, JSON.stringify(out)); q(BUMP);
    if (r.p) r.isNew ? q(`INSERT INTO ops_projects (id, no, seq, data) VALUES (?, (SELECT coalesce(max(no), 0) + 1 FROM ops_projects), ${SEQ}, ?)`, r.p.id, bare(r.p)) : q(`UPDATE ops_projects SET data = ?, seq = ${SEQ} WHERE id = ?`, bare(r.p), r.p.id);
    if (r.t) q(`UPDATE ops_tasks SET data = ?, seq = ${SEQ} WHERE id = ?`, bare(r.t), r.t.id);
    if (r.add) q(`INSERT INTO ops_tasks (id, no, seq, data) VALUES (?, (SELECT coalesce(max(no), 0) + 1 FROM ops_tasks), ${SEQ}, ?)`, r.add.id, bare(r.add));
    if (r.sub) { const s = r.sub; q('INSERT INTO ops_subs (id, t, v, by, at, url, text, note, data) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)', s.id, s.t, s.v, s.by, s.at, s.url, s.text, s.note, s.data ? JSON.stringify(s.data) : null); if (s.decision) q('INSERT INTO ops_decisions (sub, who, decision, reason, at) VALUES (?, ?, ?, ?, ?)', s.id, s.who, s.decision, '', now); }
    if (r.decide) q('INSERT INTO ops_decisions (sub, who, decision, reason, at) VALUES (?, ?, ?, ?, ?)', r.decide.sub, r.decide.who, r.decide.decision, r.decide.reason, now);
    if (r.comment) { q('INSERT INTO ops_comments (t, who, at, text) VALUES (?, ?, ?, ?)', r.comment.t, me.id, now, r.comment.text); q(`UPDATE ops_tasks SET nc = nc + 1, seq = ${SEQ} WHERE id = ?`, r.comment.t); }
    const L = r.log, tos = R.notify(r, c).filter(x => x !== me.id); q('INSERT INTO ops_log (at, who, op, p, t, d, tos, req) VALUES (?, ?, ?, ?, ?, ?, ?, ?)', now, me.id, L.op, L.p, L.t, JSON.stringify(L.d), JSON.stringify(tos), b.req);
    if (tos.length) q('INSERT OR IGNORE INTO ops_notes (person, log) SELECT value, (SELECT max(id) FROM ops_log) FROM json_each(?)', JSON.stringify(tos));
    /* whoever gets a task, reviews one or is in the agreed plan can see the project; its records are sent out again so that they arrive on that person's screen */
    const join = new Set([...(r.members || []), ...(r.add ? [r.add.assignee, r.add.reviewer] : []), ...(b.op === 'approve' && t.k === 'plan' ? r.p.stages.flatMap(x => [x.assignee, x.reviewer]) : [])].filter(Boolean)), key = L.p;
    if (join.size) { const j = JSON.stringify([...join]), fresh = 'EXISTS (SELECT 1 FROM json_each(?2) j WHERE NOT EXISTS (SELECT 1 FROM ops_members m WHERE m.person = j.value AND m.pid = ?1))';
      if (!r.isNew) { q(`UPDATE ops_tasks SET seq = ${SEQ} WHERE pid = ?1 AND ${fresh}`, key, j); q(`UPDATE ops_projects SET seq = ${SEQ} WHERE id = ?1 AND ${fresh}`, key, j); } q('INSERT OR IGNORE INTO ops_members (pid, person, at) SELECT ?1, value, ?3 FROM json_each(?2)', key, j, now); }
    if (r.unmember) { q('DELETE FROM ops_members WHERE pid = ? AND person = ?', key, r.unmember[0]); q('UPDATE ops_people SET scope = scope + 1 WHERE id = ?', r.unmember[0]); }
    try { await db.batch(l); if (tos.length) tell(tos, L.op === 'comment' ? 'c' : 'w'); if (b.op === 'approve' && F.isFilm(t.k, t.name, c.sub.url)) film({ k: t.k, topic: p.topic, team: p.team, by: c.sub.by, who: me.id, url: c.sub.url, at: now }); return { ok: true, ...out }; }
    catch (e) { if (!/constraint/i.test(e.message)) throw e; /* somebody was faster: read again, the rules then say exactly why, or it simply goes through */ }
  }
  return no('conflict');
}

/* ---------- accounts ---------- */
const seed = db => [
  db.prepare("INSERT OR IGNORE INTO ops_teams (id, name, short, tpl, owner, lead) SELECT value ->> 0, value ->> 1, value ->> 2, value ->> 3, value ->> 4, value ->> 5 FROM json_each(?)").bind(JSON.stringify(W.TEAMS.map(t => [t.id, t.name, t.short, t.tpl, t.owner, t.lead]))),
  db.prepare(`INSERT OR IGNORE INTO ops_people (id, name, title, role, team, seq) SELECT value ->> 0, value ->> 1, value ->> 2, value ->> 3, value ->> 4, ${SEQ} FROM json_each(?)`).bind(JSON.stringify(W.PEOPLE.map(p => [p.id, W.BASE[p.id][0], W.BASE[p.id][1], p.role, p.team])))
];
async function invite(db, uid, by, now) { const code = A.newCode(); return { code, st: [db.prepare('UPDATE ops_invites SET used = ?1 WHERE user = ?2 AND used IS NULL').bind(now, uid), db.prepare('INSERT INTO ops_invites (hash, user, created, created_by, expires) VALUES (?, ?, ?, ?, ?)').bind(await A.sha(A.normCode(code)), uid, now, by, now + A.INVITE)] }; }
async function enter(db, uid, via, now, more = []) {
  const s = await A.newSession(uid, via, now); await db.batch([...more, db.prepare('INSERT INTO ops_sessions (hash, user, via, created, seen, expires) VALUES (?, ?, ?, ?, ?, ?)').bind(...s.row), db.prepare('UPDATE ops_users SET last_login = ? WHERE id = ?').bind(now, uid), db.prepare("INSERT INTO ops_log (at, area, who, op, d) SELECT ?1, 'account', person, 'login', json_object('via', ?2) FROM ops_users WHERE id = ?3").bind(now, via, uid)]);
  return send({ ok: true }, { 'set-cookie': A.setCookie(s.v, A.SESSION.max / 1000) });
}
const openInvite = async (db, code, now) => db.prepare("SELECT i.hash, u.id AS user, u.status, p.id, p.name, p.title, p.active FROM ops_invites i JOIN ops_users u ON u.id = i.user JOIN ops_people p ON p.id = u.person WHERE i.hash = ? AND i.used IS NULL AND i.expires > ?").bind(await A.sha(A.normCode(code)), now).first();
async function door(req, env, db, route, b, now) {
  const m = await meta(db); if (!m) return send(no('no_schema')); const url = new URL(req.url), ctx = p => ({ key: m.key, host: url.hostname, origin: url.origin, purpose: p, now }), spent = c => db.prepare('INSERT INTO ops_used (id, until) VALUES (?, ?)').bind(c, now + A.CHALLENGE + 60000);
  if (route === 'login/start') return send({ ok: true, challenge: await A.challenge(m.key, 'login', now), rp: url.hostname });
  if (route === 'login/finish') {
    const id = b.cred && typeof b.cred.id === 'string' ? b.cred.id.slice(0, 1400) : '', k = id && await db.prepare("SELECT k.*, u.status, p.active FROM ops_creds k JOIN ops_users u ON u.id = k.user JOIN ops_people p ON p.id = u.person WHERE k.id = ?").bind(id).first(); if (!k) return send(no('bad_login'));
    const r = await A.checkKey(b.cred, k, ctx('login')); if (!r) return send(no('bad_login')); if (k.status !== 'active' || !k.active) return send(no('locked'));
    try { return await enter(db, k.user, 'passkey', now, [spent(r.challenge), db.prepare('UPDATE ops_creds SET count = ?, used = ? WHERE id = ?').bind(r.count, now, id)]); } catch (e) { if (/constraint/i.test(e.message)) return send(no('bad_login')); throw e; }
  }
  if (route === 'login/sso') { const h = await A.ssoWho(req, env, now); if (!h) return send(no('no_sso')); const u = await db.prepare("SELECT u.id, u.status, p.active FROM ops_users u JOIN ops_people p ON p.id = u.person WHERE u.sso = ?").bind(h).first(); if (!u) return send(no('sso_unknown')); if (u.status === 'locked' || !u.active) return send(no('locked')); return enter(db, u.id, 'access', now, [db.prepare("UPDATE ops_users SET status = 'active' WHERE id = ?").bind(u.id)]); }
  if (route === 'invite/open' || route === 'invite/finish') {
    const i = await openInvite(db, b.code, now); if (!i) return send(no('bad_code')); if (i.status === 'locked' || !i.active) return send(no('locked'));
    if (route === 'invite/open') return send({ ok: true, person: { id: i.id, name: i.name, title: i.title }, user: i.user, rp: url.hostname, challenge: await A.challenge(m.key, 'new:' + i.hash, now) });
    const k = await A.readNewKey(b.cred || {}, ctx('new:' + i.hash)); if (!k) return send(no('bad_key'));
    try { return await enter(db, i.user, 'passkey', now, [spent(k.challenge), db.prepare('INSERT INTO ops_creds (id, user, alg, key, count, created) VALUES (?, ?, ?, ?, ?, ?)').bind(k.id, i.user, k.alg, k.key, k.count, now), db.prepare('UPDATE ops_invites SET used = ? WHERE hash = ?').bind(now, i.hash), db.prepare("UPDATE ops_users SET status = 'active' WHERE id = ?").bind(i.user), note(db, now, i.id, 'key', {})]); }
    catch (e) { if (/constraint/i.test(e.message)) return send(no('bad_key')); throw e; }
  }
  if (route === 'setup') {
    const k = String(env.OPS_SETUP_KEY || ''); if (m.admins) return send(no('has_admin')); if (k.length < 16) return send(no('no_setup_key')); if (!await A.sameSecret(b.key, k)) return send(no('bad_code'));
    if (!W.PERSON[b.person]) return send(no('bad_person')); await db.batch(seed(db)); const u = await db.prepare('SELECT id FROM ops_users WHERE person = ?').bind(b.person).first(), uid = u ? u.id : A.newId('u'), v = await invite(db, uid, 'setup', now);
    await db.batch([db.prepare("INSERT INTO ops_users (id, person, admin, status, created, created_by) VALUES (?, ?, 1, 'invited', ?, 'setup') ON CONFLICT (person) DO UPDATE SET admin = 1").bind(uid, b.person, now), ...v.st, note(db, now, b.person, 'setup', {})]); return send({ ok: true, code: v.code });
  }
  return null;
}
async function people(db, me, b, now) {
  if (!me.admin && !W.canPeople(me.id)) return no('forbidden'); const l = (Array.isArray(b.list) ? b.list : []).slice(0, 300).filter(x => Array.isArray(x) && idOk(x[0])).map(x => [x[0], W.cleanText(x[1], 40), W.cleanText(x[2], 60), ...(x.length > 3 ? [x[3] === '' || x[3] == null ? null : R.num(x[3])] : [])]).filter(x => x[1] && x[2]); if (!l.length) return no('need_content');
  if (l.some(x => x[3] != null && !(x[3] > 0 && x[3] <= 80))) return no('bad_hours');
  /* json(...) around a list from a subquery: newer SQLite would store it as text otherwise */
  const j = JSON.stringify(l); await db.batch([db.prepare(BUMP), db.prepare("INSERT INTO ops_log (at, area, who, op, d) SELECT ?1, 'account', ?2, 'rename', json_object('n', json((SELECT json_group_array(json_array(p.id, p.name, p.title, j.value ->> 1, j.value ->> 2, p.cap, iif(json_array_length(j.value) > 3, j.value ->> 3, p.cap))) FROM json_each(?3) j JOIN ops_people p ON p.id = j.value ->> 0 WHERE p.name <> j.value ->> 1 OR p.title <> j.value ->> 2 OR (json_array_length(j.value) > 3 AND p.cap IS NOT j.value ->> 3))))").bind(now, me.id, j),
    db.prepare(`UPDATE ops_people SET name = j.value ->> 1, title = j.value ->> 2, cap = iif(json_array_length(j.value) > 3, j.value ->> 3, cap), seq = ${SEQ} FROM json_each(?) j WHERE ops_people.id = j.value ->> 0`).bind(j)]); return { ok: true, n: l.length };
}
async function admin(db, me, b, now, env) {
  if (!me.admin) return no('forbidden');
  if (!b) { const [u, k, l] = await db.batch([
      db.prepare("SELECT p.id, p.name, p.title, p.team, p.active, u.id AS user, u.admin, u.status, u.last_login AS last, u.sso IS NOT NULL AS sso, (SELECT count(*) FROM ops_creds c WHERE c.user = u.id) AS keys, i.invite FROM ops_people p LEFT JOIN ops_users u ON u.person = p.id LEFT JOIN (SELECT user, max(expires) AS invite FROM ops_invites WHERE used IS NULL GROUP BY user) i ON i.user = u.id"),
      db.prepare('SELECT id, name, team, created, created_by AS by, expires, used, revoked FROM ops_tokens ORDER BY created DESC LIMIT 100'), db.prepare("SELECT id, at, who, op, d FROM (SELECT * FROM ops_log ORDER BY id DESC LIMIT 5000) WHERE area = 'account' ORDER BY id DESC LIMIT 100")]);
    return { ok: true, sso: A.ssoOn(env), zalo: await F.receivers(), people: u.results, tokens: k.results, log: l.results.map(x => ({ ...x, d: JSON.parse(x.d) })) }; }
  const act = String(b.act || ''), u = idOk(b.person) ? await db.prepare('SELECT p.id, p.active, u.id AS user, u.admin, u.status FROM ops_people p LEFT JOIN ops_users u ON u.person = p.id WHERE p.id = ?').bind(b.person).first() : null;
  const last = "NOT EXISTS (SELECT 1 FROM ops_users o WHERE o.admin = 1 AND o.status = 'active' AND o.id <> ?1)", out = uid => db.prepare('DELETE FROM ops_sessions WHERE user = ?').bind(uid);
  if (act === 'names') { /* the names the company already edited in the shared simulation; nothing else is taken from it */
    const r = await db.prepare("SELECT json_extract(body, '$.names') AS n FROM work_state WHERE id = 1 AND json_valid(body)").first().catch(() => null); let n = {}; try { n = JSON.parse((r && r.n) || '{}') || {}; } catch {} const list = Object.entries(n).filter(([id, v]) => W.PERSON[id] && Array.isArray(v)).map(([id, v]) => [id, v[0], v[1]]); return list.length ? people(db, me, { list }, now) : no('nothing'); }
  if (act === 'token') { const name = str(b.name, 60), days = Math.max(1, Math.min(365, Math.round(+b.days) || 90)), team = b.team ? String(b.team) : null; if (!name) return no('need_topic'); if (team && !W.TEAM[team]) return no('bad_team'); const v = '3so_' + A.b64(A.rand(32)); await db.batch([db.prepare('INSERT INTO ops_tokens (id, hash, name, team, created, created_by, expires) VALUES (?, ?, ?, ?, ?, ?, ?)').bind(A.newId('k'), await A.sha(v), name, team, now, me.id, now + days * DAY), note(db, now, me.id, 'token', { name, team, days })]); return { ok: true, token: v }; }
  if (act === 'zalo') return F.choose(String(b.h || ''), !!b.on, (op, d) => note(db, now, me.id, op, d).run()); /* who gets finished videos on Zalo, see film.mjs */
  if (act === 'untoken') { const r = await db.prepare('UPDATE ops_tokens SET revoked = ? WHERE id = ? AND revoked IS NULL').bind(now, String(b.id || '')).run(); if (!r.meta.changes) return no('not_found'); await note(db, now, me.id, 'untoken', { id: String(b.id) }).run(); return { ok: true }; }
  /* a whole department at once: a code for everybody in the list who has never signed in. Five statements whatever the number of people (the free plan allows 50 per request).
     Whoever already works, is locked or has left is skipped and named, so a second press can never sign anybody out */
  if (act === 'invites') {
    const ids = [...new Set((Array.isArray(b.people) ? b.people : []).filter(idOk))].slice(0, 60); if (!ids.length) return no('bad_person');
    const l = await Promise.all(ids.map(async id => { const code = A.newCode(); return { id, code, uid: A.newId('u'), hash: await A.sha(A.normCode(code)) }; })), j = JSON.stringify(l.map(x => [x.id, x.uid, x.hash])), until = now + A.INVITE;
    const NEW = "json_each(?1) j JOIN ops_people p ON p.id = j.value ->> 0 AND p.active = 1", WAIT = `${NEW} JOIN ops_users u ON u.person = p.id AND u.status = 'invited'`;
    const got = await db.batch([
      db.prepare(`INSERT INTO ops_users (id, person, created, created_by) SELECT j.value ->> 1, p.id, ?2, ?3 FROM ${NEW} WHERE true ON CONFLICT (person) DO NOTHING`).bind(j, now, me.id),
      db.prepare(`UPDATE ops_invites SET used = ?2 WHERE used IS NULL AND user IN (SELECT u.id FROM ${WAIT})`).bind(j, now),
      db.prepare(`INSERT INTO ops_invites (hash, user, created, created_by, expires) SELECT j.value ->> 2, u.id, ?2, ?3, ?4 FROM ${WAIT}`).bind(j, now, me.id, until),
      db.prepare(`INSERT INTO ops_log (at, area, who, op, d) SELECT ?2, 'account', ?3, 'invites', json_object('n', json(json_group_array(p.id))) FROM ${WAIT} HAVING count(*) > 0`).bind(j, now, me.id),
      db.prepare(`SELECT p.id FROM ${WAIT}`).bind(j)
    ]), given = new Set(got[4].results.map(x => x.id)); return { ok: true, until, list: l.filter(x => given.has(x.id)).map(x => ({ id: x.id, code: x.code })), skipped: ids.filter(id => !given.has(id)) };
  }
  if (!u) return no('bad_person');
  if (act === 'invite') { if (!u.active || u.status === 'locked') return no('locked'); const uid = u.user || A.newId('u'), v = await invite(db, uid, me.id, now), l = u.user ? [] : [db.prepare('INSERT INTO ops_users (id, person, created, created_by) VALUES (?, ?, ?, ?)').bind(uid, u.id, now, me.id)];
    if (u.user && b.lost) l.push(db.prepare('DELETE FROM ops_creds WHERE user = ?').bind(uid), out(uid)); /* lost or stolen device */ await db.batch([...l, ...v.st, note(db, now, me.id, 'invite', { person: u.id, lost: !!b.lost })]); if (b.lost) await P.forget(db, u.id); return { ok: true, code: v.code, until: now + A.INVITE }; }
  if (act === 'active') { if (u.id === me.id) return no('self'); const on = !!b.on, n = await db.prepare("SELECT count(*) AS n FROM ops_tasks WHERE status <> 'done' AND (assignee = ?1 OR reviewer = ?1)").bind(u.id).first(), l = [db.prepare(BUMP), db.prepare(`UPDATE ops_people SET active = ?, seq = ${SEQ} WHERE id = ?`).bind(+on, u.id), note(db, now, me.id, 'active', { person: u.id, on, open: n.n })]; if (!on && u.user) l.push(db.prepare("UPDATE ops_users SET status = 'locked' WHERE id = ?").bind(u.user), out(u.user)); await db.batch(l); if (!on) await P.forget(db, u.id); return { ok: true, open: n.n }; }
  if (!u.user) return no('no_account');
  if (act === 'lock' || act === 'unlock' || act === 'admin') {
    const off = act === 'lock' || (act === 'admin' && !b.on); if (act === 'lock' && u.id === me.id) return no('self'); const set = act === 'lock' ? "status = 'locked'" : act === 'unlock' ? "status = CASE WHEN EXISTS (SELECT 1 FROM ops_creds c WHERE c.user = ?1) OR sso IS NOT NULL THEN 'active' ELSE 'invited' END" : `admin = ${b.on ? 1 : 0}`;
    const r = await db.prepare(`UPDATE ops_users SET ${set} WHERE id = ?1${off ? ` AND NOT (admin = 1 AND status = 'active' AND ${last})` : ''}`).bind(u.user).run(); if (!r.meta.changes) return no('last_admin'); await db.batch([...(act === 'lock' ? [out(u.user)] : []), note(db, now, me.id, act, { person: u.id, on: !!b.on })]); if (act === 'lock') await P.forget(db, u.id); return { ok: true }; }
  if (act === 'out') { await db.batch([out(u.user), note(db, now, me.id, 'out', { person: u.id })]); await P.forget(db, u.id); return { ok: true }; }
  if (act === 'sso') { const a = String(b.address || '').trim().toLowerCase(); if (a && !/^[^\s@]{1,64}@[^\s@]{3,190}$/.test(a)) return no('bad_address'); try { await db.batch([db.prepare('UPDATE ops_users SET sso = ? WHERE id = ?').bind(a ? await A.sha(a) : null, u.user), note(db, now, me.id, 'sso', { person: u.id, on: !!a })]); } catch (e) { if (/constraint/i.test(e.message)) return no('address_used'); throw e; } return { ok: true }; }
  return no('bad_op');
}

/* ---------- chat ---------- */
async function chat(db, me, b, now, tell) {
  const ch = String(b.ch || '').slice(0, 60), text = R.clip(b.text, 1000); if (!text) return no('need_content'); if (!/^[a-f0-9]{24}$/.test(b.req || '')) return no('bad_req'); let ok = ch === 'all';
  if (ch.startsWith('dm:')) { const [x, y, z] = ch.slice(3).split('|'); ok = !z && x < y && (x === me.id || y === me.id) && !!W.PERSON[x] && !!W.PERSON[y]; } else if (ch.startsWith('team:')) { const t = W.TEAM[ch.slice(5)]; ok = !!t && (me.id === 'ct' || t.owner === me.id || t.id === me.team); }
  else if (ch.startsWith('p:')) ok = !!await db.prepare(`SELECT 1 AS ok FROM ops_projects p WHERE p.id = ?3 AND ${SEE}`).bind(me.id, me.team, ch.slice(2)).first(); if (!ok) return no('bad_channel');
  const w = await db.prepare('INSERT INTO ops_chat (at, ch, who, text, req) VALUES (?, ?, ?, ?, ?) ON CONFLICT (req) DO NOTHING').bind(now, ch, me.id, text, b.req).run(); if (w.meta.changes && ch.startsWith('dm:')) tell(ch.slice(3).split('|').filter(x => x !== me.id), 'd'); return { ok: true };
}

export async function ops(req, env, route, ctx) {
  const db = env.DB, now = Date.now(), url = new URL(req.url), q = Object.fromEntries(url.searchParams), post = req.method === 'POST'; let b = null;
  if (route === 'ping') { const m = await meta(db); return send({ ok: true, ready: !!m, setup: !!m && !m.admins, key: String(env.OPS_SETUP_KEY || '').length >= 16, sso: A.ssoOn(env), v: R.VERSION }); }
  if (post) { if (!A.sameSite(req)) return send(no('bad_origin')); const t = await req.text(); if (t.length > 128 * 1024) return send(no('too_large')); try { b = JSON.parse(t || '{}'); } catch { return send(no('bad_json')); } if (!b || typeof b !== 'object' || Array.isArray(b)) return send(no('bad_json')); }
  else if (req.method !== 'GET') return new Response(null, { status: 405, headers: { allow: 'GET, POST' } });
  if (post && /^(login|invite)\/|^setup$/.test(route)) { const r = await door(req, env, db, route, b, now); if (r) return r; return send(no('not_found')); }
  /* a phone asking for news by itself is not a person at work: it does not make the session last longer */
  let me; try { me = await who(req, db, now, route === 'news'); } catch (e) { if (/no such table/.test(e.message)) return send(no('no_schema')); throw e; }
  if (route === 'logout' && post) { if (me) await db.batch([b.all ? db.prepare('DELETE FROM ops_sessions WHERE user = ?').bind(me.user) : db.prepare('DELETE FROM ops_sessions WHERE hash = ?').bind(me.hash), note(db, now, me.id, 'logout', { all: !!b.all })]); if (me && (b.all || b.h)) await P.forget(db, me.id, b.all ? '' : String(b.h)); return send({ ok: true }, { 'set-cookie': A.setCookie('', 0) }); }
  if (!me) return send(no('login'));
  if (route === 'sync' && !post) return send(await sync(db, me, q, now, Math.max(0, Math.min(600, Math.round(+env.OPS_POLL) || 0)))) /* seconds between two questions of an open page; the page uses 30 when this is not set */;
  if (route === 'news' && !post) return send(await P.news(db, me, q, now, SEE)); if (route === 'push' && !post) return send(await P.devices(db, me, q, url.origin));
  if (route === 'task' && !post) return send(idOk(q.id) ? await task(db, me, q.id) : no('not_found'));
  if (route === 'project' && !post) return send(idOk(q.id) ? await project(db, me, q.id) : no('not_found'));
  /* the page says whose screen it is; another tab may have signed in as somebody else meanwhile */
  if (post && b.as !== undefined && b.as !== me.id) return send(no('other_user'));
  if (route === 'admin') return send(await admin(db, me, b, now, env));
  if (!post) return send(no('not_found'));
  if (route === 'push') return send(await P.change(req, env, me, b, now, url.origin, (op, d) => note(db, now, me.id, op, d)));
  /* after the answer has been sent; whatever happens there, the saved work stays saved */
  const tell = (to, kind) => { if (ctx) ctx.waitUntil(P.tell(env, to, kind, now).catch(e => console.log('push_fail', String(e.message).slice(0, 80)))); };
  const film = x => { if (ctx) ctx.waitUntil(F.announce(env, x).catch(e => console.log('film_fail', String(e.message).slice(0, 80)))); };
  if (route === 'people') return send(await people(db, me, b, now)); if (route === 'chat') return send(await chat(db, me, b, now, tell));
  if (route === 'do') {
    if (b.v !== R.VERSION) return send(no('reload')); if (typeof b.req !== 'string' || !/^[a-f0-9]{24}$/.test(b.req)) return send(no('bad_req')); if (!R.OPS.includes(b.op)) return send(no('bad_op')); return send(await act(db, me, b, now, tell, film));
  }
  return send(no('not_found'));
}

/* ---------- integration accounts: read only ---------- */
export async function tokenOf(req, env, now) {
  const m = /^Bearer (3so_[A-Za-z0-9_-]{43})$/.exec(req.headers.get('authorization') || ''); if (!m) return null; const db = env.DB, h = await A.sha(m[1]);
  let r; try { r = await db.prepare('SELECT id, name, team, expires, used, revoked FROM ops_tokens WHERE hash = ?').bind(h).first(); } catch (e) { if (/no such table/.test(e.message)) return null; throw e; }
  if (!r || r.revoked || r.expires <= now) return null; if (!r.used || r.used < now - 36e5) await db.prepare('UPDATE ops_tokens SET used = ? WHERE id = ?').bind(now, r.id).run(); return r;
}
/* the same shape the assistant tools already read; one department only when the token was made for one */
export async function opsState(db, tk, now) {
  const f = "(?1 = '' OR p.team = ?1) AND (p.status <> 'done' OR p.done > ?2)", a = [tk.team || '', now - 60 * DAY], [p, t, n] = await db.batch([db.prepare(`SELECT p.no, p.id, p.data ->> 'topic' AS topic, p.data ->> 'tpl' AS tpl, p.data ->> 'goal' AS goal, p.team, p.owner, p.lead, p.status, p.due, p.done FROM ops_projects p WHERE ${f} ORDER BY p.no`).bind(...a),
    db.prepare(`SELECT t.no, t.id, t.pid, t.stage, t.data ->> 'title' AS title, t.data ->> 'creator' AS creator, t.data ->> 'progress' AS progress, t.team, t.assignee, t.reviewer, t.status, t.rev, t.due, t.done FROM ops_projects p CROSS JOIN ops_tasks t WHERE t.pid = p.id AND ${f} ORDER BY t.no LIMIT 4000`).bind(...a), db.prepare('SELECT id, name, title FROM ops_people')]);
  const S = { real: true, clock: now, names: Object.fromEntries(n.results.map(x => [x.id, [x.name, x.title]])), projects: p.results.map(x => ({ ...x, code: 'DA-' + String(x.no).padStart(3, '0'), result: null })), tasks: t.results.map(x => ({ ...x, code: 'CV-' + String(x.no).padStart(4, '0'), progress: +x.progress || 0 })) }; W.applyNames(S.names); return S;
}
export async function opsTask(db, t) { const [d, c, l] = await db.batch([db.prepare("SELECT data -> 'checklist' AS c FROM ops_tasks WHERE id = ?").bind(t.id), db.prepare('SELECT * FROM (SELECT * FROM ops_comments WHERE t = ? ORDER BY id DESC LIMIT 15) ORDER BY id').bind(t.id), db.prepare("SELECT at, who, op FROM ops_log WHERE t = ? AND area = 'work' AND op IN ('start', 'submit', 'approve', 'rework', 'accept') ORDER BY id DESC LIMIT 40").bind(t.id)]);
  const S = { start: 'doing', submit: 'review', approve: 'done', rework: 'rework', accept: 'done' }; return { ...t, checklist: JSON.parse(d.results[0].c || '[]'), comments: c.results, hist: l.results.reverse().map(x => ({ at: x.at, who: x.who, s: S[x.op] })) }; }

/* once an hour, with the bot's own check: throw away what has expired. History, submissions and decisions are never removed */
export async function prune(env) { const db = env.DB, now = Date.now(); if (!await meta(db)) return;
  await db.batch([db.prepare('DELETE FROM ops_sessions WHERE expires < ?1 OR seen < ?1 - ?2').bind(now, A.SESSION.idle), db.prepare('DELETE FROM ops_used WHERE until < ?').bind(now), db.prepare('DELETE FROM ops_invites WHERE expires < ?').bind(now - 30 * DAY), db.prepare('DELETE FROM ops_receipts WHERE at < ?').bind(now - 30 * DAY)]); await P.prune(db, now); }