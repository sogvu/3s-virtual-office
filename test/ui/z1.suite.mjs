/* The switch "Báo video qua Zalo" on the administrator's page, with a stand-in for Zalo on this computer: turn on, approve a video on the reviewer's own screen, turn off. */
import assert from 'node:assert/strict';
import http from 'node:http';
import path from 'node:path';
import { opsSite, signedIn } from './ops-site.mjs';
import { video, worker } from '../office.mjs';

export default async function ({ browser, serve, step, wait, shots }) {
  const got = [], answer = { ok: true }, z = http.createServer(async (q, r) => { const c = []; for await (const x of q) c.push(x); got.push(JSON.parse(Buffer.concat(c).toString())); r.writeHead(200, { 'content-type': 'application/json' }); r.end(JSON.stringify(answer.ok ? { ok: true, result: {} } : { ok: false, error_code: 403, description: 'x' })); });
  await new Promise(r => z.listen(0, '127.0.0.1', r)); const site = await opsSite(serve, ['hc-0', 'gd', 'gm-0', 'gm-1', 'gm-2']), O = site.O, admin = await signedIn(browser, site, 'hc-0', '#/accounts', { w: 1366, h: 900 }), txt = p => p.eval("(document.querySelector('#adZ')||{}).innerText||''");
  const reg = (id, name) => worker.fetch(new Request(site.url + '/api/zalo/webhook', { method: 'POST', headers: { 'x-bot-api-secret-token': O.env.ZALO_WEBHOOK_SECRET }, body: JSON.stringify({ event_name: 'message.text.received', message: { chat: { id }, from: { display_name: name }, text: '/dangky ' + O.env.ZALO_ADMIN_KEY } }) }), O.env);
  try {
    await step('no bot, then nobody registered: the page says what to do', async () => {
      await admin.until("!!document.querySelector('#adZ')"); assert.match(await txt(admin), /chưa nối với bot Zalo/); Object.assign(O.env, { ZALO_BOT_TOKEN: 'test-token-1', ZALO_ADMIN_KEY: 'test-admin-1', ZALO_WEBHOOK_SECRET: 'test-hook-secret', ZALO_API_BASE: `http://127.0.0.1:${z.address().port}` });
      await admin.eval("document.querySelector('[data-ad=now]').click()"); await admin.until("/dangky/.test(document.querySelector('#adZ').innerText)"); assert.equal(await admin.eval("document.querySelectorAll('#adZ button').length"), 0);
    });
    await step('switched on for one person: asked first, the bot writes to that person, the page shows it', async () => {
      await reg('c1', 'Sếp <b>Hiền</b>'); await reg('c2', 'Kế toán'); got.length = 0; await admin.eval("document.querySelector('[data-ad=now]').click()"); await admin.until("document.querySelectorAll('#adZ li').length===2"); assert.match(await txt(admin), /Sếp <b>Hiền<\/b>/, 'a name is text, never markup');
      await admin.eval("window.confirm=m=>{window.asked=m;return false}"); await admin.eval("document.querySelector('#adZ [data-ad=zalo]').click()"); await wait(150); assert.match(await admin.eval('window.asked'), /mọi phòng cho Sếp/); assert.equal(got.length, 0, 'answered no: nothing happens');
      answer.ok = false; await admin.eval("window.confirm=()=>true"); await admin.eval("document.querySelector('#adZ [data-ad=zalo]').click()"); await admin.until("/Zalo chưa nhận tin/.test(document.querySelector('#toasts').innerText)"); assert.equal(await admin.eval("document.querySelectorAll('#adZ [data-ad=unzalo]').length"), 0); answer.ok = true; got.length = 0;
      await admin.eval("const b=document.querySelector('#adZ [data-ad=zalo]');b.click();b.click()"); await admin.until("document.querySelectorAll('#adZ [data-ad=unzalo]').length===1"); assert.deepEqual(got.map(x => x.chat_id), ['c1'], 'a double press writes once'); assert.match(await txt(admin), /Đang nhận video/); await admin.shot(path.join(shots, 'z1-dau-trang.jpg'));
      await admin.eval("document.querySelector('[data-ad=film]').click()"); await admin.until("(r=>r.top>=0&&r.bottom<=innerHeight)(document.querySelector('#adZ').getBoundingClientRect())"); assert.equal(await admin.eval("document.activeElement.closest('#adZ')?1:0"), 1, 'the keyboard goes there too'); await wait(6500); await admin.shot(path.join(shots, 'z1-bat.jpg'));
    });
    await step('the reviewer approves on their own screen: one message with the link; no error on either page', async () => {
      got.length = 0; const pid = await video(O, 'Hậu trường gói bánh chưng Tết'); while (O.cur(pid).k !== 'edit') { const x = await O.hand(pid); assert.ok((await O.judge(x.reviewer, x, 'approve')).ok); } const x = await O.hand(pid); await O.settle(); assert.equal(got.length, 0);
      const p = await signedIn(browser, site, x.reviewer, '#/today?src=that&task=' + encodeURIComponent(x.id), { w: 1366, h: 900 }); await p.until("[...document.querySelectorAll('button')].some(b=>/^Duyệt/.test(b.innerText.trim())&&b.offsetParent)"); await p.eval("[...document.querySelectorAll('button')].find(b=>/^Duyệt/.test(b.innerText.trim())&&b.offsetParent).click()");
      for (let i = 0; i < 40 && O.task(x.id).status !== 'done'; i++) { await wait(150); if (i === 5) await p.eval("(b=>b&&b.click())([...document.querySelectorAll('#modal button')].find(b=>/^Duyệt/.test(b.innerText.trim())&&b.offsetParent))"); }
      assert.equal(O.task(x.id).status, 'done'); await O.settle(); assert.equal(got.length, 1); assert.match(got[0].text, /^Video đã xong\nHậu trường gói bánh chưng Tết\nNhóm Gaming, /); assert.ok(got[0].text.endsWith('https://drive.example.com/' + x.id)); assert.deepEqual(p.errors, []); await p.close();
    });
    await step('switched off again, and the page fits a phone', async () => {
      got.length = 0; await admin.eval("document.querySelector('#adZ [data-ad=unzalo]').click()"); await admin.until("document.querySelectorAll('#adZ [data-ad=unzalo]').length===0"); assert.equal(got.length, 0); assert.match(await admin.eval("document.querySelector('.adl').innerText"), /tắt báo video qua Zalo cho[\s\S]*bật báo video qua Zalo cho/); assert.deepEqual(admin.errors, []);
      const m = await signedIn(browser, site, 'hc-0', '#/accounts', { w: 390, h: 844 }); await m.until("!!document.querySelector('#adZ li')"); await m.eval("document.querySelector('#adZ').scrollIntoView({block:'center'})"); assert.ok(await m.eval("(r=>r.left>=0&&r.right<=innerWidth+1)(document.querySelector('#adZ').getBoundingClientRect())")); assert.ok(await m.eval("document.documentElement.scrollWidth<=innerWidth+1")); await m.shot(path.join(shots, 'z1-dien-thoai.jpg')); await m.close();
    });
  } finally { await admin.close().catch(() => {}); z.closeAllConnections(); z.close(); }
}
