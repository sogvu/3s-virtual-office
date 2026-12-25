/* 3S Office service worker: the app opens without a network, libraries are kept after the first visit. API calls always go to the network.
   One version is installed as a whole and never changed afterwards, so a page never runs with files of two versions:
     - scripts carry the version in their address (?v=36); that exact address is the only thing the cache answers to
     - every release raises V here and ?v= in index.html and du-an.html together (npm run check refuses anything else)
     - just after a release a server far away may still hand out files of the version before. Every file is looked at before it is kept, asked for again
       if it is not right yet, and the new version starts only when it is whole; until then the installed one stays
   Addresses are relative: the same file works at the root of a site and in a subfolder (GitHub Pages). */
const V = '3s-office-v36', Q = '?v=' + V.slice(11);
const SHELL = ['./', 'index.html', 'du-an.html', 'manifest.webmanifest', 'work.webmanifest', 'icon-192.png', 'icon-512.png', 'icon.svg', 'work-192.png', 'work-512.png', 'work-180.png', 'badge-96.png', ...['work-core', 'work-selectors', 'work-rules', 'work-gen', 'work-sync', 'work-store', 'work-ops', 'work-flow', 'work-posts', 'work-batch', 'work-qr', 'work-push', 'work-account', 'work-ui', 'office-art', 'office-iso', 'office-decor', 'office-arena', 'office-brain', 'office-screens'].map(f => f + '.js' + Q)];
/* while developing on this computer files change without a new version: always read them again */
const DEV = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
/* `npm run pack` writes the version at the end of every script and turns SURE on. The working files have no such line, so there nothing is compared */
const SURE = false, TRIES = 10;
const right = async (u, r) => {
  const n = u.split('?')[0]; if (!r || !r.ok) return false; if (!SURE || !/(\.js|\.html|\/)$/.test(n)) return true;
  const t = await r.clone().text(); return t.includes(n.endsWith('.js') ? `['${n}'] = ${V.slice(11)};` : '.js' + Q + '"');
};
async function whole() {
  const c = await caches.open(V); let left = SHELL;
  for (let i = 1; ; i++) {
    left = (await Promise.all(left.map(async u => { const r = await fetch(new Request(u, { cache: 'reload' })).catch(() => null); if (!await right(u, r)) return u; await c.put(u, r); }))).filter(Boolean);
    if (!left.length) return; if (i >= TRIES) throw new Error(V + ' is not complete yet: ' + left.join(', ')); /* the browser tries again at the next visit */
    await new Promise(f => setTimeout(f, Math.min(i * 2, 12) * 1000));
  }
}
self.addEventListener('install', e => { e.waitUntil(whole().then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('3s-office-') && k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
const kept = (req, o) => caches.open(V).then(c => c.match(req, o));
self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url), same = url.origin === location.origin;
  if (req.method !== 'GET' || (same && url.pathname.startsWith('/api/')) || url.pathname.endsWith('.zip')) return;
  if (same && (req.mode === 'navigate' || url.pathname.endsWith('.html'))) { /* newest page first; without a network the installed one */
    return e.respondWith(fetch(req).catch(async () => await kept(req, { ignoreSearch: true }) || await kept('index.html') || Response.error()));
  }
  if (same && url.pathname.endsWith('.js')) return e.respondWith(DEV ? fetch(req).catch(async () => await kept(req) || Response.error()) : kept(req).then(hit => hit || fetch(req)));
  if (same || /cdnjs\.cloudflare\.com|cdn\.jsdelivr\.net|fonts\.(googleapis|gstatic)\.com/.test(url.hostname)) {
    e.respondWith(kept(req).then(hit => hit || fetch(req).then(r => { if (r.ok || r.type === 'opaque') { const c = r.clone(); caches.open(V).then(x => x.put(req, c)); } return r; })));
  }
});

/* ---------- notices of 3S Work, real operation ----------
   The push that arrives is empty. This asks the company's own server what is new, with the session of whoever is signed in here, and shows it.
   MEMO remembers what this device has already shown or seen, so that nothing appears twice; the open page writes there too. */
const MEMO = '3s-news', WORK = '/du-an.html', here = u => new URL(u, self.registration.scope).href;
const memo = async o => { const c = await caches.open(MEMO); if (o) return c.put('memo', new Response(JSON.stringify(o))); const r = await c.match('memo'); return r ? r.json().catch(() => ({})) : {}; };
const hex = async s => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))].map(x => x.toString(16).padStart(2, '0')).join('');
/* Safari takes the permission away from a site that receives a push and shows nothing, so there something is always shown */
const STRICT = /^((?!chrom|crios|android|edg).)*safari/i.test(navigator.userAgent), PHONE = /Android/.test(navigator.userAgent);
const show = (x, silent) => self.registration.showNotification(x.title, { body: x.body, tag: x.tag, data: x.url, lang: 'vi', icon: here('work-192.png'), badge: here('badge-96.png'), silent: !!silent, renotify: !silent, ...(x.at ? { timestamp: x.at } : {}) });
async function news() {
  let had = {}, j = null; try { had = await memo(); const s = await self.registration.pushManager.getSubscription(); j = await (await fetch('/api/ops/news?h=' + await hex(s.endpoint), { credentials: 'same-origin', cache: 'no-store', signal: AbortSignal.timeout(12000) })).json(); } catch (e) {}
  const open = (await self.clients.matchAll({ type: 'window', includeUncontrolled: true })).filter(c => new URL(c.url).pathname.endsWith(WORK)), watching = !STRICT && open.some(c => c.focused || (PHONE && c.visibilityState === 'visible'));
  if (!j || !j.ok) { open.forEach(c => c.postMessage({ k: '3s-news', items: [] })); return watching ? undefined : show({ title: '3S Work', body: j && j.error === 'login' ? 'Bạn có thông báo mới. Mở và đăng nhập để xem.' : 'Bạn có thông báo mới. Mở để xem.', tag: '3s', url: 'du-an.html#/today' }); }
  let l = j.items.filter(x => x.l ? x.l > (had.l || 0) : x.c ? x.c > (had.c || 0) : x.d ? x.d !== had.d : x.t !== had.t); if (l.some(x => !x.soft)) l = l.filter(x => !x.soft);
  const d = l.find(x => x.d), t = l.find(x => x.t), n = watching ? 0 : (had.n || 0) + l.length; await memo({ l: j.l, c: j.c, d: d ? d.d : had.d, t: t ? t.t : had.t, n }); open.forEach(c => c.postMessage({ k: '3s-news', items: l }));
  if (watching && !t) return; /* the page in front of the person says it itself */
  if (n && navigator.setAppBadge) navigator.setAppBadge(n).catch(() => {});
  if (!l.length) return watching ? undefined : show(j.items.find(x => !x.t) || { title: '3S Work', body: 'Không còn thông báo nào chưa xem.', tag: '3s', url: 'du-an.html#/today' }, true);
  if (l.length > 3) return show({ title: `${l.length} thông báo mới`, body: l.slice(0, 3).map(x => x.title + ': ' + x.body).join('\n'), tag: 'many', url: 'du-an.html#/today' });
  for (const x of l.reverse()) await show(x);
}
let line = Promise.resolve(); /* one after another: two pushes at once must not both show the same thing */
self.addEventListener('push', e => e.waitUntil(line = line.then(news, news)));
self.addEventListener('notificationclick', e => {
  e.notification.close(); const u = here(e.notification.data || 'du-an.html');
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(l => { const c = l.find(x => new URL(x.url).pathname.endsWith(WORK)); if (!c) return self.clients.openWindow(u); c.postMessage({ k: '3s-go', hash: new URL(u).hash }); return c.focus(); }));
});
