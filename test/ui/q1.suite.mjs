/* v34: the stadium outside the tower keeps to the measures of the real ground; the agent window on a phone. */
import assert from 'node:assert/strict';
import path from 'node:path';

/* remembers every vertex of the stadium in real metres while the page builds it (afterwards the pieces are merged into the scene) */
const MEASURE = `{let A;Object.defineProperty(window,'Arena3S',{configurable:true,get:()=>A,set:v=>{A=K=>{const a=v(K);return{build:(...q)=>{const r=a.build(...q),P=[],v3=new THREE.Vector3();r.group.updateMatrixWorld(true);r.group.traverse(o=>{if(!o.isMesh||o.isInstancedMesh)return;const p=o.geometry.attributes.position;for(let i=0;i<p.count;i++){v3.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld);P.push([(v3.x-r.x)/r.k,v3.y/r.k,(v3.z-r.z)/r.k])}});window.__P=P;return r}}}}})}`;

export default async function ({ browser, serve, step, wait, shots }) {
  const site = await serve(), near = (a, b, d, m) => assert.ok(Math.abs(a - b) <= d, `${m}: ${a} instead of ${b}`);
  const p = await browser.page({ ctx: await browser.context(), init: MEASURE, w: 1366, h: 860 }); await p.goto(site.url + '/index.html'); await p.until('!!window.__office&&!!window.__P', 30000); await wait(1200);
  const shot = n => p.shot(path.join(shots, 'q1-' + n + '.jpg'));
  await step('the finished stadium measures what the real one does: outline, four stands, corners, pitch', async () => {
    const m = await p.eval(`(()=>{const e=(f,i)=>{let a=1e9,b=-1e9;for(const p of window.__P)if(f(p)){if(p[i]<a)a=p[i];if(p[i]>b)b=p[i]}return[a,b]};return{x:e(p=>p[1]>3,0),z:e(p=>p[1]>3,2),y:e(p=>1,1),south:e(p=>p[2]>45&&Math.abs(p[0])<45,1),north:e(p=>p[2]<-45&&Math.abs(p[0])<45,1)}})()`), R = await p.eval('Arena3S.REAL');
    near(m.x[1] - m.x[0], R.overall[0], 7, 'length'); near(m.z[1] - m.z[0], R.overall[1], 7, 'width'); near(m.z[0], -R.north.back, 3, 'back of the north stand'); near(m.z[1], R.south.back, 4, 'back of the south stand');
    near(m.y[1], R.fins, 1, 'highest point'); assert.ok(m.north[1] > 42 && m.south[1] < 26, 'the south stand stays the low one'); const f = await p.eval("(()=>{const A=window.__office.world._().ARENA,xs=A.field.map(q=>q[0]),zs=A.field.map(q=>q[1]);return[(Math.max(...xs)-Math.min(...xs))/A.k,(Math.max(...zs)-Math.min(...zs))/A.k,A.people,A.players]})()"); near(f[0], 105, .1, 'pitch length'); near(f[1], 68, .1, 'pitch width'); assert.ok(f[2] > 8000); assert.equal(f[3], 23);
  });
  await step('the stadium button flies there, by day and by night, and a match is being played', async () => {
    await p.eval("document.querySelector('[data-v=stadium]').click()"); await wait(2600); await shot('stadium'); const a = await p.eval('window.__office.world._().ARENA.G.min'); await wait(1200); assert.ok(await p.eval('window.__office.world._().ARENA.G.min') > a, 'the clock of the match runs');
    await p.eval('window.__office.world.night(true)'); await wait(900); await shot('stadium-night'); await p.eval('window.__office.world.night(false)'); assert.deepEqual(p.errors, []);
  });
  await step('one can walk in through the tunnel, but not through a wall', async () => {
    const place = (x, z, r) => p.eval(`(()=>{const w=window.__office.world,o=w._();w.roam(true);o.HERO.x=${x};o.HERO.z=${z};o.HERO.rot=${r};w.roam(false);w.roam(true)})()`), at = () => p.eval("(()=>{const h=window.__office.world._().HERO;return[h.x,h.z]})()");
    const f = await p.eval('window.__office.world._().ARENA.field'), X = Math.max(...f.map(q => q[0])), Z = Math.max(...f.map(q => q[1])), press = (c, d) => p.eval(`dispatchEvent(new KeyboardEvent('${d ? 'keydown' : 'keyup'}',{code:'${c}'}))`);
    /* waits for the place, not for the seconds: a busy computer walks more slowly */
    await place(1.4, 20.2, -Math.PI * .75); await wait(500); await press('KeyW', 1); await p.until(`(()=>{const h=window.__office.world._().HERO;return h.x<${X + 3}&&h.z<${Z + 3}})()`, 20000); await press('KeyW', 0);
    await place(-20.7, 24.4, Math.PI); await wait(300); await press('KeyW', 1); let a = 99, b = await at(); for (let i = 0; i < 20 && (b[1] >= 24.3 || a - b[1] > .02); i++) { a = b[1]; await wait(500); b = await at(); } await press('KeyW', 0); assert.ok(b[1] > 18 && b[1] < 24.3, 'stopped by the south stand at ' + b); await p.eval('window.__office.world.roam(false)');
  });
  await p.close();
  await step('on a phone the agent window and its report fit the screen', async () => {
    const m = await browser.page({ ctx: await browser.context(), w: 390, h: 844, mobile: true }); await m.goto(site.url + '/index.html'); await m.until('!!window.__office', 30000); await wait(800); await m.eval("document.querySelector('#agB').click();document.querySelector('#agGoal').value='Làm 3 video Shorts về mèo trong 1 tuần, dưới 8 triệu';document.querySelector('#agRun').click()"); await wait(1000); await m.until("!document.querySelector('#agGoal').disabled", 60000);
    assert.match(await m.eval("document.querySelector('#agRep').innerText"), /Đạt yêu cầu/); const w = await m.eval("(()=>{const b=document.querySelector('#agm .mb');return[b.scrollWidth-b.clientWidth,document.documentElement.scrollWidth-innerWidth]})()"); assert.ok(w[0] <= 1 && w[1] <= 1, w.join()); await m.eval("document.querySelector('#agRepW').scrollIntoView()"); await wait(250); await m.shot(path.join(shots, 'q1-agent-phone.jpg')); assert.deepEqual(m.errors, []); await m.close();
  }, 100000);
}
