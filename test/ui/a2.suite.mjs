/* A2: one filter everywhere, every row reachable, review desk, reports equal to Excel. Uses a made-up company of 41 open tasks in one column, 13 done, 21 waiting for review, 49 outputs. */
import assert from 'node:assert/strict';
import path from 'node:path';
import { company, plant, at } from './fixture.mjs';

function many() {
  const c = company(), { proj, task, S } = c; const p = proj('Chuyến tàu đêm', 'gm'), p2 = proj('Bếp phố cổ', 'th'); let n = 0;
  for (let i = 0; i < 41; i++) task(p, 'd' + i, { k: 'edit', status: 'doing', assignee: 'gm-' + (2 + i % 5), due: at(18, 0, i % 9), created: at(8, i) });
  for (let i = 0; i < 13; i++) task(p, 'f' + i, { k: 'script', status: 'done', assignee: 'gm-2', submitted: at(8, i), done: at(9, i), due: at(i % 4 ? 18 : 8), rev: i % 5 ? 0 : 1 });
  for (let i = 0; i < 21; i++) task(p, 'r' + i, { k: 'thumb', status: 'review', assignee: 'gm-4', submitted: at(7, i), due: at(i === 20 ? 9 : 17) });
  for (let i = 0; i < 15; i++) task(p2, 'x' + i, { k: 'edit', status: 'done', assignee: 'th-2', reviewer: 'th-0', submitted: at(6, i), done: at(7, i) });
  task(p2, 'ld', { k: 'edit', status: 'new', assignee: 'gd', reviewer: 'ct', creator: 'gm-0' }); S.me = 'gm-0'; return c;
}
export default async function ({ browser, serve, step, wait, shots }) {
  const site = await serve(), url = site.url + '/du-an.html', { S, by } = many(), txt = (p, s) => p.eval(`(document.querySelector(${JSON.stringify(s)})||{}).textContent||''`), count = (p, s) => p.eval(`document.querySelectorAll(${JSON.stringify(s)}).length`);
  const open = async (hash = '', o = {}) => { const p = await browser.page({ ctx: await browser.context(), init: plant({ ...S, me: o.me || 'gm-0' }), w: 1440, h: 900, ...o }); await p.goto(url + hash); await p.until("document.querySelector('#view').children.length>0"); return p; };
  const go = async (p, h) => { await p.eval(`location.hash=${JSON.stringify(h)}`); await wait(150); }, pick = (p, f, v) => p.eval(`(()=>{const s=document.querySelector('[data-f=${f}]');s.value=${JSON.stringify(v)};s.dispatchEvent(new Event('change',{bubbles:true}))})()`).then(() => wait(120)), clean = async p => { assert.deepEqual(p.errors, []); await p.close(); };
  const more = async (p, k) => { for (let i = 0; i < 20 && await count(p, `[data-more="${k}"]`); i++) { await p.eval(`document.querySelector('[data-more="${k}"]').click()`); await wait(60); } };
  await Promise.all([
    step('nothing is out of reach: 41 in a column, 13 done, 21 to review, 49 outputs (A2.1)', async () => {
      const p = await open('#/kanban?team=gm'); assert.equal(await count(p, '.col[data-s=doing] .tc'), 40); await more(p, 'kb-doing'); assert.equal(await count(p, '.col[data-s=doing] .tc'), 41); await more(p, 'kb-done'); assert.equal(await count(p, '.col[data-s=done] .tc'), 13);
      await go(p, '#/approvals'); assert.equal(await count(p, '.apr'), 21); await go(p, '#/outputs'); await more(p, 'ot'); assert.equal(await count(p, '.oc'), 49);
      await go(p, '#/tasks?role=all&f=any'); await more(p, 'tl'); assert.equal(await count(p, '.tlr'), S.tasks.length); await clean(p);
    }),
    step('the same filter follows from list to board to calendar to workload and back (A2.1)', async () => {
      const p = await open('#/tasks?role=all&f=open'); await pick(p, 'team', 'gm'); await pick(p, 'who', 'gm-4'); await p.type('#fq', 'chuyen TAU dem'); await wait(350);
      const n = +(await txt(p, '.fst .on em')); assert.ok(n > 21); assert.equal(await count(p, '.tlr'), n); const want = 'role=all&f=open&team=gm&who=gm-4&q=chuyen+TAU+dem';
      for (const [r, get] of [['kanban', () => count(p, '.tc')], ['calendar', async () => +(await txt(p, '.toolbar .calnav + .mut')).match(/\d+/)[0]], ['workload', async () => +(await txt(p, '.ln b'))], ['tasks', () => count(p, '.tlr')]]) { await p.eval(`document.querySelector('[data-go^="#/${r}?"]').click()`); await wait(200); assert.equal(await p.eval('location.hash'), `#/${r}?${want}`); assert.equal(await get(), n, r); }
      await p.eval("document.querySelector('[data-foff=who]').click()"); await wait(120); assert.doesNotMatch(await p.eval('location.hash'), /who=/); assert.match(await p.eval('location.hash'), /q=chuyen/); await p.shot(path.join(shots, 'a2-tasks.jpg'));
      await p.eval("document.querySelector('[data-foff=\"*\"]').click()"); await wait(120); assert.equal(await p.eval('location.hash'), '#/tasks'); await clean(p);
    }),
    step('counters on the bar equal the list they open', async () => {
      const p = await open('#/tasks'); const l = await p.eval("[...document.querySelectorAll('.tbc [data-go]')].map(b=>[b.dataset.go,+b.querySelector('b').textContent])");
      for (const [h, n] of l) { await go(p, h); if (h === '#/approvals') assert.equal(await count(p, '.apr'), n); else { await more(p, 'tl'); assert.equal(await count(p, '.tlr'), n, h); } } await clean(p);
    }),
    step('review desk: oldest late one first, only the chosen one is drawn, a reason is needed to send back, the next one follows (A2.2)', async () => {
      const p = await open('#/approvals'); assert.match(await txt(p, '.apr'), /Trễ/); assert.equal(await p.eval("document.querySelector('.apr.on').dataset.pick"), by.r20.id); assert.equal(await count(p, '.rvp .out'), 1); await p.shot(path.join(shots, 'a2-approvals.jpg'));
      await p.eval(`document.querySelector('[data-pick="${by.r2.id}"]').click()`); await wait(150); assert.equal(await p.eval("document.querySelector('.apr.on').dataset.pick"), by.r2.id);
      await p.eval('document.querySelector("[data-rw]").click()'); await wait(150); assert.equal(await p.eval(`W3S.T('${by.r2.id}').status`), 'review'); assert.equal(await p.eval('document.activeElement.id'), 'rvN');
      await p.type('#rvN', 'Chữ quá nhỏ trên điện thoại'); await wait(1300); assert.equal(await p.eval("document.querySelector('#rvN').value"), 'Chữ quá nhỏ trên điện thoại');
      await p.eval('document.querySelector("[data-rw]").click()'); await wait(200); assert.equal(await p.eval(`W3S.T('${by.r2.id}').status`), 'rework'); assert.equal(await count(p, '.apr'), 20); assert.equal(await p.eval("document.querySelector('#rvN').value"), ''); assert.equal(await txt(p, '#cA'), '20');
      await p.eval('document.querySelector("[data-ap]").click()'); await wait(200); assert.equal(await count(p, '.apr'), 19); await clean(p);
    }),
    step('on a phone the queue opens the full-screen detail instead', async () => { const p = await open('#/approvals', { w: 390, h: 844, mobile: true, dsf: 2 }); assert.equal(await count(p, '.rvp'), 0); await p.click('.apr'); await p.until("document.querySelector('#drawer.on')"); assert.ok(await p.overflow() <= 0); await clean(p); }),
    step('reports: numbers open their own list, Excel holds the same figures, no sample is not 100%', async () => {
      const p = await open('#/reports?per=7', { me: 'ct' }); const row = await p.eval("[...document.querySelectorAll('[data-key=rt-gm]>*')].map(x=>x.textContent.trim())");
      assert.equal(row[2], '13'); assert.match(row[4], /^69% 9\/13$/); assert.match(row[5], /^77% 10\/13$/); assert.equal(await p.eval("document.querySelector('[data-key=rt-hc]').children[4].textContent"), '—'); await p.shot(path.join(shots, 'a2-reports.jpg'));
      const xl = await p.eval("(async()=>{let b;const o=URL.createObjectURL;URL.createObjectURL=x=>{b=x;return o.call(URL,x)};document.querySelector('[data-xls=reports]').click();URL.createObjectURL=o;return await b.text()})()"), cell = xl.match(/<row r="\d+">(?:(?!<\/row>).)*Gaming(?:(?!<\/row>).)*<\/row>/)[0].match(/<v>([^<]*)<\/v>/g).map(x => +x.replace(/<\/?v>/g, ''));
      assert.deepEqual(cell.slice(0, 6), [0, 13, 17, 69, 9, 77]); assert.match(xl, /Chưa có dữ liệu để tính, khác với số 0/); assert.match(xl, /Cách tính/);
      const h = await p.eval("document.querySelector('[data-key=rt-gm] td:nth-of-type(2) a').getAttribute('href')"); await go(p, h); assert.equal(await count(p, '.tlr'), 13); await clean(p);
    }),
    step('dragging a card once performs the step once, even after many refreshes', async () => {
      const p = await open('#/kanban?team=gm&q=dung', { me: 'ct' }); for (let i = 0; i < 6; i++) { await go(p, '#/kanban?team=gm&q=dung&s=code'); await go(p, '#/kanban?team=gm&q=dung'); }
      const id = await p.eval("(()=>{const c=document.querySelector('.col[data-s=review] .tc')||document.querySelector('.col[data-s=doing] .tc');return c.dataset.t})()"); await p.eval(`W3S.T('${id}').checklist.forEach(c=>c.ok=true)`);
      await p.eval(`(()=>{const d=new DataTransfer(),c=document.querySelector('.tc[data-t="${id}"]'),to=document.querySelector('.col[data-s=review]');c.dispatchEvent(new DragEvent('dragstart',{bubbles:true,dataTransfer:d}));to.dispatchEvent(new DragEvent('dragover',{bubbles:true,cancelable:true,dataTransfer:d}));to.dispatchEvent(new DragEvent('drop',{bubbles:true,cancelable:true,dataTransfer:d}));c.dispatchEvent(new DragEvent('dragend',{bubbles:true}))})()`); await wait(150);
      assert.equal(await p.eval(`W3S.T('${id}').status`), 'review'); assert.equal(await p.eval(`W3S.T('${id}').hist.filter(h=>h.s==='review').length`), 1); assert.equal(await count(p, '.toast'), 1); assert.equal(await count(p, `.col[data-s=review] .tc[data-t="${id}"]`), 1); await clean(p);
    }),
    step('chat sends one message per Enter after moving around', async () => { const p = await open('#/chat/all'); for (let i = 0; i < 4; i++) { await go(p, '#/today'); await go(p, '#/chat/all'); } await p.type('#chI', 'Xin chào cả nhóm'); await p.key('Enter'); await wait(200); assert.equal(await p.eval("[...document.querySelectorAll('#msgs *')].filter(x=>!x.children.length&&x.textContent==='Xin chào cả nhóm').length"), 1); await clean(p); })
  ]);
}
