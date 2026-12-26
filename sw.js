// Lets the games open with no signal. Always checks for the newest copy first.
// When a game changes, raise the number here and in the .html files together.
const V = '8';
const CACHE = 'emporium-v' + V;
const versioned = ['style.css', 'home.css', 'table.css', 'engine.js', 'scenes.js', 'cards.js', 'faces.js', 'spades.js', 'euchre.js', 'hearts.js', 'klondike.js', 'solitaire.js', 'kit.js', 'table.js', 'home.js', 'mahjong.js', 'rocks.css', 'rocks-data.js', 'rocks-scenes.js', 'rocks.js'];
const FILES = ['./', 'index.html', 'mahjong.html', 'spades.html', 'euchre.html', 'hearts.html', 'solitaire.html', 'rocks.html', 'manifest.webmanifest', 'icon-180.png', 'icon-512.png']
  .concat(versioned.map(f => f + '?v=' + V));
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE)
  .then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' }))))
  .then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys()
  // Only this app's old copies are cleared; the separate Mahjong page shares the address.
  .then(names => Promise.all(names.filter(n => n.startsWith('emporium-') && n !== CACHE).map(n => caches.delete(n))))
  .then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(fetch(e.request.url, { cache: 'no-cache' }).then(res => {
    if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); }
    return res;
  }).catch(() => caches.match(e.request).then(hit => hit || caches.match(e.request, { ignoreSearch: true }))));
});
