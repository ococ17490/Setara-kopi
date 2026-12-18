const CACHE_NAME = 'setara-coffee-os-v22';
const ASSETS = ['./', './manifest.json', './icon-192.png', './icon-512.png'];

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS)).catch(() => {})
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  const isNav = req.mode === 'navigate';
  const target = isNav ? './' : req;

  event.respondWith(
    fetch(target, { cache: 'no-store' })
      .then((res) => {
        if (res && res.ok && res.type === 'basic') {
          const copy = res.clone();
          const cacheKey = isNav ? './' : req;
          caches.open(CACHE_NAME).then((cache) => cache.put(cacheKey, copy)).catch(() => {});
        }
        if (isNav && res && res.redirected) {
          return new Response(res.body, {
            status: res.status,
            statusText: res.statusText,
            headers: res.headers
          });
        }
        return res;
      })
      .catch(() => {
        if (isNav) {
          return caches.match('./').then((cached) => cached || caches.match('./index.html'));
        }
        return caches.match(req);
      })
  );
});
