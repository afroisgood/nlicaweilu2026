/* 網路優先、離線時用快取：現場網路不穩也能繼續玩 */
const CACHE = 'npc-banquet-v1';
const ASSETS = ['./', 'index.html', 'screen.html', 'css/style.css', 'js/data.js', 'js/art.js', 'js/app.js', 'js/screen.js', 'js/qrcode.js'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(
    fetch(e.request).then(res => {
      const copy = res.clone();
      caches.open(CACHE).then(c => c.put(e.request, copy)).catch(() => {});
      return res;
    }).catch(() => caches.match(e.request, { ignoreSearch: true }))
  );
});
