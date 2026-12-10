const C = 'vs-v1', A = ['./', './index.html', './css/style.css', './js/config.js', './js/app.js', './manifest.json', './icon.svg'];
self.addEventListener('install', e => { e.waitUntil(caches.open(C).then(c => c.addAll(A))); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== C).map(x => caches.delete(x))))); self.clients.claim(); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return; // GAS, font, Maps, iframe: langsung ke jaringan
  e.respondWith(caches.match(e.request).then(m => {
    const f = fetch(e.request).then(r => { const cp = r.clone(); caches.open(C).then(c => c.put(e.request, cp)); return r; }).catch(() => m);
    return m || f; // cache dulu (instan), perbarui di latar belakang
  }));
});
