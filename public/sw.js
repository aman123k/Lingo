const VERSION = "lingo-v2";
const STATIC_CACHE = `${VERSION}-static`;
const MAX_STATIC_ENTRIES = 150;

const PRECACHE_URLS = [
  "/offline.html",
  "/icons/icon-192.png",
  "/icons/icon-512.png",
  "/icons/apple-touch-icon.png",
  "/Images/logo-blue.svg",
  "/Images/logo-white.svg",
  "/Images/logo-black.svg",
];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(STATIC_CACHE).then((cache) => cache.addAll(PRECACHE_URLS)));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        // Only Lingo's own old caches: the natural voice download is stored in other ones.
        Promise.all(
          keys
            .filter((k) => k.startsWith("lingo-") && k !== STATIC_CACHE)
            .map((k) => caches.delete(k))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener("message", (event) => {
  if (event.data && event.data.type === "SKIP_WAITING") {
    self.skipWaiting();
  }
});

const isStaticAsset = (pathname) =>
  pathname.startsWith("/_next/static/") ||
  pathname.startsWith("/icons/") ||
  pathname.startsWith("/Images/") ||
  pathname.startsWith("/screenshots/") ||
  /\.(?:woff2?|ttf|otf|png|jpe?g|webp|svg|ico)$/i.test(pathname);

const trimCache = async (cacheName, maxEntries) => {
  const cache = await caches.open(cacheName);
  const keys = await cache.keys();
  if (keys.length <= maxEntries) return;
  const excess = keys.length - maxEntries;
  for (let i = 0; i < excess; i++) {
    await cache.delete(keys[i]);
  }
};

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);

  // Never cache cross-origin requests (API origin, Google, GitHub)
  if (url.origin !== self.location.origin) return;

  // Never cache API or OAuth callback routes
  if (url.pathname.startsWith("/api/") || url.pathname === "/callback") return;

  // Navigation requests: network-first, fallback to cache, then /offline.html
  if (request.mode === "navigate") {
    const shouldCacheNav = url.search === "" || url.search === "?source=pwa";
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (
            shouldCacheNav &&
            response &&
            response.ok &&
            !response.redirected &&
            response.type === "basic" &&
            !response.headers.has("Set-Cookie")
          ) {
            const copy = response.clone();
            caches.open(STATIC_CACHE).then((c) => c.put(request, copy));
          }
          return response;
        })
        .catch(async () => {
          const cached = await caches.match(request);
          if (cached) return cached;
          return caches.match("/offline.html");
        })
    );
    return;
  }

  // Same-origin static assets: cache-first with LRU limit (~150 entries)
  if (isStaticAsset(url.pathname)) {
    event.respondWith(
      caches.match(request).then(async (cached) => {
        if (cached) return cached;
        const response = await fetch(request);
        if (response && response.ok && !response.headers.has("Set-Cookie")) {
          const cache = await caches.open(STATIC_CACHE);
          await cache.put(request, response.clone());
          await trimCache(STATIC_CACHE, MAX_STATIC_ENTRIES);
        }
        return response;
      })
    );
  }
});
