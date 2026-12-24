/* A made-up company on the real server code: the Worker, a real SQL database in memory, passkey devices in software. Nothing leaves this process. */
import assert from 'node:assert/strict';
import { createHash, generateKeyPairSync, randomBytes, sign as nodeSign } from 'node:crypto';
import { d1 } from './d1.mjs';
import worker from '../worker/worker.mjs';
import * as A from '../worker/auth.mjs';
export { worker, A };
export const R = globalThis.W3SRules, W = globalThis.W3S, ORIGIN = 'https://work.example.test', SETUP = randomBytes(18).toString('hex'), rid = () => randomBytes(12).toString('hex');

/* a passkey device in a few lines: makes a key, answers a challenge */
const bstr = b => b.length < 24 ? Buffer.concat([Buffer.from([0x40 | b.length]), b]) : b.length < 256 ? Buffer.concat([Buffer.from([0x58, b.length]), b]) : Buffer.concat([Buffer.from([0x59, b.length >> 8, b.length & 255]), b]);
const tstr = s => Buffer.concat([Buffer.from([0x60 | s.length]), Buffer.from(s)]);
export function device({ host = 'work.example.test', origin = ORIGIN, flags = 0x45 } = {}) {
  const { privateKey, publicKey } = generateKeyPairSync('ec', { namedCurve: 'P-256' }), jwk = publicKey.export({ format: 'jwk' }), id = randomBytes(16); let n = 0; const rp = createHash('sha256').update(host).digest(), head = f => { const b = Buffer.alloc(5); b[0] = f; b.writeUInt32BE(++n, 1); return Buffer.concat([rp, b]); }, client = (type, challenge) => Buffer.from(JSON.stringify({ type, challenge, origin, crossOrigin: false }));
  return { create(ch) { const cose = Buffer.concat([Buffer.from([0xa5, 0x01, 0x02, 0x03, 0x26, 0x20, 0x01, 0x21]), bstr(Buffer.from(jwk.x, 'base64url')), Buffer.from([0x22]), bstr(Buffer.from(jwk.y, 'base64url'))]), auth = Buffer.concat([head(flags), Buffer.alloc(16), Buffer.from([0, 16]), id, cose]);
      return { id: id.toString('base64url'), client: client('webauthn.create', ch).toString('base64url'), attestation: Buffer.concat([Buffer.from([0xa3]), tstr('fmt'), tstr('none'), tstr('attStmt'), Buffer.from([0xa0]), tstr('authData'), bstr(auth)]).toString('base64url') }; },
    get(ch, f = 0x05) { const c = client('webauthn.get', ch), a = head(f); return { id: id.toString('base64url'), client: c.toString('base64url'), auth: a.toString('base64url'), sig: nodeSign('sha256', Buffer.concat([a, createHash('sha256').update(c).digest()]), privateKey).toString('base64url') }; }, rewind() { n = 0; } };
}
/* `raw` and `fetcher`: the same company on another server, e.g. Cloudflare's own local one (test/worker) */
export function office({ origin = ORIGIN, max = 45, raw = null, fetcher = null } = {}) {
  const db = raw ? { raw, st: { calls: 0 } } : d1(), env = { DB: db, OPS_SETUP_KEY: SETUP, ASSETS: { fetch: async () => new Response('', { status: 404 }) } };
  const call = async (path, o = {}) => { const post = 'body' in o; db.st.calls = 0; const r = await (fetcher || (q => worker.fetch(q, env, O.ctx)))(new Request(O.origin + '/api/ops/' + path, { method: post ? 'POST' : 'GET', headers: { ...(post ? { 'content-type': 'application/json', 'x-3s': '1', origin: O.origin } : {}), ...(o.cookie ? { cookie: o.cookie } : {}), ...o.headers }, body: post ? JSON.stringify(o.body) : undefined })); assert.ok(db.st.calls <= max, 'too many D1 calls: ' + db.st.calls); const j = await r.json(), c = r.headers.get('set-cookie'); return { ...j, cookie: c ? c.split(';')[0] : undefined, setCookie: c }; };
  const join = async code => { const dev = device({ origin: O.origin, host: new URL(O.origin).hostname }), o = await call('invite/open', { body: { code } }); assert.ok(o.ok, o.error); const f = await call('invite/finish', { body: { code, cred: dev.create(o.challenge) } }); assert.ok(f.ok, f.error); return { dev, cookie: f.cookie, id: o.person.id }; };
  const O = { origin, db, env, call, join, jobs: [], ctx: { waitUntil: p => O.jobs.push(p) }, async settle() { while (O.jobs.length) await O.jobs.shift(); }, users: {}, async first(p = 'hc-0') { const s = await call('setup', { body: { key: SETUP, person: p } }); assert.ok(s.ok, s.error); return O.users[p] = await join(s.code); },
    async add(...ps) { for (const p of ps) { const i = await call('admin', { cookie: O.users['hc-0'].cookie, body: { act: 'invite', person: p } }); assert.ok(i.ok, i.error); O.users[p] = await join(i.code); } }, as: p => O.users[p].cookie,
    do: (p, cmd, req = rid()) => call('do', { cookie: O.as(p), body: { v: R.VERSION, req, ...cmd } }), task: id => { const r = db.raw.prepare('SELECT no, nc, data FROM ops_tasks WHERE id = ?').get(id); return r && { ...JSON.parse(r.data), no: r.no, nc: r.nc }; }, proj: id => JSON.parse(db.raw.prepare('SELECT data FROM ops_projects WHERE id = ?').get(id).data), cur: pid => O.task(O.proj(pid).cur), n: (t, w = '1') => db.raw.prepare(`SELECT count(*) AS n FROM ${t} WHERE ${w}`).get().n,
    async sync(p, q = {}) { const r = await call('sync?' + new URLSearchParams(q), { cookie: O.as(p) }); return r; },
    /* do the current step up to "submitted"; returns the task */
    async hand(pid, extra = {}) { const t = O.cur(pid), who = t.assignee, ok = async c => { const r = await O.do(who, { t: t.id, ver: O.task(t.id).ver, ...c }); assert.ok(r.ok, t.k + ' ' + c.op + ': ' + r.error); }; await ok({ op: 'start' }); for (let i = 0; i < t.checklist.length; i++) if (!O.task(t.id).checklist[i].ok) await ok({ op: 'check', i, ok: true });
      const p = O.proj(pid), body = t.k === 'plan' ? { items: O.plan(p) } : t.need === 'link' || t.k === 'publish' ? { url: 'https://drive.example.com/' + t.id, at: Date.now() } : t.k === 'report48' ? { values: Object.fromEntries(p.kpis.map((k, i) => [k.id, [52000, 5.4][i]])), source: 'YouTube Studio' } : { text: 'Nội dung ' + t.name }; await ok({ op: 'submit', ...body, note: t.rev ? 'Đã sửa theo góp ý' : '', ...extra }); return O.task(t.id); },
    plan: (p, who = { a: 'gm-2', b: 'gm-1' }) => R.draftPlan(p, { now: Date.now(), members: t => W.members(t), load: () => 0 }).map((x, i) => ({ ...x, assignee: i % 2 ? who.a : who.b, reviewer: p.lead, criteria: 'Đủ nội dung' })), judge: (p, t, op, note = '') => O.do(p, { op, t: t.id, ver: t.ver, sub: t.id + '.' + (t.rev + 1), note }) }; return O;
}
export const video = async (O, topic = 'Chuyến tàu đêm') => { const r = await O.do('gd', { op: 'create', team: 'gm', topic, days: 14, tpl: 'video' }); assert.ok(r.ok, r.error); return r.p.id; };
