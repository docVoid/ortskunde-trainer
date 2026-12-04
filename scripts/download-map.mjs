import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { parseArgs } from "node:util";
import { FetchSource, PMTiles } from "pmtiles";
import { layers, namedFlavor } from "@protomaps/basemaps";
import { catalogBounds, padBounds } from "../src/lib/catalogBounds.ts";

const USER_AGENT = "ortskunde-trainer/0.1 (offline map extract)";
const TARGET_DIR = "public/offline-map";
const DEFAULT_CATALOG = "src/data/demo-catalog.json";
const PADDING_KM = 2;

async function requestedArea() {
  const { values } = parseArgs({ options: { catalog: { type: "string" }, bounds: { type: "string" }, label: { type: "string" } } });
  if (values.bounds) {
    const box = values.bounds.split(",").map(Number);
    if (box.length !== 4 || box.some(Number.isNaN)) throw new Error("--bounds expects west,south,east,north");
    return { box, label: values.label ?? values.bounds };
  }
  const catalog = JSON.parse(await readFile(values.catalog ?? DEFAULT_CATALOG, "utf8"));
  const box = catalogBounds(catalog);
  if (!box) throw new Error("The catalog contains no coordinates.");
  return { box: padBounds(box, PADDING_KM), label: values.label ?? catalog.name };
}

const area = await requestedArea();
const [west, south, east, north] = area.box;
const BOUNDS = { west, south, east, north };
console.log(`Area "${area.label}": ${area.box.map((v) => v.toFixed(4)).join(", ")}`);
await rm(TARGET_DIR, { recursive: true, force: true });
const MAXZOOM = 15;
const FONTS = ["Noto Sans Regular", "Noto Sans Medium", "Noto Sans Italic"];
const REGIONS = ["0-255", "256-511", "8192-8447"];
const ASSETS = "https://raw.githubusercontent.com/protomaps/basemaps-assets/main";

async function fetchData(url) {
  for (let v = 0; v < 4; v++) {
    const r = await fetch(url, { headers: { "User-Agent": USER_AGENT } });
    if (r.ok) return Buffer.from(await r.arrayBuffer());
    if (r.status === 404) return null;
    await new Promise((x) => setTimeout(x, 2000 * (v + 1)));
  }
  throw new Error(`Download failed: ${url}`);
}

function tile(lon, lat, z) {
  const n = 2 ** z;
  const x = Math.floor(((lon + 180) / 360) * n);
  const r = (lat * Math.PI) / 180;
  const y = Math.floor(((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2) * n);
  return [x, y];
}

const builds = JSON.parse((await fetchData("https://build-metadata.protomaps.dev/builds.json")).toString());
const build = builds.at(-1).key;
console.log(`Protomaps build ${build}`);
const pm = new PMTiles(new FetchSource(`https://build.protomaps.com/${build}`, new Headers({ "User-Agent": USER_AGENT })));

const tasks = [];
for (let z = 0; z <= MAXZOOM; z++) {
  const [x0, y0] = tile(BOUNDS.west, BOUNDS.north, z);
  const [x1, y1] = tile(BOUNDS.east, BOUNDS.south, z);
  for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) tasks.push([z, x, y]);
}
console.log(`${tasks.length} tiles`);

const list = [];
let bytes = 0;
let i = 0;
async function worker() {
  while (i < tasks.length) {
    const [z, x, y] = tasks[i++];
    const t = await pm.getZxy(z, x, y);
    if (!t?.data) continue;
    const file = path.join(TARGET_DIR, "tiles", String(z), String(x), `${y}.mvt`);
    await mkdir(path.dirname(file), { recursive: true });
    await writeFile(file, Buffer.from(t.data));
    list.push(`/offline-map/tiles/${z}/${x}/${y}.mvt`);
    bytes += t.data.byteLength;
    if (list.length % 100 === 0) console.log(`${list.length}/${tasks.length}`);
  }
}
await Promise.all([1, 2, 3, 4].map(worker));

for (const s of FONTS)
  for (const b of REGIONS) {
    const d = await fetchData(`${ASSETS}/fonts/${encodeURIComponent(s)}/${b}.pbf`);
    if (!d) continue;
    const file = path.join(TARGET_DIR, "fonts", s, `${b}.pbf`);
    await mkdir(path.dirname(file), { recursive: true });
    await writeFile(file, d);
    list.push(`/offline-map/fonts/${encodeURIComponent(s)}/${b}.pbf`);
  }
await mkdir(path.join(TARGET_DIR, "sprites"), { recursive: true });
for (const f of ["light.json", "light.png", "light@2x.json", "light@2x.png"]) {
  const d = await fetchData(`${ASSETS}/sprites/v4/${f}`);
  if (!d) throw new Error(`Missing sprites: ${f}`);
  await writeFile(path.join(TARGET_DIR, "sprites", f), d);
  list.push(`/offline-map/sprites/${f}`);
}

const style = {
  version: 8,
  glyphs: "/offline-map/fonts/{fontstack}/{range}.pbf",
  sprite: "/offline-map/sprites/light",
  sources: {
    protomaps: {
      type: "vector",
      tiles: ["/offline-map/tiles/{z}/{x}/{y}.mvt"],
      minzoom: 0,
      maxzoom: MAXZOOM,
      bounds: [BOUNDS.west, BOUNDS.south, BOUNDS.east, BOUNDS.north],
      attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap-Mitwirkende</a> (ODbL), <a href="https://protomaps.com">Protomaps</a>',
    },
  },
  layers: layers("protomaps", namedFlavor("light"), { lang: "de" }),
};
await writeFile(path.join(TARGET_DIR, "style.json"), JSON.stringify(style));
list.push("/offline-map/style.json");
await writeFile(
  path.join(TARGET_DIR, "files.json"),
  JSON.stringify({ build, region: { label: area.label, bounds: area.box }, bytes, files: list.sort() }),
);
console.log(`done: ${list.length} files, tiles ${(bytes / 1e6).toFixed(1)} MB`);
