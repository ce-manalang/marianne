// Deliberately caches nothing, so the app never shows an old version of a day.
// Phase 4 adds push notifications here.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));
