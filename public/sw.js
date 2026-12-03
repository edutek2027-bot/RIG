// RIG service worker: always ask the network first (bypassing the browser's HTTP cache),
// fall back to the last good copy when offline or when the server answers with an error.
const CACHE = 'rig-v2';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const sameOrigin = url.origin === self.location.origin;
  const isFont = /fonts\.(googleapis|gstatic)\.com$/.test(url.hostname);
  if (!sameOrigin && !isFont) return; // never touch API calls (Supabase, lookups)
  const key = req.mode === 'navigate' ? './index.html' : req;
  const fromCache = () => caches.match(key).then((hit) => hit || caches.match('./index.html'));
  const net = sameOrigin ? fetch(req.url, { cache: 'no-cache', credentials: 'same-origin' }) : fetch(req);
  e.respondWith(
    net
      .then((res) => {
        if (!res.ok) return fromCache().then((hit) => hit || res);
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(key, copy));
        return res;
      })
      .catch(() => fromCache().then((hit) => hit || Response.error())),
  );
});
