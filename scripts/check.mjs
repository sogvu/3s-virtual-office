/* Syntax check for every script, including the ones written inside the HTML pages, and a scan for things that must never be committed.
   Usage: npm run check */
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { spawnSync } from 'node:child_process';

const root = path.resolve(import.meta.dirname, '..');
const skip = new Set(['node_modules', '.git', '.wrangler']);
const walk = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => skip.has(e.name) ? [] : e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]);
const files = walk(root), rel = f => path.relative(root, f);
let bad = 0;
const fail = (f, why) => { bad++; console.error(`FAIL ${rel(f)}: ${why}`); };

for (const f of files) {
  if (f.endsWith('.mjs')) {
    const r = spawnSync(process.execPath, ['--check', f], { encoding: 'utf8' });
    if (r.status) fail(f, r.stderr.split('\n').slice(0, 5).join('\n'));
  } else if (f.endsWith('.js')) {
    try { new vm.Script(fs.readFileSync(f, 'utf8'), { filename: rel(f) }); } catch (e) { fail(f, e.message); }
  } else if (f.endsWith('.html')) {
    let n = 0;
    for (const m of fs.readFileSync(f, 'utf8').matchAll(/<script(?![^>]*\bsrc=)(?![^>]*type="(?:application|importmap))[^>]*>([\s\S]*?)<\/script>/g)) {
      n++;
      try { new vm.Script(m[1], { filename: `${rel(f)} script ${n}` }); } catch (e) { fail(f, `script ${n}: ${e.message}`); }
    }
  }
}

/* secrets: known key formats only, so ordinary text never trips it */
const SECRET = [/\b\d{8,}:[A-Za-z0-9_-]{16,}/, /\bsk-[A-Za-z0-9_-]{20,}/, /\bgh[pousr]_[A-Za-z0-9]{30,}/, /\bgithub_pat_[A-Za-z0-9_]{30,}/, /\bAKIA[A-Z0-9]{16}\b/, /\bAIza[A-Za-z0-9_-]{35}/, /-----BEGIN [A-Z ]*PRIVATE KEY-----/];
for (const f of files) {
  if (/\.(webp|png|jpg|gif|ico)$/.test(f) || path.basename(f) === '.dev.vars') continue;
  const t = fs.readFileSync(f, 'utf8');
  if (SECRET.some(r => r.test(t))) fail(f, 'looks like it contains a secret');
}

console.log(bad ? `${bad} problem(s)` : `OK: ${files.length} files checked`);
process.exit(bad ? 1 : 0);
