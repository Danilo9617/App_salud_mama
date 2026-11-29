const CACHE_NAME = 'salud-familia-shell-v2';
const CORE_ASSETS = [
  '/',
  '/index.html',
  '/manifest.json',
  '/app-icon-192.png',
  '/app-icon-512.png',
  '/favicon.svg'
];

// Extrae de index.html todos los bundles generados por Vite (/assets/*.js, /assets/*.css)
async function precacheAppShell(cache) {
  await cache.addAll(CORE_ASSETS);
  try {
    const res = await fetch('/index.html', { cache: 'no-store' });
    if (!res.ok) return;
    const html = await res.text();
    const assetMatches = [...html.matchAll(/(?:src|href)=["'](\/assets\/[^"']+)["']/g)].map(
      (m) => m[1]
    );
    const uniqueAssets = [...new Set(assetMatches)];
    if (uniqueAssets.length > 0) {
      await cache.addAll(uniqueAssets);
    }
  } catch {
    // Si falla en instalación, se cachearán bajo demanda en el primer fetch
  }
}

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => precacheAppShell(cache)));
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key !== CACHE_NAME)
          .map((oldKey) => caches.delete(oldKey))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);

  // Nunca cachear llamadas dinámicas a Google Apps Script
  if (
    url.hostname.includes('script.google.com') ||
    url.hostname.includes('googleusercontent.com')
  ) {
    return;
  }

  // Navegación SPA: red primero, respaldo a /index.html cacheado si no hay señal
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response && response.status === 200) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put('/index.html', copy));
          }
          return response;
        })
        .catch(() => caches.match('/index.html'))
    );
    return;
  }

  // Assets estáticos locales (JS, CSS, fuentes, íconos): caché primero + actualización en segundo plano
  if (url.origin === self.location.origin) {
    event.respondWith(
      caches.match(request).then((cached) => {
        const networkFetch = fetch(request)
          .then((response) => {
            if (response && response.status === 200) {
              const copy = response.clone();
              caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
            }
            return response;
          })
          .catch(() => cached);

        return cached || networkFetch;
      })
    );
  }
});