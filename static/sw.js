/* Offline support. build.py fills in the version and the file list. */
const CACHE = "mythos-__VERSION__", FILES = __FILES__;
const ROOT = new URL("./", self.location).href;
self.addEventListener("install", (e) => e.waitUntil(caches.open(CACHE).then(async (c) => {
  for (let i = 0; i < FILES.length; i += 12) await Promise.all(FILES.slice(i, i + 12).map(async (f) => {
    const r = await fetch(ROOT + f, { cache: "no-cache" });
    if (!r.ok) throw new Error(f);
    await c.put(ROOT + f, await plain(r));
  }));
  await self.skipWaiting();
})));
self.addEventListener("activate", (e) => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith("mythos-") && k !== CACHE) await caches.delete(k);
  await self.clients.claim();
})()));
/* A browser refuses a stored page that came from a redirect, so keep only its content. */
const plain = async (r) => r.redirected ? new Response(await r.blob(), { status: 200, headers: { "Content-Type": r.headers.get("Content-Type") || "text/html" } }) : r;
async function saved(url) {
  const c = await caches.open(CACHE), u = url.origin + url.pathname;
  for (const k of [u, u + "index.html", u + ".html", u + "/index.html", u.replace("/img/", "/img/s/")]) { const r = await c.match(k); if (r) return r; }
}
self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || !url.href.startsWith(ROOT)) return;
  const still = /\/(img|fonts|sound)\//.test(url.pathname);
  e.respondWith((async () => {
    const c = await caches.open(CACHE), key = url.origin + url.pathname;
    if (still) { const hit = await c.match(key); if (hit) return hit; }
    try {
      const r = await fetch(e.request);
      if (still && r.ok && r.status === 200) c.put(key, r.clone());
      return r;
    } catch (err) {
      const hit = await saved(url);
      if (hit) return hit;
      throw err;
    }
  })());
});
