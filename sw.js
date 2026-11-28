// Lightweight PWA Service Worker for Isometric Tehran: Arcade
const CACHE = "isometric-tehran-v1";
self.addEventListener("install", () => { self.skipWaiting(); });
self.addEventListener("activate", (e) => { e.waitUntil(self.clients.claim()); });
self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET" || !req.url.startsWith(self.location.origin)) return;
  // Network-first for HTML/JSON so updates arrive immediately, cache fallback when offline
  if (req.mode === "navigate" || req.url.endsWith(".json")) {
    e.respondWith(
      fetch(req).then((res) => {
        if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); }
        return res;
      }).catch(() => caches.match(req))
    );
  }
});
