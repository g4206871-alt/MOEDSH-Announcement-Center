'use strict';

const CACHE = 'didban-shell-v14';
const SHELL = [
  './',
  './index.html',
  './didban-app.js',
  './didban-enhance.js',
  './didban-intro.js',
  './manifest.json',
  './auth-callback.html',
  './icon.svg',
  './icon-192.png',
  './icon-512.png',
  './logo-192.png',
  './logo-512.png',
  './moedsh-logo.webp',
  './z208-studio-logo.webp',
  './z208-studio-logo.svg',
  './honeycomb.html',
  './hemis.html',
  './intelligence.html'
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

  event.respondWith(
    fetch(request).then(async response => {
      if (response && response.ok && response.type === 'basic') {
        const copy = response.clone();
        await caches.open(CACHE).then(cache => cache.put(request, copy));
      }
      return response;
    }).catch(() => caches.match(request).then(cached => cached || caches.match('./index.html')))
  );
});

self.addEventListener('push', event => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch (_) {
    data = { body: event.data?.text() || 'یک پیام تازه در دیدبان' };
  }

  const title = String(data.title || 'دیدبان | پیام تازه').slice(0, 100);
  const body = String(data.body || 'یک اطلاعیه تازه منتشر شد').slice(0, 300);
  const options = {
    body,
    icon: './logo-192.png',
    badge: './icon-192.png',
    data: { url: data.url || './' },
    tag: 'didban-announcement',
    renotify: false
  };
  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener('notificationclick', event => {
  event.notification.close();

  let candidate;
  try {
    candidate = new URL(event.notification.data?.url || './', self.registration.scope);
  } catch (_) {
    candidate = new URL(self.registration.scope);
  }

  const scope = new URL(self.registration.scope);
  const withinScope = candidate.origin === scope.origin &&
    candidate.pathname.startsWith(scope.pathname);
  const target = withinScope ? candidate.href : scope.href;

  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
      for (const client of list) {
        if (client.url === target && 'focus' in client) return client.focus();
      }
      return clients.openWindow ? clients.openWindow(target) : undefined;
    })
  );
});
