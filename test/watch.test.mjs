/* Watching a video inside the page: which links can be played, and what is made of whatever somebody pastes. */
import test from 'node:test';
import assert from 'node:assert/strict';
import '../public/work-core.js';

globalThis.window ??= globalThis; await import('../public/work-gen.js'); /* this file is written for the page */
const W = globalThis.W3S, G = globalThis.W3SGen, src = u => (W.film(u) || {}).src, ID = '3wMNUz_D91M', YT = `https://www.youtube-nocookie.com/embed/${ID}?autoplay=1&playsinline=1&rel=0`;

test('YouTube, Drive, Vimeo, TikTok and video files are played here', () => {
  for (const u of [`https://www.youtube.com/watch?v=${ID}`, `https://m.youtube.com/watch?app=desktop&v=${ID}&list=x`, `https://youtu.be/${ID}?si=abc`, `https://www.youtube.com/live/${ID}`, `https://www.youtube.com/embed/${ID}`]) assert.equal(src(u), YT, u);
  assert.equal(src(`https://youtu.be/${ID}?t=1m5s`), YT + '&start=65'); assert.equal(src(`https://www.youtube.com/watch?v=${ID}&t=90`), YT + '&start=90'); assert.equal(W.film(`https://www.youtube.com/shorts/${ID}`).tall, true);
  assert.equal(src('https://drive.google.com/file/d/1AbCdEfGhIjKl_mn/view?usp=sharing'), 'https://drive.google.com/file/d/1AbCdEfGhIjKl_mn/preview'); assert.equal(src('https://drive.google.com/open?id=1AbCdEfGhIjKl_mn'), 'https://drive.google.com/file/d/1AbCdEfGhIjKl_mn/preview');
  assert.equal(src('https://vimeo.com/123456789/abcdef1234'), 'https://player.vimeo.com/video/123456789?autoplay=1&h=abcdef1234'); assert.equal(src('https://www.tiktok.com/@kenh/video/7300000000000000000?lang=vi'), 'https://www.tiktok.com/player/v1/7300000000000000000?autoplay=1');
  assert.deepEqual(W.film('https://cdn.example.com/a/phim.MP4?x=1'), { on: 'cdn.example.com', file: true, src: 'https://cdn.example.com/a/phim.MP4?x=1' });
});
test('anything else is not played, and nothing typed gets into the address of the player', () => {
  for (const u of ['', null, 'youtube', 'javascript:alert(1)//youtu.be/' + ID, `http://youtu.be/${ID}`, `https://youtu.be.evil.example/${ID}`, `https://evil.example/watch?v=${ID}`, `https://a:b@youtu.be/${ID}`, 'https://www.youtube.com/@ComfortZoneTV3s/videos', 'https://www.youtube.com/playlist?list=PL1', 'https://youtu.be/short', 'https://www.youtube.com/watch?v="><script>', 'https://drive.google.com/drive/folders/1AbCdEfGhIjKl_mn', 'https://drive.google.com/file/d/..%2F..%2Fx/view', 'https://vm.tiktok.com/ZMabc/', 'https://vimeo.com/channels/staff', 'https://docs.google.com/document/d/1AbCdEfGhIjKl_mn/edit']) assert.equal(W.film(u), null, String(u));
  assert.equal(src(`https://youtu.be/${ID}?t=1%22onload=x`), YT);
});
test('the address is found in what a phone pastes, and becomes https', () => {
  assert.equal(W.linkOf(`Xem video này nhé https://youtu.be/${ID}?si=1 hay lắm`), `https://youtu.be/${ID}?si=1`); assert.equal(W.linkOf(`youtu.be/${ID}`), `https://youtu.be/${ID}`); assert.equal(W.linkOf(`http://www.youtube.com/watch?v=${ID}`), `https://www.youtube.com/watch?v=${ID}`);
  assert.equal(W.linkOf('https://ten:matkhau@x.vn/1'), 'https://x.vn/1', 'a password in the address is dropped');
  for (const v of ['', null, 'video cho sếp', 'javascript:alert(1)', 'https://x.vn/' + 'a'.repeat(600)]) assert.equal(W.linkOf(v), '', String(v).slice(0, 40));
});
test('in the simulation: who may put a video in, only where the result is a video, and back to the example', () => {
  W.reset(); const S = W.S, done = S.tasks.filter(t => t.out && t.k === 'edit' && t.status === 'done'), t = done[0], other = W.PEOPLE.find(p => p.role !== 'ct' && p.role !== 'gd' && ![t.assignee, t.reviewer, W.P(t.pid).owner].includes(p.id)).id, act = (who, url, id = t.id) => W.applyAction({ op: 'video', who, t: id, url });
  assert.ok(t, 'the sample company has a finished edit'); const html = () => G.gen(t); assert.match(html(), /Video (mẫu|tham khảo) từ kênh/); assert.match(html(), /data-play="https:\/\/www\.youtube\.com\/watch\?v=/); assert.doesNotMatch(html(), /<iframe|<form/);
  assert.equal(act(other, `https://youtu.be/${ID}`), 'forbidden'); assert.equal(act(t.assignee, 'không có'), 'bad_url'); assert.equal(act('ct', `https://youtu.be/${ID}`, S.tasks.find(x => x.k === 'script' && x.out).id), 'bad_state');
  const n = S.feed.length; assert.equal(act(t.assignee, `https://youtu.be/${ID}`), null); assert.equal(t.video, `https://youtu.be/${ID}`); assert.ok(S.feed.length > n || S.feed[0].kind === 'info'); assert.match(html(), new RegExp(`data-play="https://youtu.be/${ID}"`)); assert.doesNotMatch(html(), /Video mẫu/);
  assert.equal(act('ct', 'https://www.facebook.com/x/videos/123'), null); assert.match(html(), /target="_blank"[\s\S]*facebook\.com/); assert.equal(act('ct', ''), null); assert.equal(t.video, undefined); assert.match(html(), /Video (mẫu|tham khảo) từ kênh/);
});
test('every sample topic of a team that makes videos has a video of its own; a channel that is not the company\'s is named as such', () => {
  W.reset(); const by = new Set(W.CHANNELS.map(c => c.name)), at = (team, topic) => G.gen({ ...W.S.tasks.find(t => t.k === 'edit' && t.out), video: undefined, pid: Object.assign(W.S.projects[0], { team, topic }).id }), ids = new Map(), video = Object.entries(W.TPL).filter(([, t]) => t.stages.some(s => W.FILMED.includes(s.k))).map(x => x[0]);
  const read = h => ({ id: /watch\?v=([\w-]{11})"/.exec(h)[1], own: /Video mẫu từ kênh <b>([^<]+)<\/b> của công ty/.exec(h)?.[1], other: /Video tham khảo từ kênh <b>([^<]+)<\/b> trên YouTube, không phải do công ty làm/.exec(h)?.[1] });
  for (const t of W.TEAMS.filter(t => video.includes(t.tpl))) for (const topic of W.TOPICS[t.id]) { const v = read(at(t.id, topic)), un = s => s && s.replace(/&#39;/g, "'").replace(/&amp;/g, '&'); assert.ok(!ids.has(v.id), topic + ' has its own video'); ids.set(v.id, topic); assert.ok(v.own ? by.has(un(v.own)) : v.other && !by.has(un(v.other)), topic); }
  assert.ok(ids.size > 50); assert.match(at('gm', 'Review game sinh tồn mới ra mắt'), /Sinh tồn mới ra mắt/); assert.ok(read(at('kid', '10 bài hát vui cho bé')).own);
  for (const t of W.TEAMS) { const v = read(at(t.id, 'Một chủ đề tự đặt')); assert.ok(v.own || v.other, t.id); }
});
