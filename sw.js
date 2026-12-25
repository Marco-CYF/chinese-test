/* 離線快取。更新題庫或程式後,把 VERSION 數字加 1,學生端才會抓到新版。 */
const VERSION = 'kw116-6';
const FILES = ['./','index.html','config.js','manifest.webmanifest','assets/style.css','assets/app.js','assets/avatar.js','assets/icon.svg','assets/icon-192.png','assets/icon-512.png',
  'data/units.js','data/questions.js','data/cards.js','data/lore.js','data/schedule.js','data/maps.js','data/exam.js','data/past.js','assets/pastmode.js'];
self.addEventListener('install', e => { e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return; // 後台請求不經過快取
  e.respondWith(fetch(e.request, { cache: 'no-cache' }).then(r => { const cp = r.clone(); caches.open(VERSION).then(c => c.put(e.request, cp)); return r; }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
