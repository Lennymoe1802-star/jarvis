const CACHE = "jarvis-offline-v2";
const FILES = ["./", "./index.html", "./app.js", "./manifest.json", "./icons/jarvis-192.png", "./icons/jarvis-512.png"];
self.addEventListener("install", event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(FILES.map(f => new Request(f, { cache: "reload" })))).then(() => self.skipWaiting()));
});
self.addEventListener("activate", event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith("jarvis-") && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", event => {
  if (event.request.method !== "GET" || new URL(event.request.url).origin !== location.origin) return;
  event.respondWith(caches.open(CACHE).then(c => c.match(event.request, { ignoreSearch: true })).then(hit => hit ||
    fetch(event.request).catch(() => event.request.mode === "navigate" ? caches.match("./index.html") : Response.error())));
});
