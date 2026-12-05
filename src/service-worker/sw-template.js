const VERSION = "__VERSION__";
const APP_ROUTES = __APP_ROUTES__;
const STATIC_FILES = __STATIC_FILES__;
const APP_CACHE = `app-${VERSION}`;
const APP_CACHE_PREFIX = "app-";
const OFFLINE_MAP_CACHE = "offline-map";
const OFFLINE_MAP_PREFIX = "/offline-map/";
const NEXT_STATIC_PREFIX = "/_next/static/";
const API_PREFIX = "/api/";
const MAPLIBRE_PREFIX = "/maplibre/";
const HOME_ROUTE = "/";
const ASSET_IN_DOCUMENT = /\/_next\/static\/[^"'()\s\\?&]+/g;
const URL_IN_STYLESHEET = /url\(\s*["']?([^"')]+)["']?\s*\)/g;

async function assetsInDocument(response) {
  const text = await response.clone().text();
  return text.match(ASSET_IN_DOCUMENT) ?? [];
}

async function assetsInStylesheet(sheetPath) {
  const response = await fetch(sheetPath);
  if (!response.ok) return [];
  const text = await response.text();
  const base = new URL(sheetPath, self.location.origin);
  return [...text.matchAll(URL_IN_STYLESHEET)]
    .map((match) => new URL(match[1], base))
    .filter((url) => url.origin === self.location.origin && url.pathname.startsWith(NEXT_STATIC_PREFIX))
    .map((url) => url.pathname);
}

async function precacheRoutes(cache) {
  const assets = new Set();
  for (const route of APP_ROUTES) {
    const response = await fetch(route, { cache: "reload" });
    if (!response.ok) throw new Error(`Precache failed: ${route}`);
    for (const asset of await assetsInDocument(response)) assets.add(asset);
    await cache.put(route, response);
  }
  return assets;
}

async function precache() {
  const cache = await caches.open(APP_CACHE);
  await cache.addAll(STATIC_FILES);
  const assets = await precacheRoutes(cache);
  const stylesheets = [...assets].filter((asset) => asset.endsWith(".css"));
  for (const sheet of stylesheets) for (const asset of await assetsInStylesheet(sheet)) assets.add(asset);
  await cache.addAll([...assets]);
}

self.addEventListener("install", (event) => {
  event.waitUntil(precache().then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((names) => Promise.all(names.filter((n) => n.startsWith(APP_CACHE_PREFIX) && n !== APP_CACHE).map((n) => caches.delete(n))))
      .then(() => self.clients.claim()),
  );
});

async function rangeResponse(request, response) {
  const range = request.headers.get("range");
  if (!range) return response;
  const match = /bytes=(\d+)-(\d*)/.exec(range);
  if (!match) return response;
  const data = await response.arrayBuffer();
  const start = Number(match[1]);
  const end = match[2] ? Number(match[2]) : data.byteLength - 1;
  return new Response(data.slice(start, end + 1), {
    status: 206,
    headers: {
      "Content-Range": `bytes ${start}-${end}/${data.byteLength}`,
      "Content-Length": String(end - start + 1),
      "Content-Type": response.headers.get("Content-Type") || "application/octet-stream",
    },
  });
}

async function offlineMapResponse(request, url) {
  const cache = await caches.open(OFFLINE_MAP_CACHE);
  let full = await cache.match(url.pathname);
  if (!full) {
    const response = await fetch(url.pathname);
    if (!response.ok) return response;
    await cache.put(url.pathname, response.clone());
    full = response;
  }
  return rangeResponse(request, full.clone());
}

function routeOf(pathname) {
  return pathname.endsWith("/") ? pathname : `${pathname}/`;
}

async function navigationResponse(request, url) {
  try {
    return await fetch(request);
  } catch (error) {
    const cached = (await caches.match(routeOf(url.pathname), { ignoreSearch: true })) || (await caches.match(HOME_ROUTE));
    if (cached) return cached;
    throw error;
  }
}

async function cacheFirst(request) {
  const cached = await caches.match(request, { ignoreSearch: true });
  if (cached) return cached;
  const response = await fetch(request);
  if (response.ok) {
    const cache = await caches.open(APP_CACHE);
    await cache.put(request, response.clone());
  }
  return response;
}

function isServerComponentRequest(request, url) {
  return request.headers.get("RSC") === "1" || url.searchParams.has("_rsc");
}

self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);
  if (event.request.method !== "GET" || url.origin !== self.location.origin) return;
  if (url.pathname.startsWith(API_PREFIX) || isServerComponentRequest(event.request, url)) return;
  if (url.pathname.startsWith(OFFLINE_MAP_PREFIX)) {
    event.respondWith(offlineMapResponse(event.request, url));
    return;
  }
  if (event.request.mode === "navigate") {
    event.respondWith(navigationResponse(event.request, url));
    return;
  }
  if (url.pathname.startsWith(NEXT_STATIC_PREFIX)) {
    event.respondWith(cacheFirst(event.request));
    return;
  }
  const ignoreSearch = url.pathname.startsWith(MAPLIBRE_PREFIX);
  event.respondWith(caches.match(event.request, { ignoreSearch }).then((cached) => cached || fetch(event.request)));
});
