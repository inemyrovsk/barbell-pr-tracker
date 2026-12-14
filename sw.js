// Offline support for gyms with no signal.
// The page itself: network first, so a new version shows on the first open; the cached copy when offline or after 3 s.
// Everything else (icons, fonts, the 3D module and three.js, Firebase library files): answer from cache at once, refresh it in the background.
// Never Firestore or sign-in traffic: only the origins below are touched.
const C = 'pr-bar-v7';
const CACHEABLE = [self.location.origin, 'https://fonts.googleapis.com', 'https://fonts.gstatic.com', 'https://www.gstatic.com', 'https://cdn.jsdelivr.net'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(C).then(c => c.addAll(['./', 'index.html', 'scene3d.js', 'manifest.webmanifest', 'icon-192.png'])));
  self.skipWaiting();
});
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(ks => Promise.all(ks.filter(k => k !== C).map(k => caches.delete(k)))).then(() => self.clients.claim())
));
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || !CACHEABLE.includes(url.origin)) return;
  if (e.request.mode === 'navigate') {
    const slow = new Promise((_, no) => setTimeout(no, 3000));
    e.respondWith(Promise.race([fetch(e.request), slow])
      .then(r => { if (r.ok) { const copy = r.clone(); caches.open(C).then(c => c.put(e.request, copy)); } return r; })
      .catch(() => caches.match(e.request).then(hit => hit || caches.match('./'))));
    return;
  }
  e.respondWith(caches.open(C).then(async c => {
    const hit = await c.match(e.request);
    const net = fetch(e.request).then(r => { if (r.ok || r.type === 'opaque') c.put(e.request, r.clone()); return r; });
    if (hit) { net.catch(() => {}); return hit; }
    return net;
  }));
});
