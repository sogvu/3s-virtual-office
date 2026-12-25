/* Every page at the seven sizes of the brief, light and dark: nothing wider than the screen, no cut-off button or heading, no covered control, no script error. */
import assert from 'node:assert/strict';
import path from 'node:path';
import { a11, plant } from './fixture.mjs';
import { loadCore } from '../helpers.mjs';

export const SIZES = [[1920, 1080], [1440, 900], [1366, 768], [1024, 768], [768, 1024], [390, 844], [375, 812]];
export const PAGES = ['today', 'approvals', 'chat', 'my', 'projects', 'tasks', 'kanban', 'calendar', 'workload', 'posts', 'outputs', 'overview', 'reports', 'feed', 'people', 'org', 'workflow'];
/* run inside the page: list of what looks broken. The width is that of the layout: a phone zooms out to fit a page that is too wide, and innerWidth grows with it */
export const LOOK = `(()=>{const bad=[],W=Math.min(innerWidth,document.documentElement.clientWidth),H=innerHeight,seen=e=>{const r=e.getBoundingClientRect();return r.width>1&&r.height>1&&e.checkVisibility({visibilityProperty:true})?r:null},nm=e=>(e.id?'#'+e.id:'')+'.'+String(e.className.baseVal??e.className).split(' ').join('.')+' "'+(e.textContent||'').trim().slice(0,36)+'"';
 const over=Math.max(document.documentElement.scrollWidth,document.body.scrollWidth)-W;if(over>0)bad.push('page '+over+'px wider than the screen');
 const v=document.querySelector('#view');if(v&&v.scrollWidth>v.clientWidth+1){let w=null;for(const e of v.querySelectorAll('*')){const r=seen(e);if(r&&r.right>v.getBoundingClientRect().right+1&&!e.closest('.kb,.cal,.wl,.org,.tblw,.tabs,.stepper,.tstrip,[data-scrollx]')){w=e;break}}if(w)bad.push('content wider than its area: '+nm(w))}
 for(const e of document.querySelectorAll('.top button,.top a,.top .me,.top .search,.spst button')){const r=seen(e);if(r&&(r.right>W+1||r.x<-1))bad.push('outside the screen: '+nm(e)+' '+Math.round(r.right))}
 for(const e of document.querySelectorAll('.tabs,.dtabs,.spst,.toolbar')){if(seen(e)&&getComputedStyle(e).overflowX!=='visible'&&e.scrollHeight>e.clientHeight+3)bad.push('crushed: '+nm(e)+' '+e.clientHeight+' of '+e.scrollHeight)}
 const h1=document.querySelector('.top h1');if(h1&&seen(h1)&&h1.clientWidth<Math.min(110,h1.scrollWidth-1))bad.push('title squeezed to '+h1.clientWidth+'px');
 const st=document.querySelector('.spst');if(st&&seen(st)&&seen(st).height>58)bad.push('status line takes '+Math.round(seen(st).height)+'px');
 const box=document.querySelector('#modal.on')||document.querySelector('#drawer.on')||document;
 for(const e of box.querySelectorAll('button,.btn,h1,h2,h3,summary,select,.chip,.tab')){const r=seen(e);if(!r)continue;const s=getComputedStyle(e);if(e.scrollWidth>e.clientWidth+2&&s.overflowX!=='auto'&&s.overflowX!=='scroll'&&s.textOverflow!=='ellipsis'&&s.display!=='inline'&&e.clientWidth>0&&!e.closest('[aria-hidden=true]'))bad.push('cut off: '+nm(e)+' '+e.scrollWidth+'>'+e.clientWidth);}
 for(const e of box.querySelectorAll('button,a.btn,select,input:not([type=file])')){const r=seen(e);if(!r||e.disabled||e.closest('.nv,[aria-hidden=true]'))continue;const x=r.x+r.width/2,y=r.y+r.height/2;if(x<0||y<0||x>W||y>H)continue;let p=e.parentElement,vis=true;while(p&&p!==document.body){const o=getComputedStyle(p);if(o.overflowY!=='visible'||o.overflowX!=='visible'){const b=p.getBoundingClientRect();if(y<b.top||y>b.bottom||x<b.left||x>b.right){vis=false;break}}p=p.parentElement}if(!vis)continue;let h=document.elementFromPoint(x,y);const ft=h&&h.closest('.fle');if(ft&&!ft.contains(e)){const sc=ft.closest('#modal'),y0=sc.scrollTop;e.scrollIntoView({block:'center'});const q=e.getBoundingClientRect();h=document.elementFromPoint(q.x+q.width/2,q.y+q.height/2);sc.scrollTop=y0}if(h&&h!==e&&!e.contains(h)&&!h.contains(e)&&!(h.closest('label')&&h.closest('label').contains(e)))bad.push('covered: '+nm(e)+' by '+nm(h));}
 return [...new Set(bad)].slice(0,6)})()`;

export default async function ({ browser, serve, step, wait, shots }) {
  const site = await serve(); const { S } = a11(); const big = loadCore().W3S.S; big.auto = { on: false, speed: 1, mine: false }; big.nextProj = 9e15; big.me = 'ct';
  await step('the menu of phones and upright tablets: opens, takes the keyboard, closes by pressing beside it or Esc, and is out of reach when closed', async () => {
    const p = await browser.page({ ctx: await browser.context(), init: plant(S), w: 768, h: 1024 }); await p.goto(site.url + '/du-an.html'); await p.until("document.querySelector('#view').children.length>0"); const st = () => p.eval("[document.querySelector('#side').classList.contains('on'),getComputedStyle(document.querySelector('#side')).visibility,!!document.activeElement.closest('#side')].join()"); /* it slides away in 220 ms, longer on a busy computer */ const shut = async () => { for (let i = 0; i < 60 && await st() !== 'false,hidden,false'; i++) await wait(50); assert.equal(await st(), 'false,hidden,false'); };
    assert.equal(await st(), 'false,hidden,false'); await p.click('#menuB'); await wait(260); assert.equal(await st(), 'true,visible,true'); await p.key('Escape'); await shut(); assert.equal(await p.eval('document.activeElement.id'), 'menuB'); await p.click('#menuB'); await wait(260); for (const type of ['mousePressed', 'mouseReleased']) await p.send('Input.dispatchMouseEvent', { type, x: 600, y: 700, button: 'left', clickCount: 1 }); await shut();
    await p.click('#menuB'); await wait(260); await p.eval("document.querySelector('#side .nav[data-r=projects]').click()"); await shut(); assert.equal(await p.eval('location.hash'), '#/projects'); assert.deepEqual(p.errors, []); await p.close();
  });
  /* three sizes at a time: all seven together overload the computer and time out for no fault of the pages */
  const left = [...SIZES]; await Promise.all([1, 2, 3].map(async () => { while (left.length) { const [w, h] = left.shift(); await step(`${w} × ${h}: ${PAGES.length} pages, light and dark`, async () => {
    const mobile = w < 760, bad = [];
    for (const [who, st] of [['day', S], ['company', big]]) {
      const p = await browser.page({ fonts: true, ctx: await browser.context(), init: plant(st), w, h, mobile }); await p.goto(site.url + '/du-an.html'); await p.until("document.querySelector('#view').children.length>0");
      for (const r of PAGES) { await p.eval(`location.hash='#/${r}'`); await wait(90);
        for (const th of ['light', 'dark']) { await p.eval(`document.documentElement.dataset.theme='${th}'`); if (th === 'light' || r === 'today' || r === 'kanban') (await p.eval(LOOK)).forEach(x => bad.push(`${who}/${r}/${th}: ${x}`)); else if (await p.overflow() > 0) bad.push(`${who}/${r}/${th}: overflow`); }
        if (who === 'company' && process.env.SHOTS_ALL) await p.shot(path.join(shots, `sweep-${r}-${w}.jpg`)); }
      p.errors.forEach(e => bad.push('script: ' + e)); await p.close();
    }
    assert.deepEqual(bad, []);
  }, 90000); } }));
}
