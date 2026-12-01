/**
 * sw.js — Service Worker for Revenant Rx.
 * Cache-first strategy. Versioned cache; on install precaches all static assets.
 * On fetch, serves from cache with network fallback for the shell.
 */

const CACHE_NAME = 'rv-v2';

const PRECACHE_URLS = [
  './',
  './index.html',
  './manifest.json',
  './styles/app.css',
  './styles/print.css',
  './src/main.js',
  './src/form.js',
  './src/storage.js',
  './src/encoder.js',
  './src/decoder.js',
  './src/qr.js',
  './src/card.js',
  './src/vendor/qrcode-generator.js',
  './icons/icon-192.png',
  './icons/icon-512.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      // cache: 'reload' bypasses the HTTP cache so a new version never precaches stale files.
      return cache.addAll(PRECACHE_URLS.map((url) => new Request(url, { cache: 'reload' })));
    })
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  event.respondWith(
    caches.match(event.request).then((cached) => {
      if (cached) return cached;
      return fetch(event.request).then((response) => {
        // Cache successful GET responses for same-origin assets
        if (
          response.ok &&
          event.request.method === 'GET' &&
          new URL(event.request.url).origin === self.location.origin
        ) {
          const clone = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
        }
        return response;
      }).catch(() => {
        // Network unavailable and no cache — return a minimal offline page for navigation
        if (event.request.mode === 'navigate') {
          return caches.match('./index.html');
        }
        return new Response('Offline', { status: 503 });
      });
    })
  );
});
