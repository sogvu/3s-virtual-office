/* The trial area at the seven sizes: pages, task panel tabs, and every dialog of the real-work flow. */
import assert from 'node:assert/strict';
import path from 'node:path';
import { LOOK, SIZES } from './s1.suite.mjs';
import { plantTrial, trial } from './trial.mjs';

export default async function ({ browser, serve, step, wait, shots }) {
  const site = await serve(), tr = trial(), T = k => tr.task(tr.ids[k]), P = k => tr.ids[k];
  const VIEWS = [['gm-0', '#/today'], ['gd', '#/posts'], ['gm-0', '#/posts'], ['gm-0', '#/approvals'], ['gm-0', '#/kanban'], ['gm-0', '#/tasks'], ['gd', '#/projects'], ['gd', '#/project/' + P('v2')], ['gd', '#/project/' + P('done') + '?tab=res'], ['gd', '#/project/' + P('done') + '?tab=plan'], ['gd', '#/project/' + P('v2') + '?tab=act'], ['gd', '#/reports?per=all'], ['gd', '#/outputs'], ['gm-0', '#/chat'], ['gd', '#/people'], ['gd', '#/overview'],
    ['gm-0', '#/today?src=thu&task=' + T('v2')], ['gm-0', '#/today?src=thu&task=' + T('v2'), "document.querySelector('[data-dt=mng]').click()"], ['gm-0', '#/today?src=thu&task=' + T('v2'), "document.querySelector('[data-dt=hist]').click()"], ['gm-2', '#/today?src=thu&task=' + T('quick')], ['gm-2', '#/today?src=thu&task=' + T('quick'), "document.querySelector('.dact [data-a=submit]').click()"],
    ['gm-0', '#/today?src=thu&task=' + T('plan'), "document.querySelector('.dact [data-a=submit]').click()"], ['gd', '#/today', "document.querySelector('#newB').click()"], ['gm-0', '#/today', "document.querySelector('#newB').click()"], ['gd', '#/today', "document.querySelector('#syncS').click()"], ['gm-0', '#/today?src=thu&task=' + T('v2'), "document.querySelector('[data-dt=mng]').click();document.querySelector('[data-chg=assign],[data-chg=reviewer]:not(:disabled)').disabled=false;document.querySelector('[data-chg=reviewer]').click()"]];
  /* three sizes at a time: all seven together overload the computer and time out for no fault of the pages */
  const left = [...SIZES]; await Promise.all([1, 2, 3].map(async () => { while (left.length) { const [w, h] = left.shift(); await step(`${w} × ${h}: ${VIEWS.length} trial screens and dialogs, light and dark`, async () => {
    const p = await browser.page({ fonts: true, ctx: await browser.context(), init: plantTrial(tr, 'gd'), w, h, mobile: w < 760 }), bad = []; let n = 0;
    for (const [me, hash, then] of VIEWS) { n++;
      if (n === 1) await p.goto(site.url + '/du-an.html'); await p.eval(`localStorage.setItem('3s-trial-me',${JSON.stringify(me)})`); await p.goto(site.url + '/du-an.html?n=' + n + hash);
      await p.until("document.querySelector('#view').children.length>0"); if (hash.includes('task=')) await p.until("document.querySelector('#drawer.on .dh')"); if (then) { await p.eval(then); } await wait(330);
      for (const th of ['light', 'dark']) { await p.eval(`document.documentElement.dataset.theme='${th === 'dark' ? 'dark' : ''}'`); (await p.eval(LOOK)).forEach(x => bad.push(`${n} ${me} ${hash} ${then ? 'dialog' : ''} ${th}: ${x}`)); }
      if (process.env.SHOTS_ALL && [1366, 768, 390].includes(w)) await p.eval(`document.documentElement.dataset.theme='${n % 3 ? '' : 'dark'}'`), await wait(260), await p.shot(path.join(shots, `trial-${String(n).padStart(2, '0')}-${w}.jpg`)); }
    p.errors.forEach(e => bad.push('script: ' + e)); await p.close(); assert.deepEqual(bad, []);
  }, 90000); } }));
}
