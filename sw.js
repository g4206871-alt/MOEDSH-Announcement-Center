'use strict';

const CACHE = 'didban-shell-v45';
const SHELL = [
  './',
  './index.html',
  './library.html',
  './didban-app.js',
  './didban-glass.css',
  './config.js',
  './didban-enhance.js',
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
  './yadgar.js'
];

const SHELL_PATHS = new Set(SHELL.map(path => new URL(path, self.location.href).pathname));

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE).then(cache => cache.addAll(SHELL))
  );
  self.skipWaiting();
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
  if (url.origin !== self.location.origin || !SHELL_PATHS.has(url.pathname)) return;

  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const cached = await cache.match(request);
    const network = fetch(request).then(async response => {
      if (response && response.ok && response.type === "basic") await cache.put(request, response.clone());
      return response;
    }).catch(() => null);
    if (cached) { event.waitUntil(network); return cached; }
    return (await network) || await cache.match("./index.html");
  })());
});
