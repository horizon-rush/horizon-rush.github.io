  const CACHE_VERSION = "horizon-v2.0";
const CORE_ASSETS = [
  "./",
  "./index.html",
  "./style.css",
  "./app.js",
  "./manifest.json",
  "./impressum.html",
  "./datenschutz.html"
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

  // Supabase-API & Echtzeitverkehr niemals cachen (Online/Offline & Ranglisten bleiben echt)
  if (url.hostname.endsWith("supabase.co")) return;

  const isSameOrigin = url.origin === self.location.origin;
  const isSupabaseSdk =
    url.hostname === "cdn.jsdelivr.net" &&
    url.pathname.includes("@supabase/supabase-js");

  if (!isSameOrigin && !isSupabaseSdk) return;

  // Eigene Dateien immer frisch vom Server anfragen (umgeht HTTP-Cache von GitHub Pages)
  const networkFetch = isSameOrigin
    ? fetch(req.url, { cache: "no-cache", credentials: "same-origin" })
    : fetch(req);

  event.respondWith(
    networkFetch
      .then((res) => {
        if (res && res.status === 200) {
          const copy = res.clone();
          const cacheKey = isSameOrigin ? `${url.origin}${url.pathname}` : req;
          caches.open(CACHE_VERSION)
            .then((cache) => cache.put(cacheKey, copy))
            .catch(() => {});
        }
        return res;
      })
      .catch(async () => {
        const cached = await caches.match(req, { ignoreSearch: isSameOrigin });
        if (cached) return cached;
        if (req.mode === "navigate") {
          return caches.match("./index.html");
        }
        return new Response("", { status: 503, statusText: "Offline" });
      })
  );
});
