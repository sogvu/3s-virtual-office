/* The match played in the 3D stadium: a pure simulation of 22 players and a referee on a 105 × 68 m pitch. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { load } from './helpers.mjs';

const { Arena3S } = load('office-arena.js');
test('the measures the stadium is built from are those of the real ground', () => { const R = Arena3S.REAL; assert.deepEqual(R.pitch, [105, 68]); assert.deepEqual([R.north.height, R.east.height, R.west.height, R.south.height, R.fins], [42, 37, 37, 18, 52]); assert.deepEqual(R.overall, [250, 198]); });
test('forty matches: everybody stays on the pitch, runs like a human being, and goals are as rare as in real football', () => {
  let seed = 5; const m = Arena3S.match(() => (seed = seed * 16807 % 2147483647) / 2147483647); assert.equal(m.pl.length, 23); let games = 0, goals = 0, fast = 0;
  while (m.G.games < 40) { m.play(.05); for (const p of m.pl) { assert.ok(Math.abs(p.x) <= 52.5 && Math.abs(p.z) <= 34, 'left the pitch'); fast = Math.max(fast, Math.hypot(p.vx, p.vz)); } if (m.G.games > games) { games = m.G.games; const [a, b] = m.G.last.split('-').map(Number); goals += a + b; } }
  assert.ok(fast < 9, 'top speed ' + fast); assert.ok(goals / 40 > 1.2 && goals / 40 < 4.5, goals / 40 + ' goals a match');
});
