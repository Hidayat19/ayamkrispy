/* Service worker: cache the whole app so it works offline. */
const CACHE = 'ayamkrispy-web-v9';
const ASSETS = [
  './',
  'index.html',
  'styles.css',
  'js/app.js',
  'js/render.js',
  'manifest.webmanifest',
  'assets/hero.jpg',
  'assets/logo_emblem.jpg',
  'assets/menu_ayam.webp',
  'assets/menu_ricebowl.webp',
  'assets/menu_family.webp',
  'assets/cut_chicken.webp',
  'assets/fonts/Roboto-Regular.ttf',
  'assets/fonts/Roboto-Medium.ttf',
  'assets/fonts/Roboto-Bold.ttf',
  'assets/fonts/Roboto-Black.ttf',
  'assets/fonts/Roboto-Italic.ttf',
  'assets/fonts/Roboto-BoldItalic.ttf',
  'media/video-tutorial-1.mp4',
  'media/video-tutorial-2.mp4',
  'media/poster-video-1.jpg',
  'media/poster-video-2.jpg',
  'ebooks/ebook-1.pdf',
  'ebooks/ebook-2.pdf',
  'ebooks/ebook-3.pdf',
  'ebooks/ebook-4.pdf',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/apple-touch-icon.png',
  'icons/favicon.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone();
          caches.open(CACHE).then((cache) => cache.put('index.html', copy));
          return res;
        })
        .catch(() => caches.match('index.html'))
    );
    return;
  }

  // Stale-while-revalidate: answer fast from the cache, refresh it in the background.
  event.respondWith(
    caches.match(req).then((cached) => {
      const fresh = fetch(req).then((res) => {
        if (res && res.ok && res.type === 'basic') {
          const copy = res.clone();
          caches.open(CACHE).then((cache) => cache.put(req, copy));
        }
        return res;
      }).catch(() => cached);
      return cached || fresh;
    })
  );
});
