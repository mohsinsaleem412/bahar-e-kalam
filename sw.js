/* بہارِ کلام v18.3 — مکمل آف لائن: پہلی بار آن لائن کھلنے کے بعد سب کچھ کیش سے */
const CACHE = 'bahar-e-kalam-v18.3';
const ASSETS = [
  '.', 'index.html',
  'styles.css?v=18.3', 'wallpapers.css?v=18.3', 'app.js?v=18.3', 'data.js?v=18.3',
  'manifest.json', 'fonts/aslam-name.woff2',
  'fonts/NotoNastaliqUrdu-Regular.woff2', 'fonts/NotoNastaliqUrdu-Bold.woff2',
  'fonts/NotoNaskhArabic-Regular.woff2', 'fonts/NotoNaskhArabic-Bold.woff2',
  'fonts/Roboto-Regular.woff2', 'fonts/Roboto-Bold.woff2',
  'fonts/pdms-kalam.woff2',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/maskable-512.png',
  'icons/apple-touch-icon.png', 'icons/favicon-32.png', 'icons/favicon-48.png',
  'images/pattern.svg', 'images/pattern-emerald.svg',
  'images/pattern-blue.svg', 'images/pattern-purple.svg'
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
  const url = new URL(e.request.url);
  if (url.origin !== self.location.origin) return;
  /* صفحہ: پہلے کیش (آف لائن فوراً کھلے)، ساتھ نیٹ سے تازہ کر کے کیش اپڈیٹ */
  if (e.request.mode === 'navigate') {
    e.respondWith(
      caches.match('index.html').then(hit => {
        const net = fetch(e.request).then(res => {
          const copy = res.clone();
          caches.open(CACHE).then(c => c.put('index.html', copy));
          return res;
        }).catch(() => hit);
        return hit || net;
      })
    );
    return;
  }
  /* باقی اثاثے: cache-first، پس منظر میں تازہ */
  e.respondWith(
    caches.match(e.request, { ignoreSearch: false }).then(hit => {
      const net = fetch(e.request).then(res => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then(c => c.put(e.request, copy));
        }
        return res;
      }).catch(() => hit);
      return hit || net;
    })
  );
});
