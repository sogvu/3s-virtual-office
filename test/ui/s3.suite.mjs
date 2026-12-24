/* Real operation (signed in, data from the server) at the seven sizes, light and dark: every page, the project and task panels, the dialogs, sign-in and the account page. */
import assert from 'node:assert/strict';
import path from 'node:path';
import { video, rid } from '../office.mjs';
import { LOOK, PAGES, SIZES } from './s1.suite.mjs';
import { opsSite, signedIn } from './ops-site.mjs';

export default async function ({ browser, serve, step, wait, shots }) {
  const site = await opsSite(serve, ['hc-0', 'ct', 'gd', 'gm-0', 'gm-1', 'gm-2']), O = site.O, HOUR = 36e5;
  const a = await video(O, 'Dự án đã nghiệm thu với tên khá dài để thử xuống dòng trên màn hình hẹp'); for (let i = 0; i < 12 && O.proj(a).status !== 'done'; i++) { const t = await O.hand(a, O.cur(a).k === 'publish' ? { at: Date.now() - 49 * HOUR } : {}); if (t.k !== 'accept') assert.ok((await O.judge(t.reviewer, t, 'approve')).ok); }
  const b = await video(O, 'Dự án đang làm'); await O.judge('gd', await O.hand(b), 'approve'); await O.judge('gm-0', await O.hand(b), 'rework', 'Mở bài cần nhanh hơn, bỏ đoạn giới thiệu dài'); const t = O.cur(b); await O.do('gm-0', { op: 'comment', t: t.id, text: 'Xem lại giúp mình đoạn 00:12 nhé' }); const c = await video(O, 'Dự án chờ kế hoạch'), pl = O.cur(c); await O.do('gm-0', { op: 'start', t: pl.id, ver: pl.ver }); const d = await video(O, 'Dự án chờ duyệt kế hoạch'); await O.hand(d);
  const old = O.proj(a); O.db.raw.prepare('INSERT INTO ops_projects (id, no, seq, data) VALUES (?, 99, 1, ?)').run('cu1', JSON.stringify({ ...old, id: 'cu1', done: Date.now() - 200 * 864e5 })); await O.call('chat', { cookie: O.as('gm-1'), body: { req: rid(), ch: 'all', text: 'Chào cả nhà' } });
  O.db.raw.prepare("UPDATE ops_people SET cap = 40 WHERE team = 'gm'").run();
  const open = "document.querySelector('#drawer.on .dh')", V = [...PAGES.map(r => ['ct', '#/' + r]), ['ct', '#/reports?per=all'], ['ct', '#/projects?st=all'], ['ct', '#/project/' + a + '?tab=res'], ['ct', '#/project/' + a + '?tab=plan'], ['ct', '#/project/' + b], ['ct', '#/project/' + b + '?tab=act'], ['ct', '#/people?q=gm-1', "document.querySelector('[data-pedit]').click()"], ['ct', '#/today', "document.querySelector('#newB').click()"], ['ct', '#/today', "document.querySelector('#syncS').click()"],
    ['gm-0', '#/today'], ['gm-0', '#/today?task=' + t.id, null, open], ['gm-0', '#/today?task=' + t.id, "document.querySelector('[data-dt=mng]').click()", open], ['gm-0', '#/today?task=' + t.id, "document.querySelector('[data-dt=hist]').click()", open], ['gm-0', '#/today?task=' + t.id, "document.querySelector('[data-dt=cmt]').click()", open], ['gm-0', '#/today?task=' + pl.id, "document.querySelector('.dact [data-a=submit]').click()", open], ['gm-0', '#/approvals'], ['hc-0', '#/accounts', null, "document.querySelector('.adt tbody tr')"]];
  const left = [...SIZES]; await Promise.all([1, 2, 3].map(async () => { while (left.length) { const [w, h] = left.shift(); await step(`${w} × ${h}: ${V.length} real-operation screens, sign-in, light and dark`, async () => {
    const bad = [], o = { fonts: true, w, h, mobile: w < 760 }, pg = {}; let n = 0; for (const who of ['ct', 'gm-0', 'hc-0']) pg[who] = await signedIn(browser, site, who, '', o);
    const look = async (p, name) => { for (const th of ['', 'dark']) { await p.eval(`document.documentElement.dataset.theme='${th}'`); (await p.eval(LOOK)).forEach(x => bad.push(`${name} ${th || 'light'}: ${x}`)); } };
    for (const [who, hash, then, ready] of V) { n++; const p = pg[who]; await p.eval("(document.querySelector('#modal.on [data-close],#drawer.on [data-close]')||{click(){}}).click()"); await p.key('Escape'); await p.key('Escape'); await p.eval(`location.hash=${JSON.stringify(hash)}`); await wait(230); if (ready) await p.until(ready); if (then) { await p.until(then.replace(/\.click\(\)$/, '')); await p.eval(then); } await wait(ready || then ? 330 : 60);
      await look(p, `${n} ${who} ${hash}${then ? ' dialog' : ''}`); if (process.env.SHOTS_ALL && [1366, 768, 390].includes(w)) { await p.eval(`document.documentElement.dataset.theme='${n % 3 ? '' : 'dark'}'`); await wait(200); await p.shot(path.join(shots, `ops-${String(n).padStart(2, '0')}-${w}.jpg`)); } }
    const g = await browser.page({ ctx: await browser.context(), init: "if(location.protocol!=='about:')localStorage.setItem('3s-work-space','ops')", ...o }); await g.goto(site.url + '/du-an.html'); await g.until("document.querySelector('[data-g=code]')"); await look(g, 'sign-in'); await g.click('[data-g=code]'); await g.until("document.querySelector('#gC')"); await look(g, 'code'); await g.close();
    for (const p of Object.values(pg)) { p.errors.forEach(e => bad.push('script: ' + e)); await p.close(); } assert.deepEqual(bad, []);
  }, 90000); } }));
}
