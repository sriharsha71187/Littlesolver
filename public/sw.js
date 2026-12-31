// Figurd service worker: keeps the app shell and game pictures on the device so the
// app opens fast and still opens with a weak connection. Pages are network-first.
const CACHE = "littlesolver-v4";
const SHELL = ["/play", "/play/games", "/play/science", "/offline.html"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", (e) => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== location.origin || url.pathname.startsWith("/api/")) return;
  // Pictures and built files never change under the same name: serve from cache first.
  if (url.pathname.startsWith("/exhibits/") || url.pathname.startsWith("/labs/") || url.pathname.startsWith("/_next/static/")) {
    // Only whole, successful responses are kept. If the network drops (or the page closes mid-load),
    // answer with a plain failure instead of letting the worker throw.
    e.respondWith(caches.match(req).then((hit) => hit || fetch(req).then((res) => {
      if (res.ok && res.type === "basic") { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => {}); }
      return res;
    })).catch(() => new Response("", { status: 504, statusText: "Offline" })));
    return;
  }
  if (req.mode === "navigate") {
    e.respondWith(fetch(req).then((res) => { if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => {}); } return res; })
      .catch(() => caches.match(req).then((hit) => hit || caches.match("/offline.html"))));
  }
});
