/* Syntax check for every script, including the ones written inside the HTML pages, one version number everywhere, the files the service worker
   promises to cache, and a scan for things that must never be committed.
   Usage: npm run check */
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { spawnSync } from 'node:child_process';
import { shipped, stamp } from './pack.mjs';

const root = path.resolve(import.meta.dirname, '..');
const skip = new Set(['node_modules', '.git', '.wrangler', 'dist']);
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
    let n = 0; const html = fs.readFileSync(f, 'utf8');
    for (const m of html.matchAll(/<script(?![^>]*\bsrc=)(?![^>]*type="(?:application|importmap))[^>]*>([\s\S]*?)<\/script>/g)) {
      n++;
      try { new vm.Script(m[1], { filename: `${rel(f)} script ${n}` }); } catch (e) { fail(f, `script ${n}: ${e.message}`); }
    }
    for (const m of html.matchAll(/<script[^>]*\bsrc="(?!https?:)([^"?]+)(?:\?[^"]*)?"/g)) if (!fs.existsSync(path.join(path.dirname(f), m[1]))) fail(f, 'missing script ' + m[1]);
  }
}

/* the same version number in sw.js, both pages and work-core.js: a browser must never mix files of two versions */
const pub = f => path.join(root, 'public', f), { V, files: list } = shipped(), ver = V.slice(11);
for (const f of list) if (!fs.existsSync(pub(f))) fail(pub('sw.js'), 'SHELL lists a missing file ' + f);
for (const h of ['index.html', 'du-an.html']) for (const m of fs.readFileSync(pub(h), 'utf8').matchAll(/<script src="((?:work|office)-[a-z]+\.js)(?:\?v=(\d+))?"/g)) { if (m[2] !== ver) fail(pub(h), `${m[1]} must be loaded with ?v=${ver}`); if (!list.includes(m[1])) fail(pub('sw.js'), 'SHELL misses ' + m[1]); }
if (!fs.readFileSync(pub('work-core.js'), 'utf8').includes(`BUILD: ${ver},`)) fail(pub('work-core.js'), 'BUILD must be ' + ver);

/* what `npm run pack` switches on must be there to switch on */
for (const f of ['sw.js', 'index.html', 'du-an.html']) try { stamp(f, V, pub(f)); } catch (e) { fail(pub(f), e.message); }

/* secrets: known key formats only, so ordinary text never trips it */
const SECRET = [/\b\d{8,}:[A-Za-z0-9_-]{16,}/, /\bsk-[A-Za-z0-9_-]{20,}/, /\bgh[pousr]_[A-Za-z0-9]{30,}/, /\bgithub_pat_[A-Za-z0-9_]{30,}/, /\bAKIA[A-Z0-9]{16}\b/, /\bAIza[A-Za-z0-9_-]{35}/, /-----BEGIN [A-Z ]*PRIVATE KEY-----/];
for (const f of files) {
  if (/\.(webp|png|jpg|gif|ico)$/.test(f) || path.basename(f) === '.dev.vars') continue;
  const t = fs.readFileSync(f, 'utf8');
  if (SECRET.some(r => r.test(t))) fail(f, 'looks like it contains a secret');
}

console.log(bad ? `${bad} problem(s)` : `OK: ${files.length} files checked`);
process.exit(bad ? 1 : 0);
