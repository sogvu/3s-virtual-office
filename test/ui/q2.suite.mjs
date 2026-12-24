/* v34: the AI Agent centre thinks a goal through, corrects itself, and hands its plan to 3S Work. */
import assert from 'node:assert/strict';
import path from 'node:path';

export default async function ({ browser, serve, step, wait, shots }) {
  const site = await serve(), p = await browser.page({ ctx: await browser.context(), w: 1366, h: 860 }); await p.goto(site.url + '/index.html'); await p.until('!!window.__office', 30000); await wait(1200);
  const shot = n => p.shot(path.join(shots, 'q-' + n + '.jpg'));
  const run = async (goal, ms = 60000) => { await p.eval(`(()=>{document.querySelector('#agGoal').value=${JSON.stringify(goal)};document.querySelector('#agRun').click()})()`); await p.until("document.querySelector('#agGoal').disabled", 4000); await p.until("!document.querySelector('#agGoal').disabled", ms); }, txt = s => p.eval(`document.querySelector(${JSON.stringify(s)}).innerText`);
  await step('a goal that cannot be met at once: understood, worked on, checked, redone, and reported as it is', async () => {
    await p.eval("document.querySelector('#agB').click()"); await wait(300); await run('Làm 6 video Gaming về Minecraft trong 5 ngày, ngân sách dưới 30 triệu'); const t = await txt('#agTrace'), r = await txt('#agRep');
    for (const x of [/Hiểu yêu cầu: Lập kế hoạch/, /Đối chiếu lần 1: chưa đạt/, /Đã làm lại/, /Hoàn tất báo cáo/]) assert.match(t, x); assert.match(await txt('#agm'), /Tự sửa \d lần/); assert.match(r, /Đạt một phần/); assert.match(r, /Chưa đạt/); assert.match(r, /Cần bạn quyết/); assert.match(r, /Phân công/); assert.doesNotMatch(t + r, /undefined|NaN|\[object/); await p.eval("document.querySelector('#agRepW').scrollIntoView()"); await wait(250); await shot('agent-report');
  }, 70000);
  let href = '';
  await step('one of the offered choices is a button, and taking it makes the plan fit', async () => {
    const l = await p.eval("[...document.querySelectorAll('[data-agask]')].map(b=>b.textContent)"), i = l.findIndex(x => /^Đổi sang \d video ngắn/.test(x)); assert.ok(i >= 0, l.join(' | ')); await p.eval(`document.querySelectorAll('[data-agask]')[${i}].click()`); await p.until("document.querySelector('#agGoal').disabled", 4000); await p.until("!document.querySelector('#agGoal').disabled", 60000);
    const r = await txt('#agRep'); assert.match(r, /Đạt yêu cầu/); assert.match(r, /video ngắn về Minecraft/); href = await p.eval("document.querySelector('#agRep a[href^=\"du-an.html\"]').getAttribute('href')"); assert.match(href, /giao=1/);
  }, 70000);
  await step('“Đưa vào 3S Work” opens the form filled in, and nothing is created before a person says so', async () => {
    await p.goto(site.url + '/' + href); await p.until("window.W3S&&W3S.S&&document.querySelector('#nTopic')", 20000); const n = await p.eval('W3S.S.projects.length'), v = await p.eval("['#nTeam','#nTopic','#nDays'].map(s=>document.querySelector(s).value)"); assert.equal(v[0], 'gm'); assert.match(v[1], /Minecraft/); assert.ok(+v[2] > 0); await wait(300); await shot('work-form'); assert.equal(await p.eval('W3S.S.projects.length'), n); assert.doesNotMatch(await p.eval('location.hash'), /giao=1/, 'a reload does not open it again'); assert.deepEqual(p.errors, []);
  });
  await p.close();
  await step('with a real AI behind it (a stand-in here) the plan and the report are the AI’s, and losing the permission half way does not break the run', async () => {
    const AI = `window.__asked=[];window.claude={use:async()=>async q=>{const n=window.__asked.push(q);if(/Chỉ trả về JSON/.test(q)){const id=[...q.matchAll(/^(\\S+) \\| /gm)].map(m=>m[1]).filter(x=>x!=='id');return{text:JSON.stringify({summary:'Chiến lược của AI',tasks:[{id:'t1',who:id[1],title:'Xem số liệu',task:'Đọc số liệu',tool:'analytics',after:[]},{id:'t2',who:id[2],title:'Viết nhận xét',task:'Viết',tool:'late',after:['t1']}]})}}if(window.__cut&&n>=window.__cut)throw Object.assign(new Error('x'),{code:'not_granted'});return{text:'- Ý kiến của AI số '+n}}};`;
    const a = await browser.page({ ctx: await browser.context(), init: AI, w: 1366, h: 860 }); await a.goto(site.url + '/index.html'); await a.until('!!window.__office', 30000); await wait(800);
    const go = async g => { await a.eval(`(()=>{document.querySelector('#agm').classList.contains('on')||document.querySelector('#agB').click();document.querySelector('#agGoal').value=${JSON.stringify(g)};document.querySelector('#agRun').click()})()`); await wait(800); await a.until("!document.querySelector('#agGoal').disabled", 40000); return a.eval("document.querySelector('#agTrace').innerText+document.querySelector('#agm').innerText"); };
    let t = await go('Làm gì tuần này?'); assert.match(t, /Chiến lược của AI/); assert.match(t, /Ý kiến của AI số/); assert.equal(await a.eval('window.__asked.length'), 4);
    await a.eval('window.__cut=window.__asked.length+2'); t = await go('Tuần sau thì sao?'); assert.match(t, /Chưa gọi được AI: chỉ có số liệu/); assert.match(t, /Hoàn tất báo cáo/); assert.doesNotMatch(t, /undefined|NaN/); assert.deepEqual(a.errors, []); await a.close();
  }, 90000);
}
