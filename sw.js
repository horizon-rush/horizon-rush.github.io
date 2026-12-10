const CACHE_VERSION = "horizon-v"2.2.4";
const CORE_ASSETS = [
  "./",
  "./index.html",
  "./style.css",
  "./supabase.min.js",
  "./app.js",
  "./manifest.json",
  "./impressum.html",
  "./datenschutz.html",
  "./img/favicon.ico",
  "./img/favicon-16x16.png",
  "./img/favicon-32x32.png",
  "./img/apple-touch-icon.png",
  "./img/android-chrome-192x192.png",
  "./img/android-chrome-512x512.png",
  "./img/android-chrome-512x512-maskable.png"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_VERSION)
      .then((cache) =>
        Promise.all(
          CORE_ASSETS.map((asset) =>
            fetch(asset, { cache: "no-cache", credentials: "same-origin" })
              .then((res) => {
                if (res && res.status === 200) {
                  return cache.put(asset, res);
                }
              })
              .catch(() => {})
          )
        )
      )
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key !== CACHE_VERSION)
            .map((key) => caches.delete(key))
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

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;

  const url = new URL(req.url);

  // Supabase-API & Echtzeitverkehr niemals cachen
  if (url.hostname.endsWith("supabase.co")) return;
  if (url.origin !== self.location.origin) return;
  if (url.pathname.endsWith("/sw.js")) return;

  const cacheKey = `${url.origin}${url.pathname}`;

  // Stale-While-Revalidate: Sofort aus dem Cache starten, im Hintergrund frisch laden
  event.respondWith(
    caches.open(CACHE_VERSION).then(async (cache) => {
      const cached =
        (await cache.match(cacheKey)) ||
        (await cache.match(req, { ignoreSearch: true })) ||
        (req.mode === "navigate" ? await cache.match("./index.html") : null);

      const networkFetch = fetch(req.url, {
        cache: "no-cache",
        credentials: "same-origin"
      })
        .then((res) => {
          if (res && res.status === 200) {
            cache.put(cacheKey, res.clone()).catch(() => {});
          }
          return res;
        })
        .catch(() => null);

      if (cached) {
        event.waitUntil(networkFetch);
        return cached;
      }

      const fresh = await networkFetch;
      if (fresh) return fresh;
      return new Response("", { status: 503, statusText: "Offline" });
    })
  );
});
