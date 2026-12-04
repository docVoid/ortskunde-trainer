import type { StyleSpecification } from "maplibre-gl";

export const BASEMAP_STYLE = "https://sgx.geodatenzentrum.de/gdz_basemapde_vektor/styles/bm_web_col.json";
export const OFFLINE_STYLE = "/offline-map/style.json";
export const OFFLINE_FILES = "/offline-map/files.json";
export const OFFLINE_CACHE = "offline-map";

export type MapSourceKind = "basemap" | "offline";

export function attribution(kind: MapSourceKind): string {
  const year = new Date().getFullYear();
  const osm = '© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap-Mitwirkende</a> (ODbL)';
  if (kind === "basemap") {
    return (
      `© GeoBasis-DE / <a href="https://www.bkg.bund.de" target="_blank" rel="noopener">BKG</a> (${year}) ` +
      '<a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a>, ' +
      `Darstellung verändert (Beschriftungen teils ausgeblendet) · Hervorhebungen: ${osm}`
    );
  }
  return `Offline-Karte: ${osm}, aufbereitet mit <a href="https://protomaps.com" target="_blank" rel="noopener">Protomaps</a>`;
}

async function offlineStyle(): Promise<StyleSpecification | null> {
  try {
    const r = await fetch(OFFLINE_STYLE);
    if (!r.ok) return null;
    const text = await r.text();
    return JSON.parse(text.replaceAll('"/offline-map/', `"${location.origin}/offline-map/`)) as StyleSpecification;
  } catch {
    return null;
  }
}

export async function mapSource(forceOffline = false): Promise<{ kind: MapSourceKind; style: string | StyleSpecification } | null> {
  const online = typeof navigator === "undefined" || navigator.onLine;
  if (online && !forceOffline) return { kind: "basemap", style: BASEMAP_STYLE };
  const style = await offlineStyle();
  return style ? { kind: "offline", style } : null;
}

export async function saveOfflineMap(progress: (share: number) => void): Promise<number> {
  const { files } = (await (await fetch(OFFLINE_FILES)).json()) as { files: string[] };
  const cache = await caches.open(OFFLINE_CACHE);
  let done = 0;
  let i = 0;
  const worker = async () => {
    while (i < files.length) {
      const url = files[i++];
      if (!(await cache.match(url))) {
        const r = await fetch(url);
        if (r.ok) await cache.put(url, r);
      }
      progress(++done / files.length);
    }
  };
  await Promise.all([worker(), worker(), worker(), worker()]);
  return files.length;
}

export async function offlineMapStatus(): Promise<{ saved: number; total: number } | null> {
  try {
    if (typeof caches === "undefined") return null;
    const r = await fetch(OFFLINE_FILES);
    if (!r.ok) return null;
    const { files } = (await r.json()) as { files: string[] };
    const cache = await caches.open(OFFLINE_CACHE);
    const keys = new Set((await cache.keys()).map((k) => new URL(k.url).pathname));
    return { saved: files.filter((d) => keys.has(d)).length, total: files.length };
  } catch {
    return null;
  }
}
