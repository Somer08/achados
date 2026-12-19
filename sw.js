const V = 'achados-v1';
const LEAFLET = 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min';
const SHELL = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', LEAFLET + '.js', LEAFLET + '.css'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(V).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // Mapa: tenta a internet; se estiver sem sinal, usa o que já foi visto antes
  if (url.hostname.endsWith('tile.openstreetmap.org')) {
    e.respondWith(
      fetch(req).then(r => { const c = r.clone(); caches.open(V).then(x => x.put(req, c)); return r; })
        .catch(() => caches.match(req))
    );
    return;
  }

  // Arquivos do app: usa o cache primeiro
  e.respondWith(
    caches.match(req).then(hit => hit || fetch(req).then(r => {
      if (r.ok && (url.origin === location.origin || url.hostname === 'cdnjs.cloudflare.com')) {
        const c = r.clone(); caches.open(V).then(x => x.put(req, c));
      }
      return r;
    })).catch(() => caches.match('./index.html'))
  );
});
