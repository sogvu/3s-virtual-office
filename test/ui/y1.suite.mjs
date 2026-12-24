/* The company's YouTube channels: every one of the list is on both pages, opens outside the page, and fits a small laptop and a phone. No request goes to YouTube. */
import assert from 'node:assert/strict';
import path from 'node:path';

const LINKS = sel => `[...document.querySelectorAll('${sel}')].map(a=>[a.href,a.target,a.rel,a.innerText.trim()])`, fits = sel => `(r=>r.width>0&&r.left>=0&&r.right<=innerWidth+1)(document.querySelector('${sel}').getBoundingClientRect())`;
export default async function ({ browser, serve, step, wait, shots }) {
  const s = await serve({ api: (q, r) => { r.writeHead(404); r.end(); } }); let list;
  const right = l => { assert.deepEqual(l.map(x => x[0]), list.map(c => new URL(c.url).href)); assert.ok(l.every((x, i) => x[1] === '_blank' && /noopener/.test(x[2]) && x[3].startsWith(list[i].name)), JSON.stringify(l)); };
  await step('3S Work: the strip on the overview and the row in the side bar hold the whole list', async () => {
    const p = await browser.page({ ctx: await browser.context(), w: 1366, h: 768 }); await p.goto(s.url + '/du-an.html#/overview'); await p.until("!!document.querySelector('.yts a')"); list = await p.eval('W3S.CHANNELS'); assert.ok(list.length >= 8); assert.ok(list.every(c => /^https:\/\/www\.youtube\.com\/@[\w.]+(\/videos)?$/.test(c.url))); assert.equal(new Set(list.map(c => c.url)).size, list.length);
    right(await p.eval(LINKS('.yts a[target]'))); assert.equal(await p.eval("document.querySelector('.yts a:not([target])').getAttribute('href')"), '#/posts', 'and one link to the calendar'); assert.equal(await p.eval("document.querySelector('#chanS').open"), false); await p.eval("document.querySelector('.yts').scrollIntoView({block:'center'})"); await p.shot(path.join(shots, 'y1-tong-quan.jpg'));
    await p.eval("document.querySelector('#chanS summary').click()"); right(await p.eval(LINKS('#chanS a'))); await p.eval("document.querySelector('#chanS').scrollIntoView({block:'start'})"); await wait(200); await p.shot(path.join(shots, 'y1-thanh-ben.jpg')); assert.deepEqual(p.errors.filter(e => !/404/.test(e)), []); await p.close();
    const m = await browser.page({ ctx: await browser.context(), w: 390, h: 844 }); await m.goto(s.url + '/du-an.html#/overview'); await m.until("!!document.querySelector('.yts a')"); assert.ok(await m.eval(fits('.yts'))); assert.ok(await m.eval('document.documentElement.scrollWidth<=innerWidth+1')); await m.eval("document.querySelector('.yts').scrollIntoView({block:'center'})"); await m.shot(path.join(shots, 'y1-dien-thoai.jpg')); await m.close();
  });
  await step('3D office: one button opens the list, Esc closes it and gives the keyboard back', async () => {
    const p = await browser.page({ ctx: await browser.context(), w: 1366, h: 768 }); await p.goto(s.url + '/index.html'); await p.until('window.__office&&window.workCard', 60000); await wait(1200); assert.ok(await p.eval(fits('#ytB'))); assert.ok(await p.eval("(r=>r.bottom<=innerHeight)(document.querySelector('#dock').getBoundingClientRect())"));
    await p.eval("document.querySelector('#ytB').click()"); right(await p.eval(LINKS('#ytL a'))); assert.equal(await p.eval("document.activeElement.closest('#ytL')?1:0"), 1); await wait(300); await p.shot(path.join(shots, 'y1-3d.jpg'));
    await p.eval("document.activeElement.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}))"); assert.equal(await p.eval("document.querySelector('#ytM').classList.contains('on')"), false); assert.equal(await p.eval('document.activeElement.id'), 'ytB');
    await p.eval("document.querySelector('#bizB').click()"); await p.until("!!document.querySelector('[data-yt]')"); await p.eval("document.querySelector('[data-yt]').click()"); assert.equal(await p.eval("(r=>document.elementFromPoint(r.left+5,r.top+5).closest('#ytM')?1:0)(document.querySelector('#ytL a').getBoundingClientRect())"), 1, 'on top of the group panel'); assert.deepEqual(p.errors.filter(e => !/404/.test(e)), []); await p.close();
  }, 100000);
  await step('3D office on a phone', async () => {
    const p = await browser.page({ ctx: await browser.context(), w: 390, h: 844 }); await p.goto(s.url + '/index.html'); await p.until('window.__office&&window.workCard', 60000); await wait(800); await p.eval("document.querySelector('#ytB').scrollIntoView({block:'center'})"); assert.ok(await p.eval(fits('#ytB'))); await p.eval("document.querySelector('#ytB').click()"); assert.ok(await p.eval(fits('#ytM .mb'))); await wait(300); await p.shot(path.join(shots, 'y1-3d-dien-thoai.jpg')); await p.close();
  }, 100000);
}
