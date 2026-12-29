/* MarkNice 本地版 Service Worker —— 离线缓存静态资源 */
const CACHE = "marknice-local-v2";
const CORE = ["./", "./index.html", "./favicon.svg", "./manifest.webmanifest", "./icon-192.png", "./icon-512.png"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE);
      await Promise.allSettled(CORE.map((url) => cache.add(url)));
      await self.skipWaiting();
    })()
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)));
      await self.clients.claim();
    })()
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // 页面导航：联网优先，保证更新后立即拿到新版本；断网时回退缓存
  if (req.mode === "navigate") {
    event.respondWith(
      (async () => {
        const cache = await caches.open(CACHE);
        try {
          const fresh = await fetch(req);
          if (fresh && fresh.ok) {
            await cache.put("./index.html", fresh.clone());
          }
          return fresh;
        } catch {
          const fallback = (await cache.match("./index.html")) || (await cache.match(req, {ignoreSearch: true}));
          if (fallback) return fallback;
          throw new Error("offline and no cached page");
        }
      })()
    );
    return;
  }

  // 静态资源：缓存优先，后台更新
  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE);
      const cached = await cache.match(req, {ignoreSearch: true});
      if (cached) {
        fetch(req)
          .then((res) => {
            if (res && res.ok) cache.put(req, res.clone());
          })
          .catch(() => {});
        return cached;
      }
      try {
        const res = await fetch(req);
        if (res && res.ok) cache.put(req, res.clone());
        return res;
      } catch (err) {
        const fallback = await cache.match("./index.html");
        if (fallback) return fallback;
        throw err;
      }
    })()
  );
});
