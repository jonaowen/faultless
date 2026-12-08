/* Faultless French v2 standalone service worker (scoped strictly to /faultless/v2/) */
const CACHE = "ff-v2-shell-3";
const SHELL = [
  "./",
  "index.html",
  "shell.js",
  "words.js",
  "version.json",
  "manifest.webmanifest",
  "../shell.css",
  "../people.js",
  "../things.js",
  "../listener/listener.js",
  "../brand/splash.css",
  "../brand/splash.js",
  "../brand/favicon.svg",
  "../brand/icon-192.png",
  "../brand/icon-512.png",
  "../fonts/atkinson-next-latin.woff2",
  "../fonts/fraunces-soft-latin.woff2",
];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL).catch(() => {})).then(() => self.skipWaiting()));
});

self.addEventListener("activate", e => {
  e.waitUntil(
    caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith("ff-v2-") && k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const u = new URL(req.url);
  if (u.origin !== location.origin) return;
  if (!u.pathname.includes("/v2/") && !u.pathname.includes("/audio/") && !u.pathname.includes("/listener/") && !u.pathname.includes("/fonts/") && !u.pathname.includes("/brand/")) return;
  if (u.pathname.endsWith("version.json")) {
    e.respondWith(fetch(req, { cache: "no-store" }).catch(() => caches.match(req)));
    return;
  }
  if (req.mode === "navigate" || u.pathname.endsWith("/index.html") || u.pathname.endsWith("/v2/")) {
    e.respondWith(
      fetch(req).then(r => { if (r.ok) caches.open(CACHE).then(c => c.put(req, r.clone())); return r; })
        .catch(() => caches.match(req))
    );
    return;
  }
  e.respondWith(
    caches.match(req).then(hit => hit || fetch(req).then(r => {
      if (r.ok && (u.pathname.includes("/audio/") || u.pathname.includes("/course/") || u.pathname.includes("/fonts/"))) {
        caches.open(CACHE).then(c => c.put(req, r.clone()));
      }
      return r;
    }))
  );
});
