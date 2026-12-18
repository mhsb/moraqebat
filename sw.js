/* نسخهٔ کش: با هر انتشار این عدد را بالا ببرید */
const VERSION = 'v4';
const CACHE = 'rajab-murageba-' + VERSION;
const FILES = [
  './', 'index.html', 'style.css?v=4', 'data.js?v=4', 'app.js?v=4', 'manifest.webmanifest',
  'icons/icon.svg', 'icons/icon-192.png', 'icons/icon-512.png',
  'fonts/Vazirmatn.woff2', 'fonts/AmiriQuran.woff', 'fonts/Amiri-Regular.woff', 'fonts/ScheherazadeNew-Regular.woff'
];

self.addEventListener('install', e => {
  // cache:'reload' یعنی کش HTTP مرورگر دور زده شود و فایل تازه از سرور بیاید
  e.waitUntil(
    caches.open(CACHE)
      .then(c => Promise.all(FILES.map(u => c.add(new Request(u, { cache: 'reload' })))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(ks => Promise.all(ks.filter(k => k.startsWith('rajab-murageba-') && k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

const isCode = url => /\.(html|css|js|webmanifest)$/.test(url.pathname) || url.pathname.endsWith('/');

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;

  if (req.mode === 'navigate' || isCode(url)) {
    // کد برنامه: اول شبکه (همیشه تازه)، در نبود اینترنت از کش
    e.respondWith(
      fetch(new Request(req.url, { cache: 'no-cache', credentials: 'same-origin' }))
        .then(res => {
          if (res && res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req.url, copy)); }
          return res;
        })
        .catch(() => caches.match(req, { ignoreSearch: true }).then(hit => hit || caches.match('index.html')))
    );
    return;
  }
  // فونت و آیکون: اول کش
  e.respondWith(
    caches.match(req).then(hit => hit || fetch(req).then(res => {
      if (res && res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
      return res;
    }))
  );
});
