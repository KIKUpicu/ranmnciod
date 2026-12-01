// Офлайн-кэш. При обновлении файлов поменяй номер версии.
const CACHE = "randomizer-v5";
const FILES = ["./", "./index.html", "./manifest.json", "./icon-192.png", "./icon-512.png", "./icon-maskable-512.png", "./apple-touch-icon.png"];

self.addEventListener("install", e => {
  // Каждый файл кэшируется отдельно: одна ошибка не ломает весь кэш
  e.waitUntil(
    caches.open(CACHE)
      .then(c => Promise.all(FILES.map(f => c.add(new Request(f, { cache: "reload" })).catch(() => {}))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", e => {
  e.waitUntil(
    caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Сначала из кэша (мгновенно и без интернета), в фоне — обновление из сети.
self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET" || !req.url.startsWith(self.location.origin)) return;
  const isPage = req.mode === "navigate";
  e.respondWith(
    caches.open(CACHE).then(async c => {
      const cached = isPage
        ? (await c.match(req, { ignoreSearch: true })) || (await c.match("./index.html")) || (await c.match("./"))
        : await c.match(req, { ignoreSearch: true });
      const net = fetch(req).then(r => {
        if (r && r.ok) c.put(isPage ? "./index.html" : req, r.clone());
        return r;
      }).catch(() => null);
      if (cached) { e.waitUntil(net); return cached; }
      const r = await net;
      return r || new Response("Нет сети и нет кэша. Открой приложение один раз с интернетом.",
        { status: 503, headers: { "Content-Type": "text/plain; charset=utf-8" } });
    })
  );
});
