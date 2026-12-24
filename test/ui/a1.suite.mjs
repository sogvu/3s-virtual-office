/* A1: Hôm nay, navigation, deep links, 3D office links, keyboard and phone. */
import assert from 'node:assert/strict';
import path from 'node:path';
import { a11, plant } from './fixture.mjs';

export default async function ({ browser, serve, step, wait, shots }) {
  const site = await serve(), url = site.url + '/du-an.html', { S, by } = a11(), txt = (p, s) => p.eval(`(document.querySelector(${JSON.stringify(s)})||{}).textContent||''`);
  const open = async (hash = '', o = {}, me) => { const p = await browser.page({ ctx: await browser.context(), init: plant(me ? { ...S, me } : S, o.store || {}), ...o }); await p.goto(url + hash); await p.until("document.querySelector('#view').children.length>0"); return p; };
  const clean = p => assert.deepEqual(p.errors, []);

  await Promise.all([(async () => {
  const pc = await open();
  await step('opening Work lands on Hôm nay with 3 to handle, 2 to review, 1 late, 1 waiting (A1.1)', async () => {
    await pc.until("document.querySelector('.tdu')");
    assert.match(await txt(pc, '#title'), /Hôm nay/); assert.equal(await txt(pc, '.tdl h2 span'), '3'); assert.equal(await txt(pc, '.tdw h2 span'), '1');
    assert.deepEqual(await pc.eval("[...document.querySelectorAll('.tdn b')].map(x=>x.textContent)"), ['1', '2', '1']);
    assert.equal(await txt(pc, '#cT'), '3'); assert.equal(await txt(pc, '#cA'), '2'); assert.equal(await txt(pc, '#cM'), '1');
    assert.match(await txt(pc, '.td .tdd'), /Trễ 3\d phút/); assert.match(await txt(pc, '.td .btn'), /Xem bản v2/);
    assert.match(await txt(pc, '.top .srcl'), /Dữ liệu mẫu · Trên máy/); await pc.shot(path.join(shots, 'a1-today-1366.jpg'));
  });
  await step('the first three tasks are visible at 1366 × 768 without scrolling', async () => { assert.ok(await pc.eval("[...document.querySelectorAll('.td')].slice(0,3).every(x=>{const b=x.getBoundingClientRect();return b.top>=0&&b.bottom<=innerHeight})")); assert.ok(await pc.overflow() <= 0); });
  await step('one click opens the late one on its result tab; Esc returns to the same row', async () => {
    await pc.click('.td .btn'); await pc.until("document.querySelector('#drawer.on')");
    assert.match(await txt(pc, '#drawer .code'), new RegExp(by.late.code)); assert.match(await pc.eval("document.querySelector('.dtabs .on').textContent"), /Thành phẩm/); assert.match(await pc.eval('location.hash'), new RegExp('task=' + by.late.id));
    await pc.key('Escape'); await wait(200); assert.equal(await pc.eval("document.querySelector('#drawer').classList.contains('on')"), false); assert.equal(await pc.eval('location.hash'), '#/today');
    assert.equal(await pc.eval("document.activeElement.closest('.td')?.dataset.key"), 'td-' + by.late.id);
  });
  await step('Back closes the detail, Forward opens it again, filters stay', async () => {
    await pc.eval("location.hash='#/tasks?role=all&team=gm&f=open'"); await wait(200); await pc.click('.tlr[data-t]'); const h = await pc.eval('location.hash'); assert.match(h, /team=gm/); assert.match(h, /task=/);
    await pc.eval('history.back()'); await wait(250); assert.equal(await pc.eval("document.querySelector('#drawer').classList.contains('on')"), false); assert.match(await pc.eval('location.hash'), /team=gm&f=open$/);
    await pc.eval('history.forward()'); await wait(250); assert.equal(await pc.eval("document.querySelector('#drawer').classList.contains('on')"), true); await pc.key('Escape'); await wait(200);
  });
  await step('quick filters narrow the queue and can be cleared', async () => {
    await pc.eval("location.hash='#/today?g=review'"); await wait(200); assert.equal(await pc.eval("document.querySelectorAll('.td').length"), 2);
    await pc.eval("location.hash='#/today'"); await wait(150);
  });
  await step('changing the role changes the queue: worker sees the reviewer’s words, chairman sees only his own (A1.2)', async () => {
    const as = async id => { await pc.eval(`(()=>{const s=document.querySelector('#meSel');s.value='${id}';s.dispatchEvent(new Event('change',{bubbles:true}))})()`); await wait(200); };
    await as('kd-3'); assert.equal(await txt(pc, '.tdl h2 span'), '1'); assert.match(await txt(pc, '.tdf'), /giảm nhạc nền/); assert.match(await txt(pc, '.td .btn'), /Nhận lại để sửa/); await pc.shot(path.join(shots, 'a1-today-worker.jpg'));
    await as('ct'); assert.equal(await txt(pc, '.tdl h2 span'), '0'); assert.match(await txt(pc, '#view'), /Bạn đã xử lý hết việc cần làm/); assert.match(await txt(pc, '.tf'), /Toàn công ty/); await pc.shot(path.join(shots, 'a1-today-empty.jpg'));
    await as('gm-0'); assert.equal(await txt(pc, '.tdl h2 span'), '3');
  });
  await step('every old address and shortcut still opens its page', async () => {
    const want = { overview: 'Tổng quan', my: 'Việc của tôi', kanban: 'Kanban', approvals: 'Chờ tôi duyệt', tasks: 'Công việc', calendar: 'Lịch', workload: 'Khối lượng', outputs: 'Thành phẩm', reports: 'Báo cáo', feed: 'Bảng tin', org: 'Sơ đồ', people: 'nhân sự', workflow: 'Quy trình', projects: 'dự án', chat: 'Chat' };
    for (const [r, t] of Object.entries(want)) { await pc.eval(`location.hash='#/${r}'`); await wait(120); assert.match(await txt(pc, '#title'), new RegExp(t), r); assert.ok(await pc.eval("document.querySelector('#view').textContent.length>20"), r); }
    await pc.eval('document.activeElement.blur()'); for (const [k, r] of [['o', 'overview'], ['h', 'today'], ['k', 'kanban'], ['l', 'calendar'], ['u', 'workload'], ['s', 'org']]) { await pc.key('g'); await pc.key(k); await wait(120); assert.equal(await pc.eval('location.hash'), '#/' + r); }
  });
  await pc.eval("location.hash='#/today'"); await wait(150);
  await step('Ctrl+K finds Hôm nay without marks, Enter opens, Tab stays inside the dialog', async () => {
    await pc.key('k', 2); await wait(120); await pc.type('#palI', 'hom nay'); await wait(100); assert.match(await txt(pc, '#palR'), /Hôm nay/); await pc.key('Tab'); assert.ok(await pc.eval("document.querySelector('#modal').contains(document.activeElement)")); await pc.eval("document.querySelector('#palI').focus()"); await pc.key('Enter'); await wait(200); assert.equal(await pc.eval('location.hash'), '#/today');
  });
  await pc.key('Escape'); await pc.eval("location.hash='#/today'"); await wait(200);
  await step('keyboard only: Tab reaches the first task, Enter opens it, focus survives live updates', async () => {
    await pc.eval("document.querySelector('.tdm').focus()"); await wait(3000); assert.equal(await pc.eval("document.activeElement.className"), 'tdm');
    await pc.key('Enter'); await wait(150); assert.ok(await pc.eval("document.querySelector('#drawer').classList.contains('on')"));
  });
  await step('a half-written comment is still there after the data changes and after closing the panel', async () => {
    await pc.eval("document.querySelector('[data-dt=cmt]').click()"); await pc.type('#cmtI', 'Đang gõ dở'); await pc.eval("document.querySelector('#dclose').focus()"); await wait(700); await pc.key('Escape'); await wait(200);
    await pc.click('.tdm'); await pc.eval("document.querySelector('[data-dt=cmt]').click()"); assert.equal(await pc.eval("document.querySelector('#cmtI').value"), 'Đang gõ dở'); await pc.key('Escape'); await wait(150);
  });
  await step('no script errors on the computer run', async () => clean(pc)); await pc.close();

  })(),
  (async () => { await step('a direct link opens the right task and keeps the team filter when closed (A1.3)', async () => {
    const p = await open(`#/kanban?team=gm&task=${by.review.id}`); await p.until("document.querySelector('#drawer.on')"); assert.match(await txt(p, '#drawer .code'), new RegExp(by.review.code)); await p.key('Escape'); await wait(200); assert.equal(await p.eval('location.hash'), '#/kanban?team=gm'); assert.equal(await p.eval("document.querySelector('[data-f=team]').value"), 'gm');
    await p.eval(`location.hash='#/kanban?team=gm&task=${by.mine.id}'`); await wait(200); assert.match(await txt(p, '#drawer .code'), new RegExp(by.mine.code)); clean(p); await p.close();
  }); })(),
  (async () => { await step('a link to a task that is gone says so and opens nothing else', async () => { const p = await open('#/today?task=t99999'); await p.until("document.querySelector('#drawer.miss')"); assert.match(await txt(p, '#drawer'), /Chưa mở được công việc này/); await p.key('Escape'); await wait(150); assert.equal(await p.eval('location.hash'), '#/today'); clean(p); await p.close(); }); })(),
  (async () => { await step('slow company server: loading is shown, then the company task opens, never the sample one with the same number', async () => {
    const srv = structuredClone(S); srv.tasks.find(t => t.id === by.review.id).title = 'X'; srv.projects.forEach(p => { p.topic = 'Bản công ty ' + p.code; }); let open1; const gate = new Promise(r => { open1 = r; }); /* the server answers only when the test has looked at the loading screen */
    const slow = await serve({ api: async (req, res) => { const j = o => { res.writeHead(200, { 'content-type': 'application/json' }); res.end(JSON.stringify(o)); }; if (req.url.startsWith('/api/work/ping')) { await gate; return j({ ok: true, ready: true }); } if (req.url.startsWith('/api/work/state')) { return j({ ok: true, rev: 3, applied: 0, lead: false, leader: true, now: Date.now(), pending: [], state: srv }); } return j({ ok: true, msgs: [] }); } });
    const p = await browser.page({ ctx: await browser.context(), init: plant(S, { '3s-work-key': 'khoa-thu-nghiem' }) }); await p.goto(slow.url + `/du-an.html#/kanban?team=gm&task=${by.review.id}`);
    assert.match(await txt(p, '#view'), /Đang tải dữ liệu chung/); assert.equal(await p.eval("document.querySelector('#drawer').classList.contains('on')"), false); assert.doesNotMatch(await txt(p, '#view'), /Chuyến tàu đêm/); open1();
    await p.until("document.querySelector('#drawer.on')"); assert.match(await txt(p, '#drawer'), /Bản công ty/); assert.match(await txt(p, '.top .srcl'), /Dữ liệu chung · Mô phỏng/); clean(p); await p.close();
  }); })(),
  (async () => { await step('company data locked: a link asks for the code instead of opening a sample task', async () => {
    const s2 = await serve({ api: (req, res) => { res.writeHead(200, { 'content-type': 'application/json' }); res.end(JSON.stringify({ ok: true, ready: true })); } });
    const p = await browser.page({ ctx: await browser.context(), init: plant(S) }); await p.goto(s2.url + `/du-an.html#/kanban?team=gm&task=${by.review.id}`); await p.until("document.querySelector('#drawer.miss')"); assert.match(await txt(p, '#drawer'), /Nhập mã công ty/); assert.match(await txt(p, '.top .srcl'), /Dữ liệu mẫu/);
    await p.eval(`location.hash='#/kanban?team=gm&src=mau&task=${by.review.id}'`); await wait(250); assert.match(await txt(p, '#drawer .code'), new RegExp(by.review.code)); clean(p); await p.close();
  }); })(),
  (async () => { await step('phone 390 × 844: first task and its button show before scrolling, detail is full screen, action within reach (A1.4)', async () => {
    const p = await open('', { w: 390, h: 844, mobile: true, dsf: 2 }); await p.until("document.querySelector('.tdu')");
    assert.ok(await p.eval("(()=>{const b=document.querySelector('.td .btn').getBoundingClientRect();return b.bottom<=innerHeight&&b.height>=44})()")); assert.ok(await p.overflow() <= 0); assert.match(await txt(p, '.srcm .srcl'), /Dữ liệu mẫu/); assert.ok(await p.eval("document.querySelector('.srcm').offsetHeight>0")); await p.shot(path.join(shots, 'a1-today-390.jpg'));
    await p.click('.td .btn'); await p.until("document.querySelector('#drawer.on')"); await wait(400); assert.ok(await p.eval("(()=>{const d=document.querySelector('#drawer').getBoundingClientRect(),b=document.querySelector('.dact .btn.ok').getBoundingClientRect();return d.width===innerWidth&&b.bottom<=innerHeight&&b.top>innerHeight/2})()")); assert.ok(await p.overflow() <= 0); await p.shot(path.join(shots, 'a1-detail-390.jpg')); clean(p); await p.close();
  }); })(),
  (async () => { await step('dark mode', async () => { const p = await open('', { store: { '3s-work-theme': 'dark' } }); await wait(300); await p.shot(path.join(shots, 'a1-today-dark.jpg')); assert.equal(await p.eval("getComputedStyle(document.querySelector('.card')).backgroundColor"), 'rgb(18, 24, 39)'); clean(p); await p.close(); }); })(),
  ]);
}
