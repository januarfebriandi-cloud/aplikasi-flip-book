const CACHE_NAME = 'rak-baca-v3.0.0';
const PRECACHE_URLS = [
  '/',
  '/index.html',
  '/catalog.js',
  '/manifest.json',
  '/favicon.ico',
  '/icon-192.png',
  '/apple-touch-icon.png',
  '/covers/c1.webp',
  '/covers/c2.webp',
  '/covers/c3.webp',
  '/covers/c4.webp'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(PRECACHE_URLS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;

  const isDocOrData = event.request.mode === 'navigate'
    || url.pathname === '/'
    || url.pathname.endsWith('.html')
    || url.pathname.endsWith('catalog.js')
    || url.pathname.endsWith('manifest.json')
    || url.pathname.startsWith('/books/');

  if (isDocOrData) {
    // Network-first so updates arrive immediately, with full offline fallback
    event.respondWith(
      fetch(event.request).then(res => {
        if (res && res.status === 200 && res.type === 'basic') {
          const clone = res.clone();
          caches.open(CACHE_NAME).then(cache => cache.put(event.request, clone));
        }
        return res;
      }).catch(() => caches.match(event.request, { ignoreSearch: true }).then(c => c || caches.match('/index.html')))
    );
    return;
  }

  // Cache-first for static assets (covers, fonts, pdf.js) — cached lazily on first use
  event.respondWith(
    caches.match(event.request, { ignoreSearch: true }).then(cached => {
      const fetchPromise = fetch(event.request).then(res => {
        if (res && res.status === 200 && res.type === 'basic') {
          const clone = res.clone();
          caches.open(CACHE_NAME).then(cache => cache.put(event.request, clone));
        }
        return res;
      }).catch(() => cached);
      return cached || fetchPromise;
    })
  );
});
