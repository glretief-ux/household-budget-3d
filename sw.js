/* Offline support. Network first so updates arrive; cache when offline. Bump VERSION on release. */
const PREFIX = 'hbudget-', VERSION = PREFIX + 'v5';
const FILES = ['./', 'index.html', 'three.min.js', 'sync.js', 'manifest.webmanifest',
  'fonts/inter.woff2', 'fonts/inter-tight.woff2',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/maskable-512.png', 'icons/apple-touch-icon.png'];
self.addEventListener('install', e => e.waitUntil(
  caches.open(VERSION).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
// Other apps share this github.io origin, so only remove this app's old caches.
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(k => Promise.all(k.filter(n => n.startsWith(PREFIX) && n !== VERSION).map(n => caches.delete(n))))
    .then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith(fetch(req).then(res => {
    if (res.ok) { const copy = res.clone(); e.waitUntil(caches.open(VERSION).then(c => c.put(req, copy))); }
    return res;
  }).catch(() => caches.open(VERSION).then(c => c.match(req, { ignoreSearch: true })
    .then(r => r || (req.mode === 'navigate' ? c.match('index.html') : Response.error())))));
});
