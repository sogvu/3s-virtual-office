/* The picture of a project says what its topic says: every sample topic has its own set, a topic somebody typed is matched by its words, and every photo names who took it. */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import '../public/work-core.js';

globalThis.window ??= globalThis; await import('../public/work-gen.js');
const W = globalThis.W3S, G = globalThis.W3SGen, dir = new URL('../public/', import.meta.url), P = (topic, team = 'th', id = 'p1') => ({ id, team, topic }), three = p => [0, 1, 2].map(k => G.cover(p, k)), set = p => three(p).sort().join(' '), has = u => fs.existsSync(new URL(u, dir));
const topics = Object.entries(W.TOPICS).flatMap(([team, l]) => l.map(t => [team, t]));

test('every sample topic has three pictures of its own subject, whichever team or project shows it', () => {
  assert.ok(topics.length >= 128); for (const [team, t] of topics) {
    const own = G.picSet(P(t, team)); assert.equal(own.by, 'topic', t); assert.equal(new Set(three(P(t, team))).size, 3, t); for (const u of three(P(t, team))) assert.ok(has(u), u);
    for (const id of ['a', 'b7', 'p-2026']) for (const other of ['kid', 'fin']) assert.equal(set(P(t, other, id)), set(P(t, team)), t);
  }
});

test('the pictures of a children\'s topic are not those of an office', () => {
  const bear = three(P('Bé học màu sắc cùng gấu Bông', 'kid')); assert.ok(bear.every(u => /gau-bong-\d\.webp$/.test(u)), bear.join());
  const each = topics.filter(([t]) => ['th', 'gm', 'd2', 'kd', 'nt', 'doc', 'kid', 'sho', 'nws'].includes(t)).map(([team, t]) => G.picSet(P(t, team)).set); assert.equal(new Set(each).size, each.length, 'no two film topics share a set');
});

test('a topic somebody typed is matched by its words: the most exact one, then the first', () => {
  const of = (t, team = 'th') => G.picSet(P(t, team)).set;
  assert.equal(of('Gấu bông đi chơi công viên', 'kid'), 'gau'); assert.equal(of('Chuyện ma có thật ở miền Tây'), 'ghosthouse'); assert.equal(of('BÓNG ĐÁ: trận chung kết!', 'nws'), 'sport'); assert.equal(of('Mèo con lần đầu tắm'), 'cat');
  assert.equal(of('Cách pha cà phê ngon'), 'coffee'); assert.equal(of('Một ngày ở quán cà phê'), 'cafe'); assert.equal(of('Học tiếng Anh qua phim', 'acd'), 'english'); assert.equal(of('cha\u0300o bu\u00f4\u0309i sa\u0301ng'), 'morning', 'letters typed in two parts are the same letters');
  assert.equal(of('Công cụ AI cho người mới', 'kd'), 'robot'); assert.equal(of('Ai là người gõ cửa?', 'kd'), 'door', '"ai" is also the Vietnamese word for who'); assert.equal(of('Lịch sử áo dài'), 'invent'); assert.equal(of('Du lịch bụi miền Trung'), 'travel');
  assert.equal(of('Makeup xyz', 'fin'), G.picSet(P('Zzz', 'fin')).set, 'part of a word is not the word'); assert.equal(G.picSet(P('Zzz', 'fin')).by, 'team'); assert.ok(three(P('', 'khong-co')).every(has)); assert.equal(G.cover(null), '');
});

test('every photo names its photographer, a CC BY one also its licence and page; drawings need none', () => {
  const all = new Set(topics.flatMap(([team, t]) => three(P(t, team)))); for (const id of W.TEAMS.map(t => t.id)) { assert.ok(has(G.teamCover(id)), id); all.add(G.teamCover(id)); }
  for (const u of all) { const id = u.slice(10, -5), c = G.coverCredit(u); if (/^\d+$/.test(id)) assert.match(c, /^Ảnh: .{2,} \/ Unsplash$/, u); else if (id.startsWith('c-')) assert.match(c, /^Ảnh: .{2,} \/ Wikimedia Commons, (CC BY [\d.]+( \w\w)?|CC0|phạm vi công cộng)$/, u); else assert.equal(c, '', u); }
  const p = { ...P('Hẹn em dưới tán phượng', 'nt'), stages: [] }, l = G.picCredits(three(p)); assert.match(l, /commons\.wikimedia\.org\/wiki\/File:/); assert.ok(!/<script|javascript:/i.test(l)); assert.equal(G.picCredits(three(P('Bé học màu sắc cùng gấu Bông'))), '');
});

test('nothing in the picture folder is left over or too heavy', () => {
  const src = fs.readFileSync(new URL('work-gen.js', dir), 'utf8'), l = fs.readdirSync(new URL('img/cover/', dir)).filter(f => f.endsWith('.webp')); for (const f of l) { assert.match(src, new RegExp(`['\\s]${f.slice(0, -5)}['\\s]`), f + ' is used'); assert.ok(fs.statSync(new URL('img/cover/' + f, dir)).size < 120e3, f); }
});
