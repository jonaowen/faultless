/* V2 only. A partial install must never replace the last usable release. */
const VERSION = "2026-12-12.v2.22";
const ROOT = self.registration.scope;
const prefix = "ff-v2-shell-" + new URL(ROOT).pathname + "-";
const CACHE = prefix + VERSION;
const absolute = path => new URL(path, ROOT).href;
const assets = new Set([
  "./", "shell.js?v=" + VERSION, "people.js?v=" + VERSION, "course/all.js?v=" + VERSION,
  "manifest.webmanifest", "../shell.css", "../things.js", "../listener/listener.js",
  "../brand/splash.css", "../brand/splash.js", "../brand/favicon.svg",
  "../fonts/atkinson-next-latin.woff2", "../fonts/fraunces-soft-latin.woff2",
  ...["teacher","learner"].flatMap(who=>["../audio/", "audio/"].map(base=>base+who+"/index.json?v="+VERSION))
].map(absolute));
self.addEventListener("install", e => e.waitUntil((async()=>{
  const cache = await caches.open(CACHE);
  // Reuse the requests just made by the installing page. Only the unversioned
  // HTML needs revalidation to avoid activating a mixture during a rollout.
  const doc = await fetch(ROOT, {cache:"no-cache"});
  if (!doc.ok || !(await doc.clone().text()).includes('const APP_VERSION="'+VERSION+'"')) throw Error("V2 rollout in progress");
  await cache.addAll([...assets].filter(url=>url!==ROOT).map(url=>new Request(url,{cache:"force-cache"})));
  await cache.put(ROOT, doc);
  await self.skipWaiting();
})()));
self.addEventListener("activate", e => e.waitUntil((async()=>{
  for(const name of await caches.keys()){
    if((name.startsWith(prefix) || /^ff-v2-shell-\d+$/.test(name)) && name!==CACHE) await caches.delete(name);
  }
  await self.clients.claim();
})()));
self.addEventListener("fetch", e => {
  const req=e.request;
  if(req.method!=="GET") return;
  const u=new URL(req.url);
  if(u.origin!==location.origin) return;
  const doc=req.mode==="navigate" && (u.pathname===new URL(ROOT).pathname || u.pathname===new URL("index.html",ROOT).pathname);
  if(!doc && !assets.has(u.href)) return;
  // Signed MP3s and the speech model are stored by the page and Vosk,
  // respectively. Never look up an asset in another app's cache.
  e.respondWith((async()=>{
    const cache=await caches.open(CACHE);
    if(doc && u.searchParams.has("v") && u.searchParams.get("v")!==VERSION){
      try{const response=await fetch(req,{cache:"reload"}); if(response.ok) return response;}catch{}
    }
    const hit=await cache.match(doc ? ROOT : req);
    if(hit) return hit;
    return fetch(req);
  })());
});
