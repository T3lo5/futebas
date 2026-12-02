const CACHE = "futebas-shell-v2";
const BASE = new URL(self.registration.scope).pathname.replace(/\/$/, "");
const p = (s) => `${BASE}${s}`;
const SHELL = [p("/"), p("/index.html"), p("/favicon.svg"), p("/icons.svg"), p("/manifest.webmanifest"), p("/icons/icon-192.png"), p("/icons/icon-512.png"), p("/icons/icon-maskable-512.png")];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith(`${BASE}/api`) || url.pathname.startsWith(`${BASE}/supabase`)) return;

  if (req.mode === "navigate") {
    event.respondWith(fetch(req).catch(() => caches.match(p("/index.html"))));
    return;
  }
  event.respondWith(
    caches.match(req).then((cached) => cached || fetch(req).then((res) => {
      const copy = res.clone();
      caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => {});
      return res;
    }).catch(() => cached)),
  );
});
