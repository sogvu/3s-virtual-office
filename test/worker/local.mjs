/* Cloudflare's own local server in a temporary folder, shared by test:worker and test:perf:d1.
   HOME points into that folder and every CLOUDFLARE_*, token or key variable is removed, so no login exists for these commands:
   they cannot reach the real account even by mistake. stop() ends only the process started here. */
import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import fs from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { SETUP } from '../office.mjs';
import { wait } from '../ui/browser.mjs';

export const root = path.resolve(import.meta.dirname, '../..'), tmp = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), '3s-worker-'))), bin = path.join(root, 'node_modules/wrangler/bin/wrangler.js'), CODE = randomBytes(9).toString('hex');
export const freePort = () => new Promise(r => { const s = net.createServer().listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => r(p)); }); });
const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^(CLOUDFLARE|CF|WRANGLER|XDG)_|ZALO|TOKEN|SECRET|KEY$/i.test(k))); Object.assign(env, { HOME: tmp, WRANGLER_SEND_METRICS: 'false', WRANGLER_HIDE_BANNER: 'true', CI: '1', NO_COLOR: '1', WRANGLER_LOG_PATH: path.join(tmp, 'logs') });
/* two computers in one: each folder has its own configuration and its own local database (`d1 export` always reads the one next to the configuration) */
export const A = path.join(tmp, 'a'), B = path.join(tmp, 'b'); [A, B].forEach(d => fs.mkdirSync(d));
let dev = null, log = '';
export const cli = (at, ...a) => { const r = spawnSync(process.execPath, [bin, ...a, '-c', path.join(at, 'wrangler.toml')], { cwd: at, env, encoding: 'utf8', timeout: 90000, maxBuffer: 1 << 26 }); if (r.status !== 0) throw new Error(`wrangler ${a.slice(0, 3).join(' ')}: ${(r.stderr + r.stdout || String(r.error)).replace(/\x1b\[[0-9;]*m/g, '').slice(0, 900)}`); return r.stdout; };
export const run = (file, at = A) => cli(at, 'd1', 'execute', '3s-db', '--local', '--file', file, '-y'), save = (file, at = A) => cli(at, 'd1', 'export', '3s-db', '--local', '--output', file, '-y');
export const sqlite = at => { const d = path.join(at, '.wrangler/state/v3/d1/miniflare-D1DatabaseObject'), f = fs.readdirSync(d).filter(x => x.endsWith('.sqlite') && x !== 'metadata.sqlite'); assert.equal(f.length, 1); return path.join(d, f[0]); }, put = (n, t) => { const f = path.join(tmp, n); fs.writeFileSync(f, t); return f; };
export async function start(url, at = A, vars = {}) {
  log = ''; dev = spawn(process.execPath, [bin, 'dev', '-c', path.join(at, 'wrangler.toml'), '--local', '--ip', '127.0.0.1', '--port', new URL(url).port, '--test-scheduled', '--show-interactive-dev-session=false', '--var', `WORK_KEY:${CODE}`, '--var', `OPS_SETUP_KEY:${SETUP}`, ...Object.entries(vars).flatMap(([k, v]) => ['--var', `${k}:${v}`])], { cwd: at, env, detached: true, stdio: ['ignore', 'pipe', 'pipe'] });
  for (const s of [dev.stdout, dev.stderr]) s.on('data', b => { log += b; }); for (let i = 0; i < 300; i++) { if (dev.exitCode != null) break; try { if ((await fetch(url + '/api/work/ping')).ok) return; } catch {} await wait(200); } throw new Error('the local server did not start: ' + log.slice(-900));
}
export const stop = async () => { if (!dev) return; const p = dev; dev = null; try { process.kill(-p.pid, 'SIGTERM'); } catch {} for (let i = 0; i < 50 && p.exitCode == null && p.signalCode == null; i++) await wait(100); if (p.exitCode == null && p.signalCode == null) try { process.kill(-p.pid, 'SIGKILL'); } catch {} };
/* interrupted or timed out: never leave a server running behind */
process.on('exit', () => { if (dev) try { process.kill(-dev.pid, 'SIGKILL'); } catch {} });
for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(s, () => process.exit(1));
export const said = () => log;
export const clean = () => { if (process.env.KEEP) console.log(tmp); else fs.rmSync(tmp, { recursive: true, force: true, maxRetries: 20, retryDelay: 200 }); };
export const config = (main = path.join(root, 'worker/worker.mjs'), site = '../site') => { for (const d of ['a', 'b']) put(d + '/wrangler.toml', `name = "3s-local-test"\nmain = ${JSON.stringify(main)}\ncompatibility_date = "2025-09-01"\ncompatibility_flags = ["nodejs_compat"]\n[assets]\ndirectory = ${JSON.stringify(site)}\nbinding = "ASSETS"\nnot_found_handling = "none"\nhtml_handling = "none"\n[[d1_databases]]\nbinding = "DB"\ndatabase_name = "3s-db"\ndatabase_id = "00000000-0000-4000-8000-000000000000"\n[triggers]\ncrons = ["0 * * * *"]\n`); };
