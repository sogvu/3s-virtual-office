/* 3S Work: QR codes for invitation links, drawn on this page. An invitation is a secret, so it is never sent to an outside service to be turned into a picture.
   Bytes, error correction level M (15 % of the code may be damaged), sizes 1 to 10: up to 213 bytes. After ISO/IEC 18004. */
(function (G) {
'use strict';
/* per size: error correction bytes per block, then [blocks, data bytes] groups */
const M = [null, [10, [1, 16]], [16, [1, 28]], [26, [1, 44]], [18, [2, 32]], [24, [2, 43]], [16, [4, 27]], [18, [4, 31]], [22, [2, 38], [2, 39]], [22, [3, 36], [2, 37]], [26, [4, 43], [1, 44]]];
const ALIGN = [null, [], [6, 18], [6, 22], [6, 26], [6, 30], [6, 34], [6, 22, 38], [6, 24, 42], [6, 26, 46], [6, 28, 50]];
const EXP = new Uint8Array(512), LOG = new Uint8Array(256); { let x = 1; for (let i = 0; i < 255; i++) { EXP[i] = x; LOG[x] = i; x <<= 1; if (x & 256) x ^= 285; } for (let i = 255; i < 512; i++) EXP[i] = EXP[i - 255]; }
const mul = (a, b) => a && b ? EXP[LOG[a] + LOG[b]] : 0;
const divisor = n => { let g = [1]; for (let i = 0; i < n; i++) { const r = new Array(g.length + 1).fill(0); g.forEach((c, k) => { r[k] ^= c; r[k + 1] ^= mul(c, EXP[i]); }); g = r; } return g.slice(1); };
const rest = (data, g) => { const r = new Array(g.length).fill(0); for (const b of data) { const f = b ^ r.shift(); r.push(0); g.forEach((c, i) => { r[i] ^= mul(c, f); }); } return r; };
const MASK = [(r, c) => (r + c) % 2, r => r % 2, (r, c) => c % 3, (r, c) => (r + c) % 3, (r, c) => ((r >> 1) + Math.floor(c / 3)) % 2, (r, c) => (r * c) % 2 + (r * c) % 3, (r, c) => ((r * c) % 2 + (r * c) % 3) % 2, (r, c) => ((r + c) % 2 + (r * c) % 3) % 2];
const bch = (v, g, n) => { let x = v << n; const top = 31 - Math.clz32(g); while (x && 31 - Math.clz32(x) >= top) x ^= g << (31 - Math.clz32(x) - top); return (v << n) | x; };

function words(bytes, v) {
  const [ec, ...groups] = M[v], size = groups.reduce((a, [n, k]) => a + n * k, 0), bits = []; const put = (x, n) => { for (let i = n - 1; i >= 0; i--) bits.push((x >> i) & 1); };
  put(4, 4); put(bytes.length, v < 10 ? 8 : 16); bytes.forEach(b => put(b, 8)); put(0, Math.min(4, size * 8 - bits.length)); while (bits.length % 8) bits.push(0);
  const d = []; for (let i = 0; i < bits.length; i += 8) d.push(parseInt(bits.slice(i, i + 8).join(''), 2)); for (let p = 0; d.length < size; p++) d.push(p % 2 ? 17 : 236);
  const g = divisor(ec), blocks = []; let at = 0; for (const [n, k] of groups) for (let i = 0; i < n; i++) { const b = d.slice(at, at += k); blocks.push([b, rest(b, g)]); }
  const out = [], long = Math.max(...blocks.map(b => b[0].length)); for (let i = 0; i < long; i++) for (const b of blocks) if (i < b[0].length) out.push(b[0][i]); for (let i = 0; i < ec; i++) for (const b of blocks) out.push(b[1][i]); return out;
}
function score(m) {
  const n = m.length; let s = 0, dark = 0; const at = (r, c, t) => t ? m[c][r] : m[r][c], EYE = [1, 0, 1, 1, 1, 0, 1];
  for (let t = 0; t < 2; t++) for (let r = 0; r < n; r++) { let run = 1; for (let c = 1; c <= n; c++) { if (c < n && at(r, c, t) === at(r, c - 1, t)) run++; else { if (run > 4) s += run - 2; run = 1; } }
    for (let c = 0; c + 7 <= n; c++) if (EYE.every((x, i) => at(r, c + i, t) === x)) { const quiet = f => [0, 1, 2, 3].every(i => { const k = f(i); return k < 0 || k >= n || !at(r, k, t); }); if (quiet(i => c - 1 - i) || quiet(i => c + 7 + i)) s += 40; } }
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) { dark += m[r][c]; if (r && c && m[r][c] === m[r - 1][c] && m[r][c] === m[r][c - 1] && m[r][c] === m[r - 1][c - 1]) s += 3; }
  return s + Math.floor(Math.abs(dark * 20 - n * n * 10) / (n * n)) * 10;
}
/* text → rows of 0 and 1 */
function matrix(text) {
  const bytes = [...new TextEncoder().encode(text)], v = M.findIndex((x, i) => i && bytes.length + (i < 10 ? 2 : 3) <= x.slice(1).reduce((a, [n, k]) => a + n * k, 0)); if (v < 1) throw new Error('QR: text too long');
  const n = 17 + 4 * v, m = Array.from({ length: n }, () => new Array(n).fill(0)), fixed = Array.from({ length: n }, () => new Array(n).fill(false)), set = (r, c, x) => { if (r >= 0 && c >= 0 && r < n && c < n) { m[r][c] = x ? 1 : 0; fixed[r][c] = true; } };
  for (let i = 0; i < n; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }
  for (const [r, c] of [[3, 3], [3, n - 4], [n - 4, 3]]) for (let y = -4; y <= 4; y++) for (let x = -4; x <= 4; x++) { const d = Math.max(Math.abs(x), Math.abs(y)); set(r + y, c + x, d !== 2 && d !== 4); }
  const A = ALIGN[v], last = A.length - 1; A.forEach((r, i) => A.forEach((c, k) => { if ((i === 0 && k === 0) || (i === 0 && k === last) || (i === last && k === 0)) return; for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) set(r + y, c + x, Math.max(Math.abs(x), Math.abs(y)) !== 1); }));
  const format = k => { const f = bch(k, 0x537, 10) ^ 0x5412, bit = i => (f >> i) & 1; for (let i = 0; i < 6; i++) set(i, 8, bit(i)); set(7, 8, bit(6)); set(8, 8, bit(7)); set(8, 7, bit(8)); for (let i = 9; i < 15; i++) set(8, 14 - i, bit(i)); for (let i = 0; i < 8; i++) set(8, n - 1 - i, bit(i)); for (let i = 8; i < 15; i++) set(n - 15 + i, 8, bit(i)); set(n - 8, 8, 1); };
  format(0); if (v > 6) { const f = bch(v, 0x1f25, 12); for (let i = 0; i < 18; i++) { const x = (f >> i) & 1, a = n - 11 + i % 3, b = Math.floor(i / 3); set(a, b, x); set(b, a, x); } }
  const data = words(bytes, v); let i = 0; for (let right = n - 1; right > 0; right -= 2) { if (right === 6) right = 5; for (let k = 0; k < n; k++) for (let j = 0; j < 2; j++) { const c = right - j, r = ((right + 1) & 2) === 0 ? n - 1 - k : k; if (!fixed[r][c]) { m[r][c] = i < data.length * 8 ? (data[i >> 3] >> (7 - (i & 7))) & 1 : 0; i++; } } }
  let best = null; for (let k = 0; k < 8; k++) { const flip = () => { for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (!fixed[r][c] && MASK[k](r, c) === 0) m[r][c] ^= 1; }; flip(); format(k); const s = score(m); if (!best || s < best.s) best = { s, m: m.map(r => r.slice()) }; flip(); }
  return best.m;
}
/* always dark on white, also in the dark theme: cameras need that. The white edge of four squares belongs to the code */
const svg = (text, label) => { const m = matrix(text), n = m.length + 8; let d = ''; m.forEach((r, y) => { for (let x = 0; x < r.length; x++) if (r[x]) { let w = 1; while (r[x + w]) w++; d += `M${x + 4} ${y + 4}h${w}v1h-${w}z`; x += w; } }); return `<svg class="qr" viewBox="0 0 ${n} ${n}" role="img" aria-label="${label || 'Mã QR'}" shape-rendering="crispEdges"><path fill="#fff" d="M0 0h${n}v${n}H0z"/><path fill="#000" d="${d}"/></svg>`; };
G.W3SQr = { matrix, svg };
})(typeof window === 'undefined' ? globalThis : window);
