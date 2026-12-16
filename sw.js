const CACHE_NAME = 'setara-coffee-os-v18';
const ASSETS = ['./', './index.html', './manifest.json', './icon-192.png', './icon-512.png'];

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
  // Biarkan request eksternal (Firebase / Google CDN) langsung ditangani browser tanpa diblokir SW
  if (url.origin !== self.location.origin) return;

  // Untuk navigasi HTML, gunakan URL bersih agar query string tidak membuat duplikat cache rusak
  const fetchTarget = req.mode === 'navigate'
    ? new Request('./index.html', { cache: 'no-cache' })
    : req;

  event.respondWith(
    fetch(fetchTarget)
      .then((res) => {
        if (res && res.ok && res.type === 'basic') {
          const copy = res.clone();
          const cacheKey = req.mode === 'navigate' ? './index.html' : req;
          caches.open(CACHE_NAME).then((cache) => cache.put(cacheKey, copy)).catch(() => {});
        }
        return res;
      })
      .catch(() => {
        if (req.mode === 'navigate') {
          return caches.match('./index.html').then((cached) => cached || caches.match('./'));
        }
        return caches.match(req);
      })
  );
});
