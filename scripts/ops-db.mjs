/* Checks for the company database, always on a copy: it reads export files made by `wrangler d1 export` and never contacts Cloudflare.
     npm run db -- check <export.sql>                  what is inside, and is every link between records intact?
     npm run db -- rehearse <export.sql>               install the new tables on that copy, prove the old ones did not change, take them out again, prove it once more
     npm run db -- compare <a.sql> <b.sql>             the same rows in both files? used after every restore
     npm run db -- restore <export.sql> --out ready.sql  the same data as a file Cloudflare accepts: it refuses any statement over 100 KB,
                                                       and the shared simulation alone is several times that, so long texts are sent in pieces
     npm run db -- v1 <export.sql|state.json>          list the projects of the shared simulation. Nothing is converted unless it is named:
                     --projects p12,p15 --out new.sql  write those projects as real records into a file (see scripts/v1-to-ops.mjs)
   Names, topics and messages are company data: only counts and record ids are printed. */
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { pathToFileURL } from 'node:url';

const root = path.resolve(import.meta.dirname, '..'), sqlFile = f => fs.readFileSync(path.join(root, 'worker', f), 'utf8');
export const UP = () => sqlFile('migrations/0001_ops.sql'), DOWN = () => sqlFile('migrations/0001_ops.down.sql'), OLD = () => sqlFile('schema.sql');
export const open = (...sql) => { const db = new DatabaseSync(':memory:'); db.exec('PRAGMA foreign_keys = OFF'); sql.forEach(s => db.exec(s)); return db; };
const q = n => '"' + n.replaceAll('"', '""') + '"', all = (db, s, ...a) => db.prepare(s).all(...a), one = (db, s, ...a) => Object.values(db.prepare(s).get(...a))[0];

const seqOf = db => one(db, "SELECT count(*) FROM sqlite_schema WHERE name = 'sqlite_sequence'") ? Object.fromEntries(all(db, 'SELECT name, seq FROM sqlite_sequence ORDER BY name').map(x => [x.name, x.seq])) : {};
/* every table with its number of rows and one fingerprint of all of them. Columns the database computes by itself are left out */
export const tables = db => all(db, "SELECT name FROM sqlite_schema WHERE type = 'table' AND name NOT LIKE 'sqlite\\_%' ESCAPE '\\' AND name NOT LIKE '\\_cf\\_%' ESCAPE '\\' AND name <> 'd1_migrations' ORDER BY name").map(x => x.name);
const columns = (db, t) => all(db, 'SELECT name FROM pragma_table_xinfo(?) WHERE hidden = 0 ORDER BY cid', t).map(x => x.name);
export function prints(db, only = () => true) {
  const o = {}; for (const t of tables(db).filter(only)) { const c = columns(db, t), h = createHash('sha256'); let n = 0; for (const r of db.prepare(`SELECT ${c.map(x => `quote(${q(x)})`).join(` || ',' || `)} AS v FROM ${q(t)} ORDER BY 1`).iterate()) { n++; h.update(r.v + '\n'); } o[t] = { n, hash: h.digest('hex').slice(0, 16) }; } return o;
}
export const differ = (a, b) => [...new Set([...Object.keys(a), ...Object.keys(b)])].sort().filter(t => !a[t] || !b[t] || a[t].n !== b[t].n || a[t].hash !== b[t].hash).map(t => `${t}: ${a[t] ? a[t].n : 'no table'} → ${b[t] ? b[t].n : 'no table'}${a[t] && b[t] && a[t].n === b[t].n ? ' rows, different content' : ' rows'}`);

/* is every record connected to the ones it needs? each rule: a query that must return nothing */
const RULES = [
  ['a task without its project', "SELECT t.id FROM ops_tasks t LEFT JOIN ops_projects p ON p.id = t.pid WHERE p.id IS NULL"],
  ['a submission without its task', 'SELECT s.id FROM ops_subs s LEFT JOIN ops_tasks t ON t.id = s.t WHERE t.id IS NULL'],
  ['a decision without its submission', 'SELECT d.sub AS id FROM ops_decisions d LEFT JOIN ops_subs s ON s.id = d.sub WHERE s.id IS NULL'],
  ['a comment without its task', 'SELECT c.id FROM ops_comments c LEFT JOIN ops_tasks t ON t.id = c.t WHERE t.id IS NULL'],
  ['a person of a task who is not in the staff list', 'SELECT t.id FROM ops_tasks t WHERE NOT EXISTS (SELECT 1 FROM ops_people p WHERE p.id = t.assignee) OR (t.reviewer IS NOT NULL AND NOT EXISTS (SELECT 1 FROM ops_people p WHERE p.id = t.reviewer))'],
  ['a running project whose current step is missing or finished', "SELECT p.id FROM ops_projects p LEFT JOIN ops_tasks t ON t.id = p.data ->> 'cur' WHERE p.status IN ('plan', 'run', 'accept') AND (t.id IS NULL OR t.status = 'done' OR t.pid <> p.id)"],
  ['a finished project with an open step', "SELECT p.id FROM ops_projects p JOIN ops_tasks t ON t.pid = p.id WHERE p.status = 'done' AND t.status <> 'done'"],
  ['a project with more than one open step', "SELECT pid AS id FROM ops_tasks WHERE status <> 'done' GROUP BY pid HAVING count(*) > 1"],
  ['a step waiting for approval without a version to approve', "SELECT t.id FROM ops_tasks t WHERE t.status = 'review' AND NOT EXISTS (SELECT 1 FROM ops_subs s LEFT JOIN ops_decisions d ON d.sub = s.id WHERE s.t = t.id AND s.v = t.rev + 1 AND d.sub IS NULL)"],
  ['a step sent back without the reason', "SELECT t.id FROM ops_tasks t WHERE t.status = 'rework' AND NOT EXISTS (SELECT 1 FROM ops_decisions d WHERE d.sub = t.id || '.' || t.rev AND d.decision = 'rework')"],
  ['a comment counter that is wrong', 'SELECT t.id FROM ops_tasks t WHERE t.nc <> (SELECT count(*) FROM ops_comments c WHERE c.t = t.id)'],
  ['somebody who does or reviews a step but is not in the project', 'SELECT t.id FROM ops_tasks t WHERE NOT EXISTS (SELECT 1 FROM ops_members m WHERE m.pid = t.pid AND m.person = t.assignee) OR (t.reviewer IS NOT NULL AND NOT EXISTS (SELECT 1 FROM ops_members m WHERE m.pid = t.pid AND m.person = t.reviewer))']
];
export function check(db) {
  const bad = [], has = new Set(tables(db)); if (one(db, 'PRAGMA integrity_check') !== 'ok') bad.push('the file is damaged (integrity_check)');
  if (has.has('work_actions') && has.has('work_state')) { const top = seqOf(db).work_actions || 0, done = one(db, 'SELECT coalesce(max(applied), 0) FROM work_state'); if (done > top) bad.push(`the counter of work_actions stands at ${top} but ${done} were already applied: new actions would be ignored`); }
  for (const x of all(db, 'PRAGMA foreign_key_check').slice(0, 20)) bad.push(`${x.table} points at a missing row in ${x.parent}`);
  if (has.has('ops_projects')) for (const [name, sql] of RULES) { const l = all(db, sql); if (l.length) bad.push(`${name}: ${l.length} (${l.slice(0, 5).map(x => x.id).join(', ')})`); }
  let v1 = null; if (has.has('work_state')) { const r = db.prepare('SELECT rev, applied, body FROM work_state WHERE id = 1').get(); if (r && r.body) { try { const s = JSON.parse(r.body), ids = new Set(s.projects.map(p => p.id)), lost = s.tasks.filter(t => !ids.has(t.pid)).length; v1 = { rev: r.rev, projects: s.projects.length, tasks: s.tasks.length, comments: s.tasks.reduce((a, t) => a + t.comments.length, 0), names: Object.keys(s.names || {}).length }; if (s.v !== 1) bad.push('work_state holds an unknown version: ' + s.v); if (lost) bad.push(`work_state: ${lost} tasks without a project`); } catch { bad.push('work_state holds text that cannot be read'); } } }
  return { bad, v1, ops: has.has('ops_projects') };
}
/* the whole journey on a copy: install, compare, remove, compare */
export function rehearse(sql) {
  const db = open(sql), before = prints(db), already = tables(db).some(t => t.startsWith('ops_')), steps = []; if (already) return { ok: false, steps: ['The new tables are already in this copy. Use `check` instead.'] };
  const old = t => t in before, same = what => { const d = differ(before, prints(db, old)); steps.push(d.length ? `✘ ${what}: ${d.join('; ')}` : `✔ ${what}: ${Object.keys(before).length} old tables, ${Object.values(before).reduce((a, x) => a + x.n, 0)} rows, unchanged`); return !d.length; };
  db.exec('BEGIN'); db.exec(UP()); db.exec('COMMIT'); let ok = same('after installing'); const n = tables(db).filter(t => t.startsWith('ops_')).length; steps.push(`✔ ${n} new tables`); const c = check(db); if (c.bad.length) { ok = false; steps.push('✘ ' + c.bad.join('; ')); }
  db.exec('BEGIN'); db.exec(DOWN()); db.exec('COMMIT'); const left = all(db, "SELECT name FROM sqlite_schema WHERE name LIKE 'ops\\_%' ESCAPE '\\'"); if (left.length) { ok = false; steps.push('✘ left behind: ' + left.map(x => x.name).join(', ')); } ok = same('after removing them again') && ok;
  return { ok, steps, tables: n };
}
/* parents before the tables that point at them, so every row finds what it belongs to at the moment it is written */
function inOrder(db) { const l = tables(db), out = [], seen = new Set(), go = t => { if (seen.has(t) || !l.includes(t)) return; seen.add(t); all(db, 'SELECT DISTINCT "table" AS t FROM pragma_foreign_key_list(?)', t).forEach(x => go(x.t)); out.push(t); }; l.forEach(go); return out; }
/* the same kind of file as `wrangler d1 export` writes, with no statement longer than `max` bytes. The counters come along too: without them a
   restored copy would hand out numbers a second time and queued actions would be taken for old ones */
export function dump(db, max = 90000) {
  const lit = v => v === null ? 'NULL' : typeof v === 'number' || typeof v === 'bigint' ? String(v) : `'${String(v).replaceAll("'", "''")}'`, o = ['PRAGMA defer_foreign_keys=TRUE;'];
  for (const t of inOrder(db)) { o.push(one(db, "SELECT sql FROM sqlite_schema WHERE type = 'table' AND name = ?", t) + ';'); const c = columns(db, t); const pk = all(db, 'SELECT name FROM pragma_table_xinfo(?) WHERE pk > 0 ORDER BY pk', t).map(x => x.name), computed = one(db, 'SELECT count(*) FROM pragma_table_xinfo(?) WHERE hidden > 1', t) > 0;
    for (const r of db.prepare(`SELECT ${c.map(q).join(', ')} FROM ${q(t)}`).iterate()) {
      const ins = v => `INSERT INTO ${q(t)} (${c.map(q).join(',')}) VALUES(${c.map(k => lit(v[k])).join(',')});`, whole = ins(r); if (Buffer.byteLength(whole) <= max) { o.push(whole); continue; }
      if (computed || !pk.length) throw new Error(`A row of ${t} is ${Buffer.byteLength(whole)} bytes and cannot be sent in pieces.`);
      const cut = { ...r }, rest = []; for (const k of c) if (typeof r[k] === 'string' && r[k].length > 2000 && !pk.includes(k)) { cut[k] = ''; const chars = [...r[k]], n = Math.floor(max / 5); for (let i = 0; i < chars.length; i += n) rest.push(`UPDATE ${q(t)} SET ${q(k)} = ${q(k)} || ${lit(chars.slice(i, i + n).join(''))} WHERE ${pk.map(x => `${q(x)} = ${lit(r[x])}`).join(' AND ')};`); }
      o.push(ins(cut), ...rest);
    } }
  const n = seqOf(db); if (Object.keys(n).length) o.push('DELETE FROM sqlite_sequence;', ...Object.entries(n).map(([k, v]) => `INSERT INTO sqlite_sequence (name, seq) VALUES (${lit(k)}, ${v});`));
  for (const x of all(db, "SELECT sql FROM sqlite_schema WHERE type IN ('index', 'trigger', 'view') AND sql IS NOT NULL AND tbl_name NOT LIKE '\\_cf\\_%' ESCAPE '\\' ORDER BY type = 'view'")) o.push(x.sql + ';');
  return o.join('\n') + '\n';
}

async function main([cmd, ...a]) {
  const file = f => { if (!f || !fs.existsSync(f)) throw new Error('File not found: ' + (f || '(missing)')); return fs.readFileSync(f, 'utf8'); }, opt = k => { const i = a.indexOf('--' + k); return i < 0 ? '' : a[i + 1] || ''; }, show = db => console.table(prints(db));
  if (cmd === 'check') { const db = open(file(a[0])), r = check(db); show(db); if (r.v1) console.log('shared simulation:', r.v1); r.bad.forEach(x => console.log('✘ ' + x)); console.log(r.bad.length ? `${r.bad.length} problem(s)` : 'OK: every link is intact'); return !r.bad.length; }
  if (cmd === 'rehearse') { const r = rehearse(file(a[0])); r.steps.forEach(x => console.log(x)); console.log(r.ok ? 'OK: safe to install' : 'STOP: do not install'); return r.ok; }
  if (cmd === 'compare') { const d = differ(prints(open(file(a[0]))), prints(open(file(a[1])))); d.forEach(x => console.log('✘ ' + x)); console.log(d.length ? 'NOT the same' : 'OK: the same rows in both'); return !d.length; }
  if (cmd === 'restore') { if (!opt('out')) throw new Error('--out <file.sql> is missing'); const db = open(file(a[0])), t = dump(db), d = differ(prints(db), prints(open(t))); if (d.length) throw new Error('The new file does not hold the same rows: ' + d.join('; ')); fs.writeFileSync(opt('out'), t, { flag: 'wx', mode: 0o600 }); console.log(`OK: ${opt('out')} holds the same rows, longest statement ${Math.max(...t.split(';\n').map(x => Buffer.byteLength(x)))} bytes`); return true; }
  if (cmd === 'v1') {
    const { convert, list, toSql } = await import('./v1-to-ops.mjs'), t = file(a[0]), s = t.trimStart().startsWith('{') ? JSON.parse(t) : JSON.parse(one(open(t), 'SELECT body FROM work_state WHERE id = 1') || 'null'); if (!s) throw new Error('This copy holds no shared simulation.');
    const ids = opt('projects').split(',').map(x => x.trim()).filter(Boolean); if (!ids.length) { console.table(list(s)); console.log('Nothing converted. "byHand" = given by a person, not made by the simulation. Choose with --projects p1,p2 --out file.sql'); return true; }
    if (!opt('out')) throw new Error('--out <file.sql> is missing'); const r = convert(s, ids, Date.now()); fs.writeFileSync(opt('out'), toSql(r), { flag: 'wx', mode: 0o600 }); console.log(r.count); r.notes.forEach(x => console.log('· ' + x)); console.log('Written to ' + opt('out') + '. Try it on a copy first (docs/co-so-du-lieu.md).'); return true;
  }
  console.log('npm run db -- check <export.sql> | rehearse <export.sql> | compare <a.sql> <b.sql> | restore <export.sql> --out ready.sql | v1 <export.sql> [--projects p1,p2 --out file.sql]'); return false;
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main(process.argv.slice(2)).then(ok => process.exit(ok ? 0 : 1), e => { console.error(e.message); process.exit(1); });
