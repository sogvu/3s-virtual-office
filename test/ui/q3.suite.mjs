/* v34: the AI Agent centre with hostile text, short questions, the Stop button and its memory. */
import assert from 'node:assert/strict';
import path from 'node:path';
import { video } from '../office.mjs';
import { opsSite, signedIn } from './ops-site.mjs';

export default async function ({ browser, serve, step, wait, shots }) {
  const site = await serve(), p = await browser.page({ ctx: await browser.context(), w: 1366, h: 860 }); await p.goto(site.url + '/index.html'); await p.until('!!window.__office', 30000); await wait(1200);
  const shot = n => p.shot(path.join(shots, 'q-' + n + '.jpg'));
  const run = async (goal, ms = 60000) => { await p.eval(`(()=>{document.querySelector('#agGoal').value=${JSON.stringify(goal)};document.querySelector('#agRun').click()})()`); await p.until("document.querySelector('#agGoal').disabled", 4000); await p.until("!document.querySelector('#agGoal').disabled", ms); }, txt = s => p.eval(`document.querySelector(${JSON.stringify(s)}).innerText`);
  await p.eval("document.querySelector('#agB').click()"); await wait(300);
  await step('a hostile goal stays text, a question gets a short answer, and Stop really stops', async () => {
    await run('Làm 2 video về "<img src=x onerror=window.__bad=1>" cho nhóm 2D trong 1 tháng'); assert.equal(await p.eval("document.querySelectorAll('#agm img[src=x]').length+(window.__bad||0)"), 0); await run('Ai đang bận nhất?'); assert.match(await txt('#agRep'), /Đã trả lời/);
    await p.eval("document.querySelector('#agGoal').value='Làm 4 video thiếu nhi về màu sắc trong 1 tháng';document.querySelector('#agRun').click()"); await wait(2500); await p.eval("document.querySelector('#agStop').click()"); await p.until("!document.querySelector('#agGoal').disabled", 15000); assert.match(await txt('#agTrace'), /Dừng mục tiêu/); assert.deepEqual(p.errors, []);
  }, 90000);
  await step('earlier goals are remembered on this computer and can be forgotten', async () => {
    const n = await p.eval("JSON.parse(localStorage.getItem('3s-ag-mem')||'[]').length"); assert.ok(n >= 2, String(n)); await p.eval("(()=>{const b=[...document.querySelectorAll('#agOld button')].find(b=>/Quên hết/.test(b.textContent));b.click()})()"); await wait(200); assert.equal(await p.eval("JSON.parse(localStorage.getItem('3s-ag-mem')||'[]').length"), 0);
  });
  await p.close();
  await step('real operation: the agent counts only the records this person may see, writes nothing, and the plan opens the real form', async () => {
    const live = await opsSite(serve, ['hc-0', 'gd', 'gm-0', 'gm-1']), O = live.O; await video(O, 'Dự án thật cho Agent đọc'); const g = await signedIn(browser, live, 'gd'); await g.goto(live.url + '/index.html'); await g.until('window.__office&&window.W3S&&W3S.S.real&&W3S.S.projects.length===1', 25000);
    const rows = () => O.db.raw.prepare('SELECT (SELECT COUNT(*) FROM ops_projects) p, (SELECT COUNT(*) FROM ops_tasks) t, (SELECT n FROM ops_meta WHERE k = \'seq\') s').get(), was = JSON.stringify(rows());
    await g.eval("document.querySelector('#agB').click();document.querySelector('#agGoal').value='Tình hình nhóm Gaming thế nào?';document.querySelector('#agRun').click()"); await wait(1000); await g.until("!document.querySelector('#agGoal').disabled", 45000); assert.match(await g.eval("document.querySelector('#agMode').innerText"), /số liệu công việc bạn được xem/);
    const r = await g.eval("document.querySelector('#agRep').innerText"); assert.match(r, /1 (dự án )?đang chạy|1 dự án/); assert.doesNotMatch(r, /undefined|NaN|null/); assert.equal(await g.eval("localStorage.getItem('3s-work-v1')"), null, 'the sample company stays asleep');
    await g.goto(live.url + '/du-an.html#/projects?giao=1&nhom=gm&ten=' + encodeURIComponent('Minecraft: 5 video ngắn') + '&ngay=5&mt=' + encodeURIComponent('Đạt 50.000 lượt xem')); await g.until("document.querySelector('[name=topic]')", 20000); await wait(400); assert.deepEqual(await g.eval("(()=>{const f=document.querySelector('[name=topic]').form.elements;return[f.team.value,f.topic.value,f.goal.value,!!f.due.value]})()"), ['gm', 'Minecraft: 5 video ngắn', 'Đạt 50.000 lượt xem', true]); await g.shot(path.join(shots, 'q-real-form.jpg'));
    assert.equal(JSON.stringify(rows()), was); assert.deepEqual(g.errors, []); await g.close();
  }, 90000);
}
