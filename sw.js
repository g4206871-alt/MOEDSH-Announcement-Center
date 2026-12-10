const CACHE = "didban-shell-v8";
const SHELL = ["./", "./index.html", "./manifest.json", "./auth-callback.html", "./icon.svg", "./logo-192.png", "./logo-512.png", "./honeycomb.html"];
self.addEventListener("install", event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(SHELL)));
  self.skipWaiting();
});
self.addEventListener("activate", event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))));
  self.clients.claim();
});
self.addEventListener("fetch", event => {
  const u = new URL(event.request.url);
  if (event.request.method !== "GET" || u.origin !== self.location.origin) return;
  event.respondWith(fetch(event.request).then(response => {
    const copy = response.clone();
    caches.open(CACHE).then(cache => cache.put(event.request, copy));
    return response;
  }).catch(() => caches.match(event.request)));
});

self.addEventListener("push", event => {
  let data = {};
  try { data = event.data ? event.data.json() : {}; } catch (_) { data = { body: event.data?.text() || "یک پیام تازه در دیدبان" }; }
  const title = data.title || "دیدبان | پیام تازه";
  const options = { body: data.body || "یک اطلاعیه تازه منتشر شد", icon: "./logo-192.png", badge: "./icon-192.png", data: { url: data.url || "./" }, vibrate: [120, 60, 120], tag: "didban-announcement", renotify: true };
  event.waitUntil(self.registration.showNotification(title, options));
});
self.addEventListener("notificationclick", event => {
  event.notification.close();
  const target = new URL(event.notification.data?.url || "./", self.location.origin).href;
  event.waitUntil(clients.matchAll({ type: "window", includeUncontrolled: true }).then(list => {
    for (const client of list) if (client.url === target && "focus" in client) return client.focus();
    return clients.openWindow ? clients.openWindow(target) : undefined;
  }));
});
