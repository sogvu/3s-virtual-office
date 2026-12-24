/* Interface tests in real Chrome, on made-up data. Usage: npm run test:ui [-- a1 a2 …]. Suites run at the same time, each with its own storage.
   No request ever leaves this computer except the fonts and the 3D library the pages themselves load. */
import fs from 'node:fs';
import path from 'node:path';
import { chrome, serve, wait } from './browser.mjs';

const dir = import.meta.dirname, want = process.argv.slice(2).filter(a => !a.startsWith('-'));
const all = fs.readdirSync(dir).filter(f => /^[a-z]\d.*\.suite\.mjs$/.test(f)).map(f => f.replace('.suite.mjs', '')).sort();
/* `b2` means b2 only, `b` every suite that starts with b */
const names = all.filter(n => !want.length || want.some(w => all.includes(w) ? n === w : n.startsWith(w)));
export const shots = process.env.SHOTS || path.join(process.env.TMPDIR || '/tmp', '3s-ui-shots');
const browser = await chrome(); let pass = 0, bad = 0; const t0 = Date.now();
const logs = new Map(), guard = setTimeout(() => { logs.forEach((o, n) => console.log(n + '\n' + o.join('\n'))); console.log('TIMEOUT'); setTimeout(() => process.exit(1), 3000); browser.close().finally(() => process.exit(1)); }, +(process.env.LIMIT || 170000));
try {
  /* at most two suites at a time: more than that overloads an 8-core computer and steps time out for no fault of the product */
  const queue = [...names], POOL = +process.env.POOL || 2;
  const one = async name => {
    const out = [], servers = []; logs.set(name, out); const t = {
      browser, wait, shots, serve: async o => { const s = await serve(o); servers.push(s); return s; },
      async step(label, fn, limit = 40000) { const s = Date.now(); try { let k; await Promise.race([fn(), new Promise((_, no) => { k = setTimeout(() => no(new Error(`step took longer than ${limit / 1000} s`)), limit); })]).finally(() => clearTimeout(k)); pass++; out.push(`  ✔ ${label} (${Date.now() - s} ms)`); } catch (e) { bad++; out.push(`  ✘ ${label}\n      ${String(e.message || e).split('\n').slice(0, 6).join('\n      ')}`); } } };
    try { await (await import(`./${name}.suite.mjs`)).default(t); } catch (e) { bad++; out.push('  ✘ suite stopped: ' + (e.stack || e)); } finally { servers.forEach(s => s.close()); }
    logs.delete(name); console.log(name + '\n' + out.join('\n'));
  };
  await Promise.all(Array.from({ length: POOL }, async () => { while (queue.length) await one(queue.shift()); }));
} finally { clearTimeout(guard); await browser.close(); }
console.log(`\nUI: ${pass} pass, ${bad} fail, ${((Date.now() - t0) / 1000).toFixed(1)} s`);
process.exit(bad ? 1 : 0);
