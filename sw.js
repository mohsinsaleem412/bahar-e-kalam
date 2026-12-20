const CACHE = 'bahar-e-kalam-v1';
const ASSETS = [
  '.', 'index.html', 'styles.css?v=1', 'app.js?v=1', 'data.js?v=1', 'manifest.json',
  'fonts/NotoNastaliqUrdu-Regular.woff2', 'fonts/NotoNastaliqUrdu-Bold.woff2',
  'fonts/NotoSansArabic-Regular.woff2', 'fonts/NotoSansArabic-SemiBold.woff2',
  'fonts/NotoSansArabic-Bold.woff2',
  'fonts/NotoNaskhArabic-Regular.woff2', 'fonts/NotoNaskhArabic-Bold.woff2',
  'fonts/Roboto-Regular.woff2', 'fonts/Roboto-Bold.woff2',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/maskable-512.png',
  'icons/apple-touch-icon.png'
];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(
    fetch(e.request).then(res => {
      const copy = res.clone();
      caches.open(CACHE).then(c => c.put(e.request, copy));
      return res;
    }).catch(() => caches.match(e.request, { ignoreSearch: true })
      .then(hit => hit || caches.match('index.html')))
  );
});
