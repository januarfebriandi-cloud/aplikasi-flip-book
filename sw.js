const CACHE_NAME = 'rak-baca-v2.7.0';
const PRECACHE_URLS = [
  '/',
  '/index.html',
  '/book-data.js',
  '/manifest.json',
  '/pdf.min.js',
  '/pdf.worker.min.js',
  '/favicon.ico',
  '/icon-192.png',
  '/icon-512.png',
  '/apple-touch-icon.png',
  '/fonts/bk-arab.woff2',
  '/fonts/eb-garamond-latin-400-italic.woff2',
  '/fonts/eb-garamond-latin-400-normal.woff2',
  '/fonts/great-vibes-latin-400-normal.woff2',
  '/fonts/open-sans-latin-400-italic.woff2',
  '/fonts/open-sans-latin-400-normal.woff2',
  '/fonts/open-sans-latin-600-normal.woff2',
  '/fonts/open-sans-latin-700-italic.woff2',
  '/fonts/open-sans-latin-700-normal.woff2'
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
    || url.pathname.endsWith('book-data.js')
    || url.pathname.endsWith('manifest.json');

  if (isDocOrData) {
    // Network-first so app & book updates appear immediately, fallback to cache offline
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
