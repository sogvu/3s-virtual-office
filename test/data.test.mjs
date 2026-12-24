/* B3: backup, installing and removing the new tables, taking over chosen projects of the old copy, restoring, and the figures built on them.
   Everything runs on made-up data in memory. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadCore, load, task, T10, at } from './helpers.mjs';
import { office, video, W, R } from './office.mjs';
import { check, differ, dump, open, prints, rehearse, OLD, UP, DOWN } from '../scripts/ops-db.mjs';
import { convert, list, reconcile, toSql } from '../scripts/v1-to-ops.mjs';

const DAY = 864e5, Q = load('work-selectors.js').W3SSel;
/* the company copy as it lies in the database today: shared simulation, queued actions, chat, the bot's own store */
function oldDb() {
  const { W3S: G } = loadCore(), S = G.S; S.names = { 'gm-1': ['Tên O\'Hara "thử"', 'Chức danh; thử'] }; const db = open(OLD());
  db.prepare('UPDATE work_state SET rev = 41, applied = 7, updated = ?, body = ?, idx = ? WHERE id = 1').run(Date.now(), JSON.stringify(S), JSON.stringify(G.index()));
  for (let i = 0; i < 9; i++) db.prepare('INSERT INTO work_actions (at, who, body) VALUES (?, ?, ?)').run(i, 'gd', JSON.stringify({ op: 'comment', t: 't1', text: "dòng 1\ndòng 2 ' ; --" + i }));
  db.exec('CREATE TABLE IF NOT EXISTS work_chat (id INTEGER PRIMARY KEY AUTOINCREMENT, at INTEGER NOT NULL, ch TEXT NOT NULL, who TEXT NOT NULL, text TEXT NOT NULL)'); db.prepare("INSERT INTO work_chat (at, ch, who, text) VALUES (1, 'all', 'gd', 'Xin chào')").run(); db.prepare('INSERT INTO kv (k, v, at) VALUES (?, ?, ?)').run('sub/1', '{"ok":true}', 1); return { db, S };
}
/* a database that already has the staff list and the first administrator */
async function company(people = ['gd', 'ct', 'gm-0', 'gm-1', 'gm-2']) { const O = office({ max: 60 }); await O.first(); await O.add(...people); return O; }

test('installing on a copy changes no old row, removing leaves nothing behind (B3.1)', () => {
  const { db } = oldDb(), r = rehearse(dump(db)); assert.deepEqual(r.steps.filter(x => x.startsWith('✘')), []); assert.equal(r.ok, true); assert.equal(rehearse(dump(open(OLD(), UP()))).ok, false, 'installed twice is noticed');
  const c = check(db); assert.deepEqual(c.bad, []); assert.equal(c.v1.names, 1);
});

test('a restore file: no statement over the limit of Cloudflare, long texts whole again, counters kept', () => {
  const { db } = oldDb(); db.exec('DELETE FROM work_actions WHERE id > 2'); db.exec('UPDATE work_state SET applied = 9'); const t = dump(db), longest = Math.max(...t.split(';\n').map(x => Buffer.byteLength(x))), back = open(t); assert.ok(longest <= 1e5, longest + ' bytes'); assert.ok(Buffer.byteLength(db.prepare('SELECT body FROM work_state').get().body) > 3e5);
  assert.deepEqual(differ(prints(db), prints(back)), []); assert.deepEqual(check(back).bad, []); back.prepare("INSERT INTO work_actions (at, who, body) VALUES (1, 'gd', '{}')").run(); assert.equal(back.prepare('SELECT max(id) AS n FROM work_actions').get().n, 10, 'numbers go on, they never start again');
  const lost = open(t.split('\n').filter(x => !x.includes('sqlite_sequence')).join('\n')); assert.match(check(lost).bad.join(), /new actions would be ignored/);
});

test('a rehearsal really notices a migration that touches old data', () => {
  const { db } = oldDb(), a = prints(db); db.prepare('UPDATE work_actions SET who = ? WHERE id = 3').run('ct'); assert.match(differ(a, prints(db)).join(), /work_actions: 9 → 9 rows, different content/); db.exec('DELETE FROM kv'); assert.match(differ(a, prints(db)).join(), /kv: 1 → 0/); db.exec('DROP TABLE work_chat'); assert.match(differ(a, prints(db)).join(), /work_chat: 1 → no table/);
});

test('backup, a mistake, restore: the restored copy holds the same rows and work goes on from it', async () => {
  const O = await company(), pid = await video(O); await O.hand(pid); await O.judge('gd', O.cur(pid), 'approve'); await O.do('gm-1', { op: 'comment', t: O.cur(pid).id, text: "Dấu ' và \" và xuống\ndòng" });
  const raw = O.db.raw, before = prints(raw), file = dump(raw); assert.deepEqual(check(raw).bad, []); raw.exec("PRAGMA foreign_keys = OFF; DELETE FROM ops_subs; DELETE FROM ops_projects"); const c = check(raw); assert.ok(c.bad.length >= 3, 'a broken copy is reported: ' + c.bad.join('; '));
  const back = open(file); assert.deepEqual(differ(before, prints(back)), []); assert.deepEqual(check(back).bad, []); assert.equal(back.prepare("SELECT status FROM ops_projects WHERE id = ?").get(pid).status, 'run', 'computed columns work again');
  const strict = open(); strict.exec('PRAGMA foreign_keys = ON'); strict.exec(file.replace(/^PRAGMA defer.*$/m, '')); assert.deepEqual(differ(before, prints(strict)), [], 'also with every link checked at each row');
  assert.throws(() => back.exec(`INSERT INTO ops_tasks (id, no, seq, data) SELECT 'x', 999, 1, data FROM ops_tasks LIMIT 1`), /UNIQUE/, 'unique rules came back too');
});

test('projects of the simulation never become real by themselves; the chosen ones arrive complete and can be finished', async () => {
  const { db, S } = oldDb(), O = await company(), raw = O.db.raw; assert.equal(O.n('ops_projects'), 0); assert.throws(() => convert(S, [], Date.now()), /at least one/); assert.throws(() => convert(S, ['p99999'], Date.now()), /No such project/); assert.equal(list(S).length, S.projects.length);
  const run = S.projects.filter(p => p.status === 'run').slice(0, 3), done = S.projects.filter(p => p.status === 'done').slice(0, 2), ids = [...run, ...done].map(p => p.id), o = convert(S, ids, Date.now()), src = S.tasks.filter(t => ids.includes(t.pid));
  assert.equal(o.count.tasks, src.length); assert.equal(o.count.comments, src.reduce((a, t) => a + t.comments.length, 0)); assert.equal(o.count.versions, src.filter(t => t.out).length, 'one kept version per step, none invented'); raw.exec('BEGIN'); raw.exec(toSql(o)); raw.exec('COMMIT');
  assert.deepEqual(reconcile(raw, o), []); assert.deepEqual(check(raw).bad, []); assert.equal(O.n('ops_projects'), 5); assert.deepEqual(o.projects.flatMap(p => p.kpis), [], 'random KPI figures are left behind'); assert.ok(o.subs.every(s => /Bản mẫu cũ/.test(s.note)));
  assert.throws(() => { raw.exec('BEGIN'); try { raw.exec(toSql(o)); } finally { raw.exec('ROLLBACK'); } }, /UNIQUE|PRIMARY/i); assert.deepEqual(reconcile(raw, o), [], 'a second import changes nothing');
  /* carry one of them to the end through the real rules */
  const pid = o.projects[0].id; for (let i = 0; i < 12 && O.proj(pid).status !== 'done'; i++) { let t = O.cur(pid); await O.add(...[t.assignee, t.reviewer].filter(x => x && !O.users[x])); if (t.status !== 'review') { if (t.status === 'doing') { for (let k = 0; k < t.checklist.length; k++) if (!O.task(t.id).checklist[k].ok) assert.ok((await O.do(t.assignee, { op: 'check', t: t.id, ver: O.task(t.id).ver, i: k, ok: true })).ok); const r = await O.do(t.assignee, { op: 'submit', t: t.id, ver: O.task(t.id).ver, url: 'https://drive.example.com/x', text: 'Nội dung', note: 'Đã sửa', at: Date.now() }); assert.ok(r.ok, t.k + ': ' + r.error); } else await O.hand(pid); } t = O.task(t.id); if (t.k !== 'accept') { const r = await O.judge(t.reviewer, t, 'approve'); assert.ok(r.ok, t.k + ': ' + r.error); } }
  assert.equal(O.proj(pid).status, 'done'); assert.deepEqual(check(raw).bad, []); raw.exec('PRAGMA foreign_keys = OFF'); raw.exec(DOWN()); assert.equal(raw.prepare("SELECT count(*) AS n FROM sqlite_schema WHERE name LIKE 'ops%'").get().n, 0); assert.deepEqual(check(db).bad, []);
});

test('every kind of project of the old copy can be taken over: planning, waiting, sent back, being accepted, finished', () => {
  const { S } = oldDb(), now = Date.now(), ids = S.projects.map(p => p.id), o = convert(S, ids, now), db = open(OLD(), UP()); for (const t of W.TEAMS) db.prepare('INSERT INTO ops_teams (id, name, short, tpl, owner, lead) VALUES (?, ?, ?, ?, ?, ?)').run(t.id, t.name, t.short, t.tpl, t.owner, t.lead); for (const p of W.PEOPLE) db.prepare('INSERT INTO ops_people (id, name, title, role, team) VALUES (?, ?, ?, ?, ?)').run(p.id, p.name, p.title, p.role, p.team);
  db.exec('PRAGMA foreign_keys = ON'); db.exec('BEGIN'); db.exec(toSql(o)); db.exec('COMMIT'); assert.deepEqual(reconcile(db, o), []); assert.deepEqual(check(db).bad, []);
});

test('an old copy whose clock ran ahead: moments move back together, finished steps are kept out of real figures', () => {
  const { S } = oldDb(), now = S.clock - 40 * DAY, p = S.projects.find(x => x.status === 'run' && S.tasks.some(t => t.pid === x.id && t.status === 'done')), o = convert(S, [p.id], now); assert.match(o.notes.join(), /40\.0 days ahead/);
  assert.ok(o.tasks.every(t => t.created <= now && (t.done || 0) <= now)); assert.equal(o.projects[0].due - now, Math.round(p.due - S.clock)); const old = o.tasks.filter(t => t.status === 'done'); assert.ok(old.length && old.every(t => t.old === 1 && t.workMs === 0)); assert.ok(o.tasks.filter(t => t.status !== 'done').every(t => !t.old));
  const st = { projects: o.projects, tasks: [...o.tasks, { ...task({ status: 'done', done: now - 1 }), pid: o.projects[0].id }] }, c = { me: 'gd', now, projOf: id => o.projects.find(x => x.id === id), stageName: t => t.name || '', nm: x => x, teamName: x => x };
  assert.equal(Q.queryTasks(st, Q.readFilter({ f: 'done', per: 'all' }), c).length, 1); assert.equal(Q.queryTasks(st, Q.readFilter({ f: 'done' }), c).length, old.length + 1);
});

test('older finished projects: the server says how many it left out and sends them when asked', async () => {
  const O = await company(), pid = await video(O), base = O.proj(pid), put = O.db.raw.prepare('INSERT INTO ops_projects (id, no, seq, data) VALUES (?, ?, 1, ?)'); for (let i = 0; i < 5; i++) put.run('old' + i, 50 + i, JSON.stringify({ ...base, id: 'old' + i, status: 'done', cur: null, done: Date.now() - (i < 3 ? 200 : 20) * DAY })); put.run('oldkd', 60, JSON.stringify({ ...base, id: 'oldkd', team: 'kd', status: 'done', cur: null, done: Date.now() - 200 * DAY }));
  const a = await O.sync('gm-1'); assert.equal(a.older, 3, 'only those this person may see'); assert.equal(a.p.length, 3); assert.equal((await O.sync('ct')).older, 4); const b = await O.sync('gm-1', { old: '1' }); assert.equal(b.older, 0); assert.equal(b.p.length, 6); assert.equal((await O.sync('gm-1', { g: a.g, ep: a.ep, pc: a.pc, tc: a.tc, lc: a.lc, cc: a.cc })).older, undefined);
});

test('a page of the first load is cut by size as well: many long tasks never make an answer too big, and nothing is lost or sent twice', async () => {
  const O = await company(), pid = await video(O), t0 = O.cur(pid), p0 = O.proj(pid), long = 'Mô tả dài có dấu tiếng Việt. '.repeat(70), put = O.db.raw.prepare('INSERT INTO ops_tasks (id, no, seq, data) VALUES (?, ?, 5, ?)'); O.db.raw.prepare('INSERT INTO ops_projects (id, no, seq, data) VALUES (?, 90, 5, ?)').run('big', JSON.stringify({ ...p0, id: 'big' })); for (let i = 0; i < 1200; i++) put.run('b' + String(i).padStart(5, '0'), 1000 + i, JSON.stringify({ ...t0, id: 'b' + String(i).padStart(5, '0'), pid: 'big', stage: i, desc: long }));
  O.db.raw.prepare('INSERT INTO ops_tasks (id, no, seq, data) VALUES (?, 9000, 6, ?)').run('huge', JSON.stringify({ ...t0, id: 'huge', pid: 'big', stage: 5000, desc: 'x'.repeat(12e5) }));
  const seen = [], sizes = [], count = []; let c = {}, n = 0; do { const j = await O.sync('ct', c); assert.ok(j.ok, j.error); assert.ok(++n < 30); seen.push(...j.t.map(x => x.d.id)); count.push(j.t.length); sizes.push(Buffer.byteLength(JSON.stringify(j.t))); c = { g: j.g, ep: j.ep, pc: j.pc, tc: j.tc, lc: j.lc, cc: j.cc, ...(j.more ? { more: 1 } : {}) }; if (!j.more) break; } while (true);
  assert.equal(seen.length, new Set(seen).size, 'nothing twice'); assert.equal(seen.length, O.n('ops_tasks')); assert.ok(sizes.every(x => x < 1.4e6), 'bytes per answer: ' + sizes.join()); assert.equal(count.at(-1), 1, 'the huge one travels alone: ' + count.join()); assert.ok(n >= 5);
});

test('weekly hours: saved with the old value, checked, and left alone by a change of name only', async () => {
  const O = await company(), save = (p, l) => O.call('people', { cookie: O.as(p), body: { list: l } }), cap = id => O.db.raw.prepare('SELECT cap FROM ops_people WHERE id = ?').get(id).cap, n = W.BASE['gm-1'];
  assert.equal(cap('gm-1'), null); assert.ok((await save('gd', [['gm-1', n[0], n[1], '37.5']])).ok); assert.equal(cap('gm-1'), 37.5); assert.ok((await save('gd', [['gm-1', 'Tên mới', n[1]]])).ok); assert.equal(cap('gm-1'), 37.5); for (const x of ['0', '81', 'nhiều', '-4']) assert.equal((await save('gd', [['gm-1', n[0], n[1], x]])).error, 'bad_hours', x);
  assert.equal((await save('gm-1', [['gm-1', n[0], n[1], '10']])).error, 'forbidden'); assert.ok((await save('gd', [['gm-1', 'Tên mới', n[1], '']])).ok); assert.equal(cap('gm-1'), null); const s = await O.sync('gm-0'); assert.deepEqual(s.people.find(x => x[0] === 'gm-1').slice(1), ['Tên mới', n[1], 1, null]);
  const log = O.db.raw.prepare("SELECT d FROM ops_log WHERE op = 'rename' ORDER BY id").all().map(x => JSON.parse(x.d).n[0]); assert.deepEqual(log[0].slice(5), [null, 37.5]); assert.deepEqual(log.at(-1).slice(5), [37.5, null]);
});

test('load in hours only when the hours are known; otherwise by count, and what is missing is told', () => {
  const t = o => task({ est: 10, status: 'new', due: at(9, 0, 2), ...o }), L = (l, cap, rv = 0) => Q.loadOf(l, cap, rv, T10);
  assert.ok(Math.abs(Q.hoursLeft(t({ progress: 90 })) - 1) < 1e-9); assert.equal(Q.hoursLeft(t({ status: 'review' })), 0); assert.equal(Q.hoursLeft(t({ est: null })), null); assert.equal(Q.hoursLeft(t({ est: 0 })), 0);
  const a = L([t({}), t({ progress: 50, status: 'doing' }), t({ due: at(9, 0, 20) })], 40); assert.deepEqual([a.week, a.left, a.byHours, a.lv], [15, 25, true, 'ok']); assert.equal(L([t({ est: 41 })], 40).lv, 'hi'); assert.equal(L([t({ est: 40 })], 40).lv, 'ok', 'exactly full is not too much');
  const b = L([t({}), t({ est: null })], 40); assert.deepEqual([b.byHours, b.blank, b.lv], [false, 1, 'ok']); assert.equal(L([1, 2, 3, 4, 5].map(() => t({ est: 1 })), null).lv, 'hi'); assert.equal(L([1, 2, 3, 4, 5].map(() => t({ est: 1 })), 40).lv, 'ok'); assert.equal(L([], 40).lv, 'lo'); assert.equal(L([], 40, 2).lv, 'ok');
});
