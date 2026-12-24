/* QR codes for invitation links. The exact squares below were read back by two independent readers (Chrome's BarcodeDetector and Apple's Vision) when they were written down;
   the browser suite b1 reads the real ones again on every run. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
await import('../public/work-qr.js'); const { matrix, svg } = globalThis.W3SQr;
const SAMPLE = 'https://3s-group.example/du-an.html#/moi/ABCDE-23456-FGHJK-789LM', hash = m => createHash('sha256').update(m.map(r => r.join('')).join('\n')).digest('hex').slice(0, 16);

test('every size from 1 to 10: the three corner eyes, the timing lines, the fixed dark square', () => {
  const eye = ['1111111', '1000001', '1011101', '1011101', '1011101', '1000001', '1111111'];
  for (const [len, v] of [[1, 1], [14, 1], [15, 2], [26, 2], [42, 3], [62, 4], [84, 5], [106, 6], [122, 7], [152, 8], [180, 9], [181, 10], [213, 10]]) {
    const m = matrix('x'.repeat(len)), n = m.length; assert.equal(n, 17 + 4 * v, len + ' bytes'); assert.ok(m.every(r => r.length === n && r.every(c => c === 0 || c === 1)));
    for (const [r, c] of [[0, 0], [0, n - 7], [n - 7, 0]]) assert.deepEqual(m.slice(r, r + 7).map(x => x.slice(c, c + 7).join('')), eye); for (let i = 8; i < n - 8; i++) { assert.equal(m[6][i], (i + 1) % 2); assert.equal(m[i][6], (i + 1) % 2); } assert.equal(m[n - 8][8], 1);
  }
  assert.throws(() => matrix('x'.repeat(214)), /too long/); assert.equal(matrix('Đ').length, 21, 'letters with marks count as bytes');
});
test('the same link always gives the squares that were checked with real readers', () => { const m = matrix(SAMPLE); assert.equal(m.length, 37); assert.equal(hash(m), '83a15f79c6708b3f'); });
test('the picture carries no text of the link and draws dark on white with its own white edge', () => { const s = svg(SAMPLE, 'Mã QR'); assert.ok(!s.includes('ABCDE') && !s.includes('moi/')); assert.match(s, /viewBox="0 0 45 45"/); assert.match(s, /fill="#fff"[^>]*><path fill="#000"|fill="#fff" d="[^"]+"\/><path fill="#000"/); });
