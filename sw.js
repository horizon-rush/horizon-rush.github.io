const CACHE_VERSION = "horizon-v3.0";
const NETWORK_TIMEOUT_MS = 2500;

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
  "./img/android-chrome-512x512.png"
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
  if (url.origin !== self.location.origin) return;

  const cacheKey = `${url.origin}${url.pathname}`;

  // Icons & Bilder sofort aus dem Cache liefern und im Hintergrund aktualisieren
  if (url.pathname.includes("/img/")) {
    event.respondWith(
      caches.open(CACHE_VERSION).then(async (cache) => {
        const cached = await cache.match(cacheKey);
        const networkUpdate = fetch(req.url, { cache: "no-cache", credentials: "same-origin" })
          .then((res) => {
            if (res && res.status === 200) {
              cache.put(cacheKey, res.clone()).catch(() => {});
            }
            return res;
          })
          .catch(() => cached);

        if (cached) {
          event.waitUntil(networkUpdate.catch(() => {}));
          return cached;
        }
        return networkUpdate;
      })
    );
    return;
  }

  // Spiel-Dateien: Frisch vom Server, aber nach max. 2,5 s sofort aus dem Offline-Cache
  const fetchAndUpdate = fetch(req.url, {
    cache: "no-cache",
    credentials: "same-origin"
  }).then((res) => {
    if (res && res.status === 200) {
      const copy = res.clone();
      caches.open(CACHE_VERSION)
        .then((cache) => cache.put(cacheKey, copy))
        .catch(() => {});
    }
    return res;
  });

  event.respondWith(
    (async () => {
      const cached =
        (await caches.match(cacheKey)) ||
        (await caches.match(req, { ignoreSearch: true })) ||
        (req.mode === "navigate" ? await caches.match("./index.html") : null);

      if (!cached) {
        try {
          return await fetchAndUpdate;
        } catch (_) {
          return new Response("", { status: 503, statusText: "Offline" });
        }
      }

      event.waitUntil(fetchAndUpdate.catch(() => {}));

      return new Promise((resolve) => {
        let settled = false;
        const done = (response) => {
          if (settled) return;
          settled = true;
          clearTimeout(timer);
          resolve(response);
        };

        const timer = setTimeout(() => done(cached), NETWORK_TIMEOUT_MS);

        fetchAndUpdate
          .then((res) => done(res && res.ok ? res : cached))
          .catch(() => done(cached));
      });
    })()
  );
});
