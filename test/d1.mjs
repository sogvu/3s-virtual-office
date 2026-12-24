/* A stand-in for Cloudflare D1 on Node's own SQLite: same calls, batch() is one transaction that rolls back whole, free-plan limits enforced. */
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { root } from './helpers.mjs';
export const SQL = f => fs.readFileSync(path.join(root, 'worker', f), 'utf8');
export function d1({ old = true, ops = true } = {}) {
  const raw = new DatabaseSync(':memory:'); raw.exec('PRAGMA foreign_keys = ON'); if (old) raw.exec(SQL('schema.sql')); if (ops) raw.exec(SQL('migrations/0001_ops.sql'));
  const st = { calls: 0, statements: 0, max: 0 };
  const run1 = q => { if (q.args.length > 100) throw new Error('D1_ERROR: too many SQL variables'); if (q.sql.length > 100000) throw new Error('D1_ERROR: statement too long'); st.statements++; const s = raw.prepare(q.sql); const rows = s.columns().length ? s.all(...q.args) : null, m = rows ? { changes: 0, lastInsertRowid: 0 } : s.run(...q.args); return { success: true, results: rows || [], meta: { changes: Number(m.changes), last_row_id: Number(m.lastInsertRowid) } }; };
  const wrap = f => { try { return f(); } catch (e) { throw new Error('D1_ERROR: ' + e.message + ': SQLITE_CONSTRAINT'); } };
  const prep = (sql, args = []) => ({ sql, args, bind: (...a) => { a.forEach(x => { if (x === undefined) throw new Error('D1_TYPE_ERROR: undefined'); }); return prep(sql, a.map(x => typeof x === 'boolean' ? +x : x)); }, async all() { st.calls++; return wrap(() => run1(this)); }, async run() { st.calls++; return wrap(() => run1(this)); }, async first(c) { st.calls++; const r = wrap(() => run1(this)).results[0]; return r ? c ? r[c] : r : null; } });
  return { raw, st, prepare: prep, async batch(l) { st.calls++; return wrap(() => { raw.exec('BEGIN IMMEDIATE'); try { const r = l.map(run1); raw.exec('COMMIT'); return r; } catch (e) { raw.exec('ROLLBACK'); throw e; } }); } };
}
