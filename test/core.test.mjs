/* Tests for the work engine (public/work-core.js), the document generator and the API permission checks. No network, no real database. */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
/* the browser files attach themselves to `window`; give each test its own copy */
const loadCore = () => { const w = {}; new Function('window', read('public/work-core.js'))(w); w.W3S.init(); return w; };

test('the company has 300 people with unique ids', () => {
  const { W3S: W } = loadCore();
  assert.equal(W.PEOPLE.length, 300);
  assert.equal(new Set(W.PEOPLE.map(p => p.id)).size, 300);
});

test('only the chairman, the director and the HR lead can rename staff', () => {
  const { W3S: W } = loadCore();
  const list = [['cs-0', 'Tên Mới', 'Chức vụ mới']];
  assert.equal(W.applyAction({ op: 'people', who: 'cs-3', list }), 'forbidden');
  for (const who of ['ct', 'gd', 'hc-0']) assert.equal(W.applyAction({ op: 'people', who, list }), null);
  assert.equal(W.nm('cs-0'), 'Tên Mới');
});

test('names are cleaned of HTML and a blank name restores the original', () => {
  const { W3S: W } = loadCore();
  W.applyAction({ op: 'people', who: 'ct', list: [['cs-0', 'Nguyễn  Thu An<img src=x onerror=1>', "Trưởng 'phòng'"]] });
  assert.doesNotMatch(W.nm('cs-0'), /[<>&"']/);
  W.applyAction({ op: 'people', who: 'ct', list: [['cs-0', '', '']] });
  assert.equal(W.nm('cs-0'), W.BASE['cs-0'][0]);
});

test('names survive saving and loading the state', () => {
  const { W3S: W } = loadCore();
  W.applyAction({ op: 'people', who: 'ct', list: [['cs-0', 'Lê Minh', '']] });
  const saved = JSON.stringify(W.S);
  assert.ok(saved.startsWith('{"v":1,'));
  W.use(JSON.parse(saved));
  assert.equal(W.nm('cs-0'), 'Lê Minh');
});

test('every task produces a complete document and every cover photo exists', () => {
  const w = loadCore(); new Function('window', read('public/work-gen.js'))(w);
  assert.ok(w.W3S.S.tasks.length > 0);
  for (const t of w.W3S.S.tasks) assert.doesNotMatch(w.W3SGen.gen(t), /undefined|NaN/, t.code);
  for (const t of w.W3S.TEAMS) assert.ok(fs.existsSync(path.join(root, 'public', w.W3SGen.teamCover(t.id))), t.id);
});

test('files listed in the service worker exist', () => {
  const list = /const SHELL = \[([\s\S]*?)\]/.exec(read('public/sw.js'))[1].match(/'[^']+'/g).map(s => s.slice(1, -1));
  for (const f of list) if (f !== '/') assert.ok(fs.existsSync(path.join(root, 'public', f)), f);
});

/* ---------- API ---------- */
const KEY = 'test-only-company-code';
const api = async () => {
  const { W3S: W } = loadCore(), saved = [];
  const DB = { prepare: () => ({
    bind: (...a) => ({ run: async () => { saved.push(a); return { meta: { last_row_id: saved.length, changes: 1 } }; }, first: async () => null, all: async () => ({ results: [] }) }),
    first: async () => ({ idx: JSON.stringify(W.index()) }) }) };
  const worker = (await import('../worker/worker.mjs')).default;
  const call = async (body, key = KEY, env = { WORK_KEY: KEY, DB }) =>
    (await worker.fetch(new Request('http://localhost/api/work/act', { method: 'POST', headers: { 'x-work-key': key }, body: JSON.stringify(body) }), env)).json();
  return { call, saved, worker, DB };
};

test('the API refuses a wrong company code and stays closed when none is set', async () => {
  const { call, DB, saved } = await api(), act = { op: 'people', who: 'ct', list: [['cs-1', 'A', 'B']] };
  assert.equal((await call(act, 'wrong')).error, 'bad_key');
  assert.equal((await call(act, KEY, { DB })).error, 'no_work_key');
  assert.equal(saved.length, 0);
});

test('the API cleans what it accepts and refuses staff without permission', async () => {
  const { call, saved } = await api();
  assert.ok((await call({ op: 'people', who: 'ct', list: [['cs-1', 'A<b>', 'T'], ['nobody', 'x', 'y']] })).ok);
  const stored = JSON.parse(saved[0][2]);
  assert.equal(stored.list.length, 1);
  assert.doesNotMatch(saved[0][2], /[<>]/);
  assert.equal((await call({ op: 'people', who: 'cs-3', list: [['cs-1', 'A', 'T']] })).ok, false);
  assert.equal((await call({ op: 'drop_everything', who: 'ct' })).error, 'bad_action');
});

test('the MCP server needs the company code and lists its tools', async () => {
  const { worker, DB } = await api();
  const rpc = key => worker.fetch(new Request('http://localhost/api/mcp', { method: 'POST', headers: { authorization: 'Bearer ' + key }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/list' }) }), { WORK_KEY: KEY, DB });
  assert.equal((await rpc('wrong')).status, 401);
  const names = (await (await rpc(KEY)).json()).result.tools.map(t => t.name);
  assert.ok(names.includes('tong_quan') && names.includes('tim_viec'));
});
