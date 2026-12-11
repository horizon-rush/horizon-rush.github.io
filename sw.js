const CACHE_VERSION = "horizon-v1.7.5";
const CORE_ASSETS = ["./","./index.html","./style.css","./supabase.min.js","./js/security.js","./js/perf.js","./app.js","./manifest.json","./impressum.html","./datenschutz.html","./img/favicon.ico","./img/favicon-16x16.png","./img/favicon-32x32.png","./img/apple-touch-icon.png","./img/android-chrome-192x192.png","./img/android-chrome-512x512.png","./img/android-chrome-512x512-maskable.png"];
self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE_VERSION).then((c) => Promise.all(CORE_ASSETS.map((a) => fetch(a, { cache: "no-cache", credentials: "same-origin" }).then((r) => { if (r && r.status === 200 && r.type === "basic") return c.put(a, r); }).catch(() => {})))).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE_VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("message", (e) => { if (e.data && e.data.type === "SKIP_WAITING") self.skipWaiting(); });
self.addEventListener("fetch", (e) => {
  const req = e.request; if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.hostname.endsWith("supabase.co") || url.origin !== self.location.origin || url.pathname.endsWith("/sw.js")) return;
  const key = url.origin + url.pathname;
  e.respondWith(caches.open(CACHE_VERSION).then(async (c) => {
    const cached = (await c.match(key)) || (await c.match(req, { ignoreSearch: true })) || (req.mode === "navigate" ? await c.match("./index.html") : null);
    const net = fetch(req.url, { cache: "no-cache", credentials: "same-origin" }).then((r) => { if (r && r.status === 200 && r.type === "basic") c.put(key, r.clone()).catch(() => {}); return r; }).catch(() => null);
    if (cached) { e.waitUntil(net); return cached; }
    return (await net) || new Response("", { status: 503, statusText: "Offline" });
  }));
});
