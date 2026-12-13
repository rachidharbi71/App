/* LogBuch: nur die statische App-Oberfläche zwischenspeichern.
   Keine Google-Apps-Script-Antworten, Schülerdaten oder PDF-Berichte speichern. */
const CACHE_NAME = 'logbuch-app-131226-16-37';
const APP_DATEIEN = [
  './index.html',
  './manifest.webmanifest',
  './apple-touch-icon-180.png',
  './apple-touch-icon-167.png',
  './apple-touch-icon-152.png',
  './logbuch-icon-192.png',
  './logbuch-icon-512.png'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(APP_DATEIEN))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(namen => Promise.all(
        namen.filter(name => name.startsWith('logbuch-app-') && name !== CACHE_NAME)
          .map(name => caches.delete(name))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const anfrage = event.request;
  if (anfrage.method !== 'GET') return;

  const url = new URL(anfrage.url);
  if (url.origin !== self.location.origin) return;

  if (anfrage.mode === 'navigate') {
    event.respondWith(
      fetch(anfrage)
        .then(antwort => {
          const typ = antwort.headers.get('content-type') || '';
          if (antwort.ok && typ.includes('text/html')) {
            const kopie = antwort.clone();
            event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.put('./index.html', kopie)));
          }
          return antwort;
        })
        .catch(() => caches.match('./index.html'))
    );
    return;
  }

  const istAppDatei = APP_DATEIEN.some(datei =>
    url.href === new URL(datei, self.registration.scope).href
  );
  if (!istAppDatei) return;

  event.respondWith(
    caches.match(anfrage).then(gespeichert => gespeichert || fetch(anfrage))
  );
});
