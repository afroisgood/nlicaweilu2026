/* 網路優先、離線時用快取：現場網路不穩也能繼續玩 */
const CACHE = 'npc-banquet-20261204c';
const ASSETS = ['./', 'index.html', 'screen.html', 'css/style.css', 'js/config.js', 'js/sync.js', 'js/data.js', 'js/attend.js', 'js/art.js', 'js/app.js', 'js/slides.js', 'js/screen.js', 'js/qrcode.js', 'control.html', 'js/control.js', 'css/screen.css', 'css/control.css'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())
));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  if (new URL(e.request.url).origin !== location.origin && !e.request.url.includes('fonts.')) return;
  e.respondWith(
    // 同網域檔案一律向伺服器確認最新版，避免新舊版本混用
    // 網路超過 4 秒沒回應就先用快取，避免現場網路卡住時整頁空白很久
    new Promise(resolve => {
      let done = false;
      const fallback = () => caches.match(e.request, { ignoreSearch: true }).then(hit => { if (hit && !done) { done = true; resolve(hit); } });
      const timer = setTimeout(fallback, 4000);
      fetch(new URL(e.request.url).origin === location.origin ? new Request(e.request, { cache: 'no-cache' }) : e.request).then(res => {
        clearTimeout(timer);
        const copy = res.clone();
        caches.open(CACHE).then(c => c.put(e.request, copy)).catch(() => {});
        if (!done) { done = true; resolve(res); }
      }).catch(() => {
        clearTimeout(timer);
        caches.match(e.request, { ignoreSearch: true }).then(hit => { if (!done) { done = true; resolve(hit || Response.error()); } });
      });
    })
  );
});
