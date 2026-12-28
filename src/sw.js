/* Offline app shell only. Do not cache salary query URLs or external FX requests. */
const CACHE = 'png-salary-shell-v2';
const ROOT = new URL(self.registration.scope);
const inside = url => url.origin === ROOT.origin && url.pathname.startsWith(ROOT.pathname);
self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    const response = await fetch(ROOT.href, {cache:'reload'});
    if (!response.ok) throw new Error('App shell unavailable');
    const html = await response.clone().text();
    await cache.put(ROOT.href, response);
    const refs = [...html.matchAll(/(?:src|href)=["']([^"']+)["']/g)].map(m=>new URL(m[1], ROOT));
    const assets = refs.filter(u=>inside(u) && /\.(?:js|css|svg|png|webmanifest)$/.test(u.pathname));
    await cache.addAll([...new Set([...assets.map(u=>u.href), new URL('assets/icon-192.png', ROOT).href, new URL('assets/icon-512.png', ROOT).href])]);
    await self.skipWaiting();
  })());
});
self.addEventListener('activate', event => {
  event.waitUntil((async()=>{
    for(const key of await caches.keys()) if(key.startsWith('png-salary-shell-') && key !== CACHE) await caches.delete(key);
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);
  if(event.request.method !== 'GET' || !inside(url)) return;
  if (event.request.mode === 'navigate') {
    event.respondWith((async()=>{
      const cache = await caches.open(CACHE);
      try {
        const response = await fetch(event.request);
        if(response.ok && url.pathname === ROOT.pathname) await cache.put(ROOT.href,response.clone());
        return response;
      } catch {return await cache.match(ROOT.href) || Response.error();}
    })());
  } else if (/\.(?:js|css|svg|png|webmanifest)$/.test(url.pathname)) {
    event.respondWith((async()=>{
      const cache = await caches.open(CACHE);
      const cached = await cache.match(event.request);
      if (cached) return cached;
      const response = await fetch(event.request);
      if(response.ok) await cache.put(event.request,response.clone());
      return response;
    })());
  }
});
