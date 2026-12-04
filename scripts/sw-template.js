const VERSION = "__VERSION__";
const FILES = __FILES__;
const APP = `app-${VERSION}`;
const OFFLINE_MAP_CACHE = "offline-map";

self.addEventListener("install", (e) => {
  e.waitUntil(
    caches
      .open(APP)
      .then((c) => c.addAll(FILES))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((names) => Promise.all(names.filter((n) => n.startsWith("app-") && n !== APP).map((n) => caches.delete(n))))
      .then(() => self.clients.claim()),
  );
});

async function region(requestBody, answer) {
  const range = requestBody.headers.get("range");
  if (!range) return answer;
  const m = /bytes=(\d+)-(\d*)/.exec(range);
  if (!m) return answer;
  const data = await answer.arrayBuffer();
  const start = Number(m[1]);
  const end = m[2] ? Number(m[2]) : data.byteLength - 1;
  return new Response(data.slice(start, end + 1), {
    status: 206,
    headers: {
      "Content-Range": `bytes ${start}-${end}/${data.byteLength}`,
      "Content-Length": String(end - start + 1),
      "Content-Type": answer.headers.get("Content-Type") || "application/octet-stream",
    },
  });
}

self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== self.location.origin) return;

  if (url.pathname.startsWith("/offline-map/")) {
    e.respondWith(
      (async () => {
        const cache = await caches.open(OFFLINE_MAP_CACHE);
        let full = await cache.match(url.pathname);
        if (!full) {
          const r = await fetch(url.pathname);
          if (!r.ok) return r;
          await cache.put(url.pathname, r.clone());
          full = r;
        }
        return region(e.request, full.clone());
      })(),
    );
    return;
  }

  if (e.request.mode === "navigate") {
    e.respondWith(
      fetch(e.request).catch(async () => {
        const path = url.pathname.endsWith("/") ? url.pathname : url.pathname + "/";
        return (
          (await caches.match(path + "index.html", { ignoreSearch: true })) ||
          (await caches.match(path, { ignoreSearch: true })) ||
          (await caches.match("/index.html"))
        );
      }),
    );
    return;
  }

  e.respondWith(caches.match(e.request, { ignoreSearch: url.pathname.startsWith("/maplibre/") }).then((r) => r || fetch(e.request)));
});
