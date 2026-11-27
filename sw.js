self.addEventListener("install", event => { self.skipWaiting(); });
self.addEventListener("activate", event => { event.waitUntil(self.clients.claim()); });
// Service worker پایه نصب PWA است. Push notifications بعداً با VAPID و سرور Push تکمیل می‌شود.
