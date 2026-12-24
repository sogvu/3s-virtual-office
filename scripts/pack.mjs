/* Puts exactly the files a visitor may load into one folder, ready to upload. Usage: npm run pack -- <folder>
   `npm run deploy` and the demo on GitHub Pages upload such a folder, not public/ itself. The tests use it to try a finished release:
   pack(to) is this version, older(to) the same files under the number before, standing in for what a returning visitor already has. */
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const site = path.resolve(import.meta.dirname, '../public');
export const shipped = () => { const s = fs.readFileSync(path.join(site, 'sw.js'), 'utf8'), { V, SHELL } = new Function('self', 'location', 'caches', s + ';return { V, SHELL };')({ addEventListener() {} }, { hostname: 'x' }); return { V, files: ['sw.js', 'icon-180.png', ...SHELL.map(f => f.split('?')[0]).filter(f => f !== './'), ...fs.readdirSync(path.join(site, 'img/cover')).filter(f => !f.startsWith('.')).map(f => 'img/cover/' + f)] }; };
/* the version at the end of every script, and the two places that look for it switched on (sw.js and the last lines of both pages) */
export function stamp(f, V, from) {
  if (/^(work|office)-[a-z]+\.js$/.test(f)) return fs.readFileSync(from, 'utf8').trimEnd() + `\n;(self.W3S_V = self.W3S_V || {})['${f}'] = ${V.slice(11)};\n`;
  if (!['sw.js', 'index.html', 'du-an.html'].includes(f)) return null; const s = fs.readFileSync(from, 'utf8'); if (s.split('const SURE = false').length !== 2) throw new Error(f + ': "const SURE = false" must be there exactly once'); return s.replace('const SURE = false', 'const SURE = true');
}
export function pack(to) {
  const { V, files } = shipped(), n = { files: 0, bytes: 0, V };
  for (const f of files) { const from = path.join(site, f), t = path.join(to, f); if (!fs.existsSync(from)) throw new Error('Missing file: ' + f); fs.mkdirSync(path.dirname(t), { recursive: true }); const w = stamp(f, V, from); w === null ? fs.copyFileSync(from, t) : fs.writeFileSync(t, w); n.files++; n.bytes += fs.statSync(t).size; }
  return n;
}
export function older(to) {
  const n = pack(to), now = n.V.slice(11), was = String(now - 1);
  for (const f of ['sw.js', 'index.html', 'du-an.html', 'work-core.js']) { const p = path.join(to, f), s = fs.readFileSync(p, 'utf8'), t = s.replaceAll('3s-office-v' + now, '3s-office-v' + was).replaceAll('.js?v=' + now, '.js?v=' + was).replace(`BUILD: ${now},`, `BUILD: ${was},`); if (s === t) throw new Error('No version number in ' + f); fs.writeFileSync(p, t); }
  for (const f of fs.readdirSync(to).filter(f => /^(work|office)-[a-z]+\.js$/.test(f))) { const p = path.join(to, f), s = fs.readFileSync(p, 'utf8'); fs.writeFileSync(p, s.replace(`['${f}'] = ${now};\n`, `['${f}'] = ${was};\n`)); }
  return { ...n, V: '3s-office-v' + was };
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const to = process.argv[2]; if (!to) { console.error('Usage: npm run pack -- <folder>'); process.exit(1); }
  const dir = path.resolve(to), has = fs.existsSync(dir) ? fs.readdirSync(dir) : [], sw = path.join(dir, 'sw.js');
  /* only a folder packed before is emptied first */
  if (has.length) { if (dir === site || !fs.existsSync(sw) || !fs.readFileSync(sw, 'utf8').includes('const SURE = true')) { console.error('That folder already holds something else: ' + dir); process.exit(1); } fs.rmSync(dir, { recursive: true }); }
  const n = pack(dir); console.log(`${n.V}: ${n.files} files, ${(n.bytes / 1048576).toFixed(1)} MB in ${dir}`);
}
