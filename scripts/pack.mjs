/* Lists exactly the files a visitor may load and copies them into one folder. The tests use it to try a finished release:
   pack(to) is this version, older(to) the same files under the number before, standing in for what a returning visitor already has. */
import fs from 'node:fs';
import path from 'node:path';

const site = path.resolve(import.meta.dirname, '../public');
export const shipped = () => { const s = fs.readFileSync(path.join(site, 'sw.js'), 'utf8'), { V, SHELL } = new Function('self', 'location', 'caches', s + ';return { V, SHELL };')({ addEventListener() {} }, { hostname: 'x' }); return { V, files: ['sw.js', 'icon-180.png', ...SHELL.map(f => f.split('?')[0]).filter(f => f !== './'), ...fs.readdirSync(path.join(site, 'img/cover')).filter(f => !f.startsWith('.')).map(f => 'img/cover/' + f)] }; };
export function pack(to) {
  const { V, files } = shipped(), n = { files: 0, bytes: 0, V };
  for (const f of files) { const from = path.join(site, f), t = path.join(to, f); if (!fs.existsSync(from)) throw new Error('Missing file: ' + f); fs.mkdirSync(path.dirname(t), { recursive: true }); fs.copyFileSync(from, t); n.files++; n.bytes += fs.statSync(t).size; }
  return n;
}
export function older(to) {
  const n = pack(to), now = n.V.slice(11), was = String(now - 1);
  for (const f of ['sw.js', 'index.html', 'du-an.html', 'work-core.js']) { const p = path.join(to, f), s = fs.readFileSync(p, 'utf8'), t = s.replaceAll('3s-office-v' + now, '3s-office-v' + was).replaceAll('.js?v=' + now, '.js?v=' + was).replace(`BUILD: ${now},`, `BUILD: ${was},`); if (s === t) throw new Error('No version number in ' + f); fs.writeFileSync(p, t); }
  return { ...n, V: '3s-office-v' + was };
}
