// Fruit Slash offline support: keeps the game playable without a connection.
// Only touches its own folder and its own saved files, so other games on the same site are left alone.
const PREFIX = 'fruitslash-';
const CACHE = PREFIX + 'v2';
const BASE = new URL('./', self.location).href;
const CORE = ['./', './index.html', './manifest.json', './icons/icon-192.png', './icons/icon-512.png',
  './icons/maskable-192.png', './icons/maskable-512.png', './icons/apple-touch-icon.png', './icons/favicon-32.png', './icons/favicon-48.png'];
const PAGES = [BASE, BASE + 'index.html'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => Promise.all(CORE.map(u => c.add(u).catch(() => {})))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith(PREFIX) && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request, url = req.url.split(/[?#]/)[0];
  if (req.method !== 'GET') return;
  if (req.mode === 'navigate') {
    if (!PAGES.includes(url)) return; // another page or another game: not ours
    e.respondWith(fetch(req).then(r => { const copy = r.clone(); caches.open(CACHE).then(c => c.put('./index.html', copy)); return r; })
      .catch(() => caches.match('./index.html')));
    return;
  }
  const rest = url.slice(BASE.length), mine = url.startsWith(BASE) && (!rest.includes('/') || /^icons\/[^/]+$/.test(rest));
  const font = /fonts\.(googleapis|gstatic)\.com/.test(url);
  if (!mine && !font) return;
  e.respondWith(caches.open(CACHE).then(c => c.match(req)).then(hit => hit || fetch(req).then(r => {
    if (r.ok) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
    return r;
  })));
});
