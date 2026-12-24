/* Who is this? Accounts for real operation: passkeys (WebAuthn), or Cloudflare Access when the company has it, then a session cookie.
   Only standard pieces: signatures are checked by WebCrypto, secrets are random and stored as SHA-256, nothing is encrypted by hand.
   There are no passwords to leak or to forget, and no default account: the first administrator is made with OPS_SETUP_KEY, a secret only the owner sets. */
const enc = new TextEncoder(), HOUR = 36e5, DAY = 24 * HOUR;
export const SESSION = { max: 7 * DAY, idle: 2 * DAY, touch: HOUR }, INVITE = 3 * DAY, CHALLENGE = 5 * 60000, COOKIE = '__Host-3s-ops';
export const b64 = b => { let s = ''; for (const x of new Uint8Array(b)) s += String.fromCharCode(x); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
export const unb64 = s => { if (typeof s !== 'string' || s.length > 12000 || !/^[A-Za-z0-9_-]*$/.test(s)) throw new Error('b64'); const t = atob(s.replace(/-/g, '+').replace(/_/g, '/')), u = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) u[i] = t.charCodeAt(i); return u; };
export const rand = n => crypto.getRandomValues(new Uint8Array(n));
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
export const sha = async s => hex(await crypto.subtle.digest('SHA-256', typeof s === 'string' ? enc.encode(s) : s));
export const newId = (k, n = 6) => k + hex(rand(n));
/* 20 letters without look-alikes: 100 bits, cannot be guessed, can be read aloud */
const ABC = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
export const newCode = () => [...rand(20)].map((x, i) => (i && i % 5 === 0 ? '-' : '') + ABC[x & 31]).join('');
export const normCode = s => String(s ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 40);
export async function sameSecret(a, b) { const [x, y] = await Promise.all([sha(String(a ?? '')), sha(String(b ?? ''))]); let d = 0; for (let i = 0; i < x.length; i++) d |= x.charCodeAt(i) ^ y.charCodeAt(i); return d === 0; }

/* ---------- challenges: signed, not stored, so nobody can fill the database without an account ---------- */
const macKey = k => crypto.subtle.importKey('raw', enc.encode(k), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']);
export async function challenge(key, purpose, now) {
  const head = new Uint8Array(24); head.set(rand(16)); new DataView(head.buffer).setFloat64(16, now + CHALLENGE);
  const mac = new Uint8Array(await crypto.subtle.sign('HMAC', await macKey(key), new Uint8Array([...head, ...enc.encode(purpose)]))), out = new Uint8Array(56); out.set(head); out.set(mac, 24); return b64(out);
}
export async function challengeOk(key, purpose, c, now) {
  let u; try { u = unb64(c); } catch { return false; } if (u.length !== 56) return false; const head = u.slice(0, 24), until = new DataView(head.buffer).getFloat64(16);
  return await crypto.subtle.verify('HMAC', await macKey(key), u.slice(24), new Uint8Array([...head, ...enc.encode(purpose)])) && until > now && until <= now + CHALLENGE + 1000;
}

/* ---------- WebAuthn ---------- */
/* the few CBOR shapes an authenticator sends: whole numbers, byte strings, text, lists, maps */
export function cbor(u, at = 0) {
  const v = new DataView(u.buffer, u.byteOffset, u.byteLength);
  const read = depth => {
    if (depth > 6 || at >= u.length) throw new Error('cbor'); const b = u[at++], kind = b >> 5; let n = b & 31;
    if (n === 24) n = u[at++]; else if (n === 25) { n = v.getUint16(at); at += 2; } else if (n === 26) { n = v.getUint32(at); at += 4; } else if (n > 26) throw new Error('cbor');
    if (kind === 0) return n; if (kind === 1) return -1 - n;
    if (kind === 2 || kind === 3) { if (at + n > u.length) throw new Error('cbor'); const s = u.slice(at, at + n); at += n; return kind === 2 ? s : new TextDecoder().decode(s); }
    if (kind === 4) { if (n > 64) throw new Error('cbor'); return Array.from({ length: n }, () => read(depth + 1)); }
    if (kind === 5) { if (n > 64) throw new Error('cbor'); const m = new Map(); for (let i = 0; i < n; i++) { const k = read(depth + 1); m.set(k, read(depth + 1)); } return m; }
    if (kind === 7 && (n === 20 || n === 21 || n === 22)) return n === 21; throw new Error('cbor');
  };
  const value = read(0); return { value, at };
}
async function readClient(json, type, ctx) {
  const c = JSON.parse(new TextDecoder().decode(json)); if (c.type !== type || c.origin !== ctx.origin || c.crossOrigin === true) return false; return challengeOk(ctx.key, ctx.purpose, c.challenge, ctx.now).then(ok => ok ? c.challenge : false);
}
async function readAuth(a, host) {
  if (a.length < 37) return null; const id = new Uint8Array(await crypto.subtle.digest('SHA-256', enc.encode(host))); for (let i = 0; i < 32; i++) if (a[i] !== id[i]) return null;
  const f = a[32]; if (!(f & 1) || !(f & 4)) return null; /* the person was there, and the device checked who it was (fingerprint, face or PIN) */
  return { flags: f, count: new DataView(a.buffer, a.byteOffset).getUint32(33) };
}
const ALG = { '-7': { imp: { name: 'ECDSA', namedCurve: 'P-256' }, ver: { name: 'ECDSA', hash: 'SHA-256' } }, '-257': { imp: { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, ver: { name: 'RSASSA-PKCS1-v1_5' } } };
/* new passkey → { id, alg, key } or null */
export async function readNewKey(cred, ctx) {
  try {
    const ch = await readClient(unb64(cred.client), 'webauthn.create', ctx); if (!ch) return null; const att = cbor(unb64(cred.attestation)).value, a = att.get('authData'), h = await readAuth(a, ctx.host); if (!h || !(h.flags & 64)) return null;
    const n = new DataView(a.buffer, a.byteOffset).getUint16(53), id = a.slice(55, 55 + n); if (n < 8 || n > 1023 || b64(id) !== cred.id) return null; const k = cbor(a, 55 + n).value, alg = k.get(3); let jwk;
    if (alg === -7 && k.get(1) === 2 && k.get(-1) === 1) jwk = { kty: 'EC', crv: 'P-256', x: b64(k.get(-2)), y: b64(k.get(-3)) }; else if (alg === -257 && k.get(1) === 3) jwk = { kty: 'RSA', n: b64(k.get(-1)), e: b64(k.get(-2)) }; else return null;
    await crypto.subtle.importKey('jwk', jwk, ALG[alg].imp, false, ['verify']); return { id: cred.id, alg, key: JSON.stringify(jwk), count: h.count, challenge: ch };
  } catch { return null; }
}
/* ECDSA signatures arrive as DER; WebCrypto wants the two numbers side by side */
function derToRaw(d) { const o = new Uint8Array(64); let at = 2; if (d[0] !== 0x30) throw new Error('der'); if (d[1] & 0x80) at += d[1] & 0x7f; for (let k = 0; k < 2; k++) { if (d[at++] !== 2) throw new Error('der'); let n = d[at++], s = at; at += n; while (n > 32) { if (d[s] !== 0) throw new Error('der'); s++; n--; } o.set(d.slice(s, s + n), 32 * k + 32 - n); } return o; }
/* sign-in: does this answer come from the stored key? → { count, challenge } or null */
export async function checkKey(cred, row, ctx) {
  try {
    const cj = unb64(cred.client), ch = await readClient(cj, 'webauthn.get', ctx); if (!ch) return null; const a = unb64(cred.auth), h = await readAuth(a, ctx.host); if (!h) return null; if (h.count && row.count && h.count <= row.count) return null; /* a copied key */
    const key = await crypto.subtle.importKey('jwk', JSON.parse(row.key), ALG[row.alg].imp, false, ['verify']), sum = new Uint8Array(await crypto.subtle.digest('SHA-256', cj)), sig = unb64(cred.sig);
    return await crypto.subtle.verify(ALG[row.alg].ver, key, row.alg === -7 ? derToRaw(sig) : sig, new Uint8Array([...a, ...sum])) ? { count: h.count, challenge: ch } : null;
  } catch { return null; }
}

/* ---------- Cloudflare Access (optional): the signed header it adds to every request ---------- */
let certs = null, certsAt = 0;
export const ssoOn = env => /^[a-z0-9-]+\.cloudflareaccess\.com$/.test(env.ACCESS_TEAM_DOMAIN || '') && String(env.ACCESS_AUD || '').length >= 32;
export async function ssoWho(req, env, now, get = fetch) {
  if (!ssoOn(env)) return null; const t = req.headers.get('cf-access-jwt-assertion'); if (!t || t.length > 8000) return null;
  try {
    const [h, p, s] = t.split('.'), dec = x => JSON.parse(new TextDecoder().decode(unb64(x))), head = dec(h), body = dec(p); if (head.alg !== 'RS256') return null;
    const iss = 'https://' + env.ACCESS_TEAM_DOMAIN; if (!certs || now - certsAt > HOUR || !certs.some(k => k.kid === head.kid)) { if (certs && now - certsAt < 60000) return null; certs = (await (await get(iss + '/cdn-cgi/access/certs')).json()).keys; certsAt = now; }
    const jwk = certs.find(k => k.kid === head.kid); if (!jwk) return null; const key = await crypto.subtle.importKey('jwk', { kty: jwk.kty, n: jwk.n, e: jwk.e }, ALG[-257].imp, false, ['verify']);
    if (!await crypto.subtle.verify(ALG[-257].ver, key, unb64(s), enc.encode(h + '.' + p))) return null;
    if (body.iss !== iss || ![].concat(body.aud).includes(env.ACCESS_AUD) || !(body.exp * 1000 > now) || (body.nbf && body.nbf * 1000 > now + 60000) || typeof body.email !== 'string') return null; return sha(body.email.trim().toLowerCase());
  } catch { return null; }
}

/* ---------- sessions ---------- */
export const cookieOf = req => { const m = new RegExp('(?:^|;\\s*)' + COOKIE + '=([A-Za-z0-9_-]{43})(?:;|$)').exec(req.headers.get('cookie') || ''); return m ? m[1] : ''; };
export const setCookie = (v, age) => `${COOKIE}=${v}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${age}`;
export async function newSession(user, via, now) { const v = b64(rand(32)); return { v, row: [await sha(v), user, via, now, now, now + SESSION.max] }; }
/* a page of another site can neither set this header nor send JSON here without the browser asking first; the origin is checked as well */
export function sameSite(req) { const o = req.headers.get('origin'), s = req.headers.get('sec-fetch-site'); return req.headers.get('x-3s') === '1' && /^application\/json\b/.test(req.headers.get('content-type') || '') && (!o || o === new URL(req.url).origin) && (!s || s === 'same-origin'); }
