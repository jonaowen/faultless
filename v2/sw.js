/* Faultless French v2 Service Worker — enables standalone PWA install & fast audio caching */
const CACHE_SHELL = "ff-v2-shell-2";
const CACHE_AUDIO = "ff-v2-audio-1";
const CORE = ["./", "./index.html", "./style.css", "./app.js", "./manifest.webmanifest", "./course/manifest.json"];

self.addEventListener("install", e => {
  e.waitUntil(
    caches.open(CACHE_SHELL).then(c => c.addAll(CORE)).catch(() => {}).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k.startsWith("ff-v2-") && k !== CACHE_SHELL && k !== CACHE_AUDIO).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const u = new URL(req.url);
  if (u.origin !== location.origin) return;

  // Cache-first for immutable hashed MP3 audio clips inside /v2/audio/
  if (u.pathname.includes("/v2/audio/")) {
    e.respondWith(
      caches.open(CACHE_AUDIO).then(c => c.match(req).then(hit => hit || fetch(req).then(r => {
        if (r && r.ok) c.put(req, r.clone());
        return r;
      })))
    );
    return;
  }

  // Network-first with cache fallback for HTML, JS, CSS, course JSON
  e.respondWith(
    fetch(req).then(r => {
      if (r && r.ok && u.pathname.includes("/v2/")) {
        const cp = r.clone();
        caches.open(CACHE_SHELL).then(c => c.put(req, cp)).catch(() => {});
      }
      return r;
    }).catch(() => caches.match(req).then(hit => hit || caches.match("./index.html")))
  );
});
