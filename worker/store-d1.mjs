/* Blob-store look-alike on top of D1 so the Zalo bot code runs unchanged:
   get(key, {type:'json'}), setJSON(key, value), delete(key), list({prefix}) -> {blobs:[{key}]} */
export function d1Store(db) {
  return {
    async get(k, o) { const r = await db.prepare('SELECT v FROM kv WHERE k = ?').bind(k).first(); if (!r) return null; return o && o.type === 'json' ? JSON.parse(r.v) : r.v; },
    async setJSON(k, v) { await db.prepare('INSERT INTO kv (k, v, at) VALUES (?1, ?2, ?3) ON CONFLICT(k) DO UPDATE SET v = ?2, at = ?3').bind(k, JSON.stringify(v), Date.now()).run(); },
    async set(k, v) { await db.prepare('INSERT INTO kv (k, v, at) VALUES (?1, ?2, ?3) ON CONFLICT(k) DO UPDATE SET v = ?2, at = ?3').bind(k, String(v), Date.now()).run(); },
    async delete(k) { await db.prepare('DELETE FROM kv WHERE k = ?').bind(k).run(); },
    async list(o = {}) { const p = o.prefix || ''; const r = await db.prepare("SELECT k FROM kv WHERE substr(k, 1, ?1) = ?2 ORDER BY k LIMIT 1000").bind(p.length, p).all(); return { blobs: r.results.map(x => ({ key: x.k })) }; }
  };
}
