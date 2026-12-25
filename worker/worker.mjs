/* 3S on Cloudflare (Workers free plan).
   Static files (office 3D, 3S Work) are served straight from assets and never reach this code.
   This Worker only answers /api/*:
     /api/zalo/*  – the Zalo bot (daily summary, commands, webhook)
     /api/work/*  – shared company data for 3S Work (+ /api/work/chat)
     /api/ops/*   – real operation: personal accounts, every change checked and saved here (see ops.mjs)
     /api/mcp     – MCP server for AI assistants (see chat-mcp.mjs)

   Free plan = about 10 ms of CPU per request, so the server never parses the 600 KB state:
   it stores and returns it as text. The company clock runs in one browser tab at a time (the
   "leader", chosen by a 45 s lease); that tab folds queued actions into the state and uploads it.
   Every action is still checked here against a small who-may-do-what index before it is queued.

   GET  /api/work/ping                                   – {ready}: is WORK_KEY set?
   GET  /api/work/state?rev=N&cid=TAB&lead=1  (x-work-key) – state text (or {same}) + queued actions; lead=1 asks for the lease
   POST /api/work/act                         (x-work-key) – queue one action {op, who, ...}
   POST /api/work/snapshot?cid=&base=&applied= (x-work-key) – leader only; body = index JSON + "\n" + state JSON */
import { createHash, timingSafeEqual } from 'node:crypto';
import zaloHandler from './zalo/api.mjs';
import zaloDaily from './zalo/daily.mjs';
import { d1Store } from './store-d1.mjs';
import '../public/work-core.js';
import { chat, mcp } from './chat-mcp.mjs';
import { ops, prune } from './ops.mjs';
import { morning } from './push.mjs';
import { recent } from './film.mjs';

const W = globalThis.W3S;
const LEASE = 45000, MAX_STATE = 1900000, MAX_ACT = 8 * 1024, KEEP_ACTS = 10 * 60000;
const OPS = new Set(['start', 'submit', 'approve', 'rework', 'comment', 'video', 'check', 'create', 'settings', 'people', 'post', 'assign', 'reviewer', 'due']);
const HDR = { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' };
const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: HDR });
const text = t => new Response(t, { headers: HDR });

function bind(env) { globalThis.__ENV = env; globalThis.__KV = { ...d1Store(env.DB), videos: () => recent(env.DB) }; }
const sha = s => createHash('sha256').update(String(s)).digest();
const ready = env => String(env.WORK_KEY || '').length >= 6;
const keyOk = (env, k) => ready(env) && timingSafeEqual(sha(k), sha(env.WORK_KEY));
const cut = (v, n) => String(v ?? '').trim().slice(0, n);

/* clean, size-limited copy of an action; anything not listed is dropped */
function clean(b) {
  const o = { op: cut(b.op, 10), who: cut(b.who, 12) }; if (/^[a-f0-9]{16,24}$/.test(b.n || '')) o.n = b.n; /* the sender's own number: the same action sent twice is queued once */
  if (!OPS.has(o.op)) return null;
  if (!W.PERSON[o.who]) return null;
  if (b.t != null) o.t = cut(b.t, 16);
  if (o.op === 'approve' || o.op === 'rework') o.note = cut(b.note, 300);
  if (o.op === 'comment') { o.text = cut(b.text, 500); if (!o.text) return null; }
  if (o.op === 'video') { o.url = cut(b.url, 500); if (o.url && !(o.url = W.linkOf(o.url))) return null; }
  if (o.op === 'assign' || o.op === 'reviewer' || o.op === 'due') { o.why = cut(b.why, 300); if (o.op === 'due') { o.due = Math.round(+b.due); if (!(o.due > 0 && o.due < 1e14)) return null; } else { o.to = cut(b.to, 12); if (!W.PERSON[o.to]) return null; } }
  if (o.op === 'check') { o.i = Math.max(0, Math.min(99, parseInt(b.i, 10) || 0)); o.ok = !!b.ok; }
  if (o.op === 'create') { o.team = cut(b.team, 8); o.topic = cut(b.topic, 120); o.days = Math.max(2, Math.min(60, Math.round(+b.days || 10))); o.priority = b.priority === 'high' ? 'high' : 'normal'; o.goal = cut(b.goal, 200); o.nonce = cut(b.nonce, 16); if (+b.due > 0 && +b.due < 1e14) o.due = Math.round(+b.due); if (!o.topic) return null; if (W.isChannel(cut(b.channel, 8))) { o.channel = cut(b.channel, 8); if (+b.postAt > 0 && +b.postAt < 1e14) o.postAt = Math.round(+b.postAt); } }
  if (o.op === 'post') { o.p = cut(b.p, 16); o.channel = cut(b.channel, 8); o.at = b.at == null || b.at === '' ? null : Math.round(+b.at); if (!o.p || (o.channel && !W.isChannel(o.channel)) || (o.at != null && !(o.at > 0 && o.at < 1e14))) return null; }
  if (o.op === 'people') { if (!Array.isArray(b.list)) return null; o.list = b.list.slice(0, 60).filter(x => Array.isArray(x) && W.PERSON[String(x[0])]).map(x => [String(x[0]), W.cleanText(x[1], 40), W.cleanText(x[2], 60)]); if (!o.list.length) return null; }
  if (o.op === 'settings') { if (typeof b.on === 'boolean') o.on = b.on; if ([1, 10, 60].includes(b.speed)) o.speed = b.speed; if (typeof b.mine === 'boolean') o.mine = b.mine; }
  return o;
}
/* the rules of the page itself (W3S.policy) on the leader's short list, brought up to date with what is queued for that task. true or the reason */
function allowed(o, idx, queued) {
  if (['settings', 'people', 'create'].includes(o.op)) return W.policy(o, o.who) || true;
  if (o.op === 'video' || o.op === 'post') return true; /* finished tasks and the projects themselves are not on the short list: the browser that runs the clock checks these against the real state */
  const r = idx && idx.t && idx.t[o.t]; if (!r) return 'bad_task'; let t = { assignee: r[0], reviewer: r[1], status: r[2], checklist: typeof r[3] === 'string' ? [...r[3]].map(c => ({ ok: c === '1' })) : null }; /* a list made by an older page has no steps */
  for (const b of queued) if (t && !W.policy(b, b.who, t)) t = W.stepOf(b, t);
  return t ? W.policy(o, o.who, t) || true : 'bad_task';
}

async function work(req, env, route) {
  if (route === 'ping') return json({ ok: true, ready: ready(env) });
  if (!ready(env)) return json({ ok: false, error: 'no_work_key' });
  if (!keyOk(env, req.headers.get('x-work-key') || '')) return json({ ok: false, error: 'bad_key' });
  const db = env.DB, now = Date.now(), u = new URL(req.url), cid = cut(u.searchParams.get('cid'), 40);
  if (route === 'chat') return chat(req, env);

  if (route === 'state' && req.method === 'GET') {
    let lead = false;
    if (cid && u.searchParams.get('lead') === '1') {
      const r = await db.prepare('UPDATE work_state SET holder = ?1, until = ?2 WHERE id = 1 AND (holder = ?1 OR until < ?3)').bind(cid, now + LEASE, now).run();
      lead = r.meta.changes > 0;
    }
    const row = await db.prepare('SELECT rev, applied, holder, until, updated FROM work_state WHERE id = 1').first();
    if (!row) return json({ ok: false, error: 'no_schema' });
    const acts = await db.prepare('SELECT id, at, body FROM work_actions WHERE id > ? ORDER BY id LIMIT 300').bind(row.applied).all();
    const pending = '[' + acts.results.map(a => `{"id":${a.id},"at":${a.at},"b":${a.body}}`).join(',') + ']';
    const head = `{"ok":true,"rev":${row.rev},"applied":${row.applied},"lead":${lead},"leader":${row.until > now},"now":${now},"b":${W.BUILD},"updated":${row.updated},"pending":${pending}`;
    const rev = u.searchParams.has('rev') ? +u.searchParams.get('rev') : -1;
    if (rev === row.rev) return text(head + ',"same":true}');
    const b = await db.prepare('SELECT body FROM work_state WHERE id = 1').first();
    return text(head + ',"state":' + (b && b.body ? b.body : 'null') + '}');
  }

  if (route === 'act' && req.method === 'POST') {
    const t = await req.text(); if (t.length > MAX_ACT) return json({ ok: false, error: 'too_large' });
    let b; try { b = JSON.parse(t); } catch { return json({ ok: false, error: 'bad_json' }); }
    const o = b && typeof b === 'object' ? clean(b) : null; if (!o) return json({ ok: false, error: 'bad_action' });
    const [ix, q, dup] = (await db.batch([db.prepare('SELECT idx FROM work_state WHERE id = 1'), db.prepare("SELECT body FROM work_actions WHERE id > (SELECT applied FROM work_state WHERE id = 1) AND body ->> 't' = ? ORDER BY id LIMIT 100").bind(o.t || ''), db.prepare("SELECT id FROM work_actions WHERE body ->> 'n' = ?").bind(o.n || '')])).map((r, i) => i === 1 ? r.results : r.results[0]);
    if (dup) return json({ ok: true, id: dup.id, again: true });
    let idx = null; try { idx = ix && ix.idx ? JSON.parse(ix.idx) : null; } catch {}
    const ok = allowed(o, idx, q.map(x => JSON.parse(x.body))); if (ok !== true) return json({ ok: false, error: ok });
    const same = "SELECT id FROM work_actions WHERE body ->> 'n' = ?1", r = await db.prepare(`INSERT INTO work_actions (at, who, body) SELECT ?2, ?3, ?4 WHERE NOT EXISTS (${same})`).bind(o.n || '', now, o.who, JSON.stringify(o)).run();
    if (!r.meta.changes) return json({ ok: true, id: (await db.prepare(same).bind(o.n).first()).id, again: true }); /* the first one arrived a moment ago */
    return json({ ok: true, id: r.meta.last_row_id });
  }

  if (route === 'snapshot' && req.method === 'POST') {
    const base = parseInt(u.searchParams.get('base'), 10), applied = parseInt(u.searchParams.get('applied'), 10);
    if (!cid || !(base >= 0) || !(applied >= 0)) return json({ ok: false, error: 'bad_args' });
    if (+(req.headers.get('content-length') || 0) > MAX_STATE) return json({ ok: false, error: 'too_large' });
    const t = req.headers.get('x-gz') === '1' ? await new Response(req.body.pipeThrough(new DecompressionStream('gzip'))).text() : await req.text();
    if (t.length > MAX_STATE) return json({ ok: false, error: 'too_large' });
    const nl = t.indexOf('\n'); if (nl < 2 || nl > 64 * 1024) return json({ ok: false, error: 'bad_body' });
    const idx = t.slice(0, nl), body = t.slice(nl + 1);
    if (!idx.startsWith('{"t":') || !body.startsWith('{"v":1,')) return json({ ok: false, error: 'bad_body' });
    const r = await db.prepare('UPDATE work_state SET body = ?1, idx = ?2, rev = rev + 1, applied = ?3, updated = ?4, until = ?5 WHERE id = 1 AND rev = ?6 AND holder = ?7 AND until >= ?4 AND applied <= ?3')
      .bind(body, idx, applied, now, now + LEASE, base, cid).run();
    if (!r.meta.changes) return json({ ok: false, error: 'conflict' });
    await db.prepare('DELETE FROM work_actions WHERE id <= ? AND at < ?').bind(applied, now - KEEP_ACTS).run();
    return json({ ok: true, rev: base + 1 });
  }
  return json({ ok: false, error: 'not_found' }, 404);
}

export default {
  async fetch(req, env, ctx) {
    bind(env);
    const p = new URL(req.url).pathname;
    try {
      if (p.startsWith('/api/zalo/')) return await zaloHandler(req);
      if (p.startsWith('/api/work/')) return await work(req, env, p.slice(10).replace(/\/+$/, ''));
      if (p.startsWith('/api/ops/')) return await ops(req, env, p.slice(9).replace(/\/+$/, ''), ctx);
      if (p === '/api/mcp' || p === '/api/mcp/') return await mcp(req, env, keyOk);
    } catch (e) {
      return json({ ok: false, error: 'server' }, 500);
    }
    if (p === '/') return env.ASSETS.fetch(new Request(new URL('/index.html', req.url), req)); /* html_handling is off so /du-an.html is never redirected */
    return env.ASSETS.fetch(req);
  },
  async scheduled(event, env, ctx) {
    bind(env);
    /* two timers, see wrangler.toml: the morning summary on people's phones, and everything that happens once an hour */
    if (event.cron === '*/5 1 * * *') return ctx.waitUntil(morning(env, event.scheduledTime).catch(e => console.log('push_fail', String(e.message).slice(0, 80))));
    ctx.waitUntil(prune(env).catch(() => {}));
    ctx.waitUntil(zaloDaily(new Request('https://cron.local/api/zalo/daily')));
  }
};
