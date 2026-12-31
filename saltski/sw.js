// Önce internetten alır (güncelleme hemen gelsin), internet yoksa kayıtlı kopyayı açar
const AD = 'saltski-3';
const DOSYA = ['./', 'stil.css', 'manifest.webmanifest', 'js/ana.js', 'js/oyun.js', 'js/modeller.js', 'js/veri.js', 'js/ses.js', 'vendor/three.module.min.js', 'assets/logo.png', 'assets/devam.jpg', 'assets/devam-arka.jpg', 'assets/menu.jpg', 'assets/yukleme-dikey.jpg', 'assets/yukleme-yatay.jpg', 'assets/icon-192.png'];
self.addEventListener('install', (e) => { self.skipWaiting(); e.waitUntil(caches.open(AD).then((c) => c.addAll(DOSYA))); });
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((l) => Promise.all(l.filter((k) => k.startsWith('saltski-') && k !== AD).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  e.respondWith(fetch(e.request, e.request.url.startsWith(self.location.origin) ? { cache: 'no-cache' } : undefined).then((r) => { if (r.ok) { const k = r.clone(); caches.open(AD).then((c) => c.put(e.request, k)); } return r; }).catch(() => caches.match(e.request).then((r) => r || Response.error())));
});
