/* v35: 3S Work decides who sits and who may walk about in the 3D office. Whoever has a task does it at the desk, only the others move freely. */
import assert from 'node:assert/strict';
import path from 'node:path';
import { a11, plant } from './fixture.mjs';
import { video, W } from '../office.mjs';
import { opsSite, signedIn } from './ops-site.mjs';

/* small helpers inside the page. The heartbeat is planted far ahead, so the office reads the records and never moves them on: every change below is ours */
const TOOLS = `(()=>{const O=window.__office,by=Object.fromEntries(O.P.map(p=>[p.wid,p]));window.__t={by,p:id=>by[id],
  at:id=>{const p=by[id];return{home:p.spot===p.home&&p.mode==='sit',mode:p.mode,k:p.act.k,t:p.act.t,typing:p.typing,on:!!p.wk}},
  work:f=>{const s=W3S.load();f(s,W3S);W3S.save()},
  /* anybody with a task who is anywhere but at the desk or on the way to it, watched on every frame */
  watch(){const L=window.__out=[];const since={};(function f(){const n=performance.now();O.P.forEach(p=>{if(p.wk&&!p.res&&p.spot!==p.home){since[p.id]=since[p.id]||n;if(n-since[p.id]>2500&&!L.includes(p.name))L.push(p.name)}else since[p.id]=0});if(!window.__outStop)requestAnimationFrame(f)})()}}})()`;

export default async function ({ browser, serve, step, wait, shots }) {
  const site = await serve(), { S, by } = a11(), p = await browser.page({ ctx: await browser.context(), w: 1366, h: 860, init: plant(S, { '3s-work-hb': String(Date.now() + 9e6) }) });
  await p.goto(site.url + '/index.html'); await p.until('window.__office&&window.__workDuty', 40000); await p.eval(TOOLS); const at = id => p.eval(`__t.at('${id}')`), work = f => p.eval(`__t.work((S,W)=>{${f}})`);

  await step('who has something to do sits at the desk and does exactly that step; whoever waits for approval is free', async () => {
    await p.until("['gm-0','kd-3','gd'].every(id=>__t.at(id).on&&__t.at(id).home)", 25000); await p.eval('__t.watch()');
    const a = await at('gm-0'); assert.deepEqual([a.home, a.k, a.typing], [true, 'work', true]); assert.equal(a.t, 'Viết kịch bản · Bếp phố cổ', 'one\'s own step comes before what waits for approval');
    assert.match((await at('kd-3')).t, /^Sửa lại “Dựng video” · Căn nhà số 13/); const d = await at('gd'); assert.match(d.t, /^Duyệt “Viết kịch bản” · Lịch sử dòng game đua xe/); assert.equal(d.typing, false, 'reads, does not write');
    assert.equal((await at('gm-3')).on, false); assert.equal((await at('gm-4')).on, false); assert.equal(await p.eval('__office.P.filter(p=>p.wk).length'), 3);
  });
  await step('the same thing is said everywhere: the list of people, the monitor, the room and the plan of the tower', async () => {
    await p.until("/Viết kịch bản · Bếp phố cổ/.test(document.querySelector('#ppl').textContent)"); await p.eval("__office.world.watch(__t.p('gm-0'))"); await p.until("/Viết kịch bản · Bếp phố cổ/.test(document.querySelector('.wbar .wi').textContent)"); await p.eval('__office.world.unwatch()');
    assert.match(await p.eval(`document.querySelector('#zones [data-id="gm"] [data-s]').textContent`), /^1 đang làm$/); assert.equal(await p.eval("__office.P.filter(p=>p.act.k==='work'&&!p.wk&&!p.res).length"), 0, 'nobody without a task claims to be at work');
  });
  await step('for a while nobody with a task leaves the desk, and people without one do walk about', async () => {
    const seen = new Set(); for (let i = 0; i < 24; i++) { await wait(500); (await p.eval("__office.P.filter(p=>p.spot!==p.home).map(p=>p.wid)")).forEach(x => seen.add(x)); }
    assert.ok(seen.size > 8, 'free people move: ' + seen.size); for (const id of ['gm-0', 'kd-3', 'gd']) assert.ok(!seen.has(id), id); assert.deepEqual(await p.eval('__out'), []);
  });
  await step('a new task calls its person back from wherever they are, without a jump on the way', async () => {
    await p.until("!!(window.__who=__office.P.find(p=>!p.wk&&!p.res&&p.mode==='walk'&&p.from===p.home&&p.spot!==p.home&&p.wid&&!/^(gm|kd|gd|ct)/.test(p.wid)&&p.path.length>2))", 20000); const id = await p.eval('__who.wid');
    await p.eval(`(()=>{const p=__who;window.__leap=0;let q=null;(function f(){const r=p.r3;if(q&&r&&q.f===r.f&&!r.lift&&!q.lift)__leap=Math.max(__leap,Math.hypot(r.x-q.x,r.z-q.z));q=r&&{...r};if(p.mode!=='sit'||p.spot!==p.home)requestAnimationFrame(f)})()})()`);
    await work(`const t=S.tasks.find(t=>t.id==='${by.late.id}');t.status='doing';t.assignee='${id}'`); await p.until('__who.wk&&__who.spot===__who.home', 5000); assert.match(await p.eval('__who.act.t'), /^(Về bàn: )?Dựng video · Chuyến tàu đêm$/);
    await p.until("__who.mode==='sit'", 30000); const a = await at(id); assert.deepEqual([a.home, a.k, a.t], [true, 'work', 'Dựng video · Chuyến tàu đêm']); const leap = await p.eval('__leap'); assert.ok(leap < 1.5, 'moved ' + leap + ' in one frame'); assert.deepEqual(await p.eval('__out'), []);
  }, 60000);
  await step('a finished step is handed to the approver of the same room in person, who then has it on the desk; afterwards its maker is free', async () => {
    const id = by.mine.id; await work(`const t=S.tasks.find(t=>t.id==='${id}');t.assignee='gm-2';t.reviewer='gm-0';t.status='doing'`); await p.until("__t.p('gm-2').wk&&__t.p('gm-2').mode==='sit'&&__t.p('gm-2').act.k==='work'", 30000);
    await work(`const t=S.tasks.find(t=>t.id==='${id}');t.status='review';t.submitted=S.clock`); await p.until("/^Nộp “Viết kịch bản” cho/.test(__t.p('gm-2').act.t)", 22000); await p.until("__t.p('gm-0').act.t.startsWith('Duyệt “')", 6000); assert.equal((await at('gm-0')).home, true);
    await p.until("__t.p('gm-2').spot===__t.p('gm-2').home&&__t.p('gm-2').mode==='sit'&&!__t.p('gm-2').busy", 40000); const a = await at('gm-2'); assert.deepEqual([a.on, a.k], [false, 'idle']);
  }, 90000);
  await step('a task that is closed frees its person after a moment, a paused project too', async () => {
    await work("S.tasks.forEach(t=>{if(t.assignee==='kd-3'){t.status='done';t.done=S.clock}})"); await p.until("/^Vừa xong: Sửa lại/.test(__t.p('kd-3').act.t)", 6000); await p.until("!__t.p('kd-3').wk&&__t.p('kd-3').act.k!=='work'", 9000);
    await work(`S.projects.find(p=>p.id===S.tasks.find(t=>t.id==='${by.sent.id}').pid).status='pause'`); await p.until("!__t.p('gd').wk", 12000);
  });
  await step('the AI Agent may still ask somebody who has a task; afterwards they are back at it', async () => {
    const id = by.mine.id; await work(`const t=S.tasks.find(t=>t.id==='${id}');t.status='doing';t.assignee='gm-0'`); await p.until("__t.p('gm-0').wk&&__t.p('gm-0').act.t==='Viết kịch bản · Bếp phố cổ'", 8000);
    await p.eval("document.querySelector('#agB').click();document.querySelector('#agGoal').value='Tình hình nhóm Gaming thế nào?';document.querySelector('#agRun').click()"); await p.until("document.querySelector('#agGoal').disabled", 4000); await p.until("!document.querySelector('#agGoal').disabled", 45000); await p.until("!__t.p('gm-0').res&&__t.p('gm-0').act.t==='Viết kịch bản · Bếp phố cổ'&&__t.p('gm-0').spot===__t.p('gm-0').home", 15000);
    assert.deepEqual(await p.eval('__out'), []); assert.deepEqual(p.errors, []); await p.eval("(document.querySelector('#agX')||{click(){}}).click()");
  }, 80000);
  await p.close();

  await step('real operation: a real step keeps its person at the desk, and nothing of it is shown to somebody who may not see it', async () => {
    const live = await opsSite(serve, ['hc-0', 'gd', 'gm-0', 'gm-1', 'kd-1']), O = live.O; await video(O, 'Dự án thật cho người ngồi làm'); const g = await signedIn(browser, live, 'gd'); await g.goto(live.url + '/index.html'); await g.until('window.__office&&window.W3S&&W3S.S.real&&W3S.S.projects.length===1', 25000); await g.eval(TOOLS);
    await g.until("__t.p('gm-0').wk", 9000); assert.match(await g.eval("__t.p('gm-0').act.t"), /^(Về bàn: )?Xem việc mới “Lập kế hoạch.*” · Dự án thật cho người ngồi làm$/); assert.equal(await g.eval('__office.P.filter(p=>p.wk).length'), 1); assert.deepEqual(g.errors, []); await g.shot(path.join(shots, 'w1-that.jpg')); await g.close();
    const k = await signedIn(browser, live, 'kd-1'); await k.goto(live.url + '/index.html'); await k.until('window.__office&&window.__workDuty&&W3S.S.real', 25000); await wait(2500); assert.equal(await k.eval('__office.P.filter(p=>p.wk).length'), 0); assert.doesNotMatch(await k.eval('document.body.innerText'), /Dự án thật cho người/); assert.deepEqual(k.errors, []); await k.close();
  }, 90000);
}
