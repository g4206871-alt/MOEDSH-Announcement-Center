'use strict';

const CACHE = 'didban-shell-v56';
const SHELL = [
  './',
  './index.html',
  './library.html',
  './didban-app.js',
  './didban-glass.css',
  './didban-unified-glass.css',
  './didban-typography.css',
  './config.js',
  './didban-enhance.js',
  './didban-quick-cards.js',
  './manifest.json',
  './didban-app-icon.svg',
  './auth-callback.html',
  './icon-192.png',
  './icon-512.png',
  './logo-192.png',
  './logo-512.png',
  './moedsh-logo.webp',
  './z208-studio-logo.webp',
  './honeycomb.html',
  './hemis.html',
  './yadgar.html',
  './yadgar.css',
  './yadgar.js',
  './yadgar-feature.css',
  './yadgar-feature.js'
];

const SHELL_PATHS = new Set(SHELL.map(path => new URL(path, self.location.href).pathname));

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await Promise.allSettled(SHELL.map(path => cache.add(path)));
    await self.skipWaiting();
  })());
});

self.addEventListener('message', event => {
  if (event.data === 'SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(key => key.startsWith('didban-shell-') && key !== CACHE)
        .map(key => caches.delete(key)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  const isShellAsset = SHELL_PATHS.has(url.pathname);
  const isNavigation = request.mode === 'navigate';
  if (!isShellAsset && !isNavigation) return;

  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    try {
      // Always ask GitHub Pages for the newest page/assets first.
      // If the connection is unavailable, keep the last working copy.
      const fresh = await fetch(request, { cache: 'no-store' });
      if (fresh && fresh.ok && fresh.type === 'basic' && isShellAsset) {
        await cache.put(request, fresh.clone());
      }
      return fresh;
    } catch (_) {
      return (await cache.match(request)) ||
        (isNavigation ? await cache.match('./index.html') : Response.error());
    }
  })());
});
