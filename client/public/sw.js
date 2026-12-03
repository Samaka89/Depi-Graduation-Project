const CACHE = "gaya-loop-v2";

self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
  );
  self.clients.claim();
});

self.addEventListener("fetch", (e) => {
  const { request } = e;
  if (request.method !== "GET" || request.url.includes("/api/")) return;
  if (request.mode === "navigate" || request.destination === "document") {
    e.respondWith(
      fetch(new Request(request, { cache: "no-store" })).catch(() => caches.match("/index.html"))
    );
    return;
  }
});
