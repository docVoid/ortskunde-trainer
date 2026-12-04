import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

const CACHE = path.resolve(".cache");
const USER_AGENT = "ortskunde-trainer/0.1 (lokales Lernskript)";
const OVERPASS_ATTEMPTS = 6;
const VALHALLA_ATTEMPTS = 3;

export const OVERPASS = ["https://overpass-api.de/api/interpreter"];
export const OSRM = "https://router.project-osrm.org";
const VALHALLA = "https://valhalla1.openstreetmap.de/route";

let lastRequest = 0;

async function throttle(ms) {
  const wait = lastRequest + ms - Date.now();
  if (wait > 0) await new Promise((r) => setTimeout(r, wait));
  lastRequest = Date.now();
}

async function cached(key, fetchData) {
  await mkdir(CACHE, { recursive: true });
  const file = path.join(CACHE, createHash("sha1").update(key).digest("hex") + ".json");
  try {
    return JSON.parse(await readFile(file, "utf8"));
  } catch {}
  const data = await fetchData();
  await writeFile(file, JSON.stringify(data));
  return data;
}

function isValidOverpassResponse(status, text) {
  if (!status || !text.trimStart().startsWith("{")) return false;
  const data = JSON.parse(text);
  return !data.remark || !/error|timed out|runtime/i.test(data.remark);
}

export function overpass(query) {
  return cached("overpass:" + query, async () => {
    for (let attempt = 0; attempt < OVERPASS_ATTEMPTS; attempt++) {
      await throttle(2000 + attempt * 15000);
      const r = await fetch(OVERPASS[attempt % OVERPASS.length], {
        method: "POST",
        headers: { "User-Agent": USER_AGENT, "Content-Type": "application/x-www-form-urlencoded" },
        body: "data=" + encodeURIComponent(query),
      });
      const text = await r.text();
      if (isValidOverpassResponse(r.ok, text)) return JSON.parse(text);
      console.warn(`Overpass ${r.status} (${text.slice(0, 80).replace(/\s+/g, " ")}), retrying …`);
    }
    throw new Error("Overpass unreachable");
  });
}

export function osrmRoute(a, b, startBearing, { alternatives = false } = {}) {
  const bearings = startBearing === undefined ? "" : `&bearings=${Math.round(startBearing)},45;`;
  const alternativesParam = alternatives ? "&alternatives=3" : "";
  const url = `${OSRM}/route/v1/driving/${a.join(",")};${b.join(",")}?steps=true&overview=full&geometries=geojson${bearings}${alternativesParam}`;
  return cached("osrm:" + url, async () => {
    await throttle(1500);
    const r = await fetch(url, { headers: { "User-Agent": USER_AGENT } });
    if (!r.ok) throw new Error(`OSRM ${r.status}`);
    return r.json();
  });
}

function valhallaOrigin(point, startBearing) {
  const direction = startBearing !== undefined ? { heading: Math.round(startBearing), heading_tolerance: 45 } : {};
  return { lon: point[0], lat: point[1], ...direction };
}

export function valhallaRoute(a, b, startBearing, { shortest = false, alternatives = 0, cost = "auto", options = null } = {}) {
  const requestBody = {
    locations: [valhallaOrigin(a, startBearing), { lon: b[0], lat: b[1] }],
    costing: cost,
    ...(shortest ? { costing_options: { auto: { shortest: true } } } : {}),
    ...(options ? { costing_options: { [cost]: options } } : {}),
    ...(alternatives ? { alternates: alternatives } : {}),
    directions_options: { language: "de-DE" },
  };
  const url = `${VALHALLA}?json=` + encodeURIComponent(JSON.stringify(requestBody));
  return cached("valhalla:" + url, async () => {
    for (let attempt = 0; attempt < VALHALLA_ATTEMPTS; attempt++) {
      await throttle(1500 + attempt * 5000);
      const r = await fetch(url, { headers: { "User-Agent": USER_AGENT } });
      if (r.ok) return r.json();
      if (r.status === 400) return { error: await r.text() };
    }
    throw new Error("Valhalla unreachable");
  });
}
