import { writeFile } from "node:fs/promises";
import { loadStructures, osrmRoute, osrmToSteps, overpass, pointOnLine, roundCoordinate, stationStart, waysToGeometry } from "./osm.mjs";
import { nameMatches } from "../src/lib/names.ts";

const START = { name: "Feuerwache, Keplerstraße", point: null };

const TARGETS = [
  { category: "green", name: "Zeitblomstraße" },
  { category: "green", name: "Syrlinstraße" },
  { category: "green", name: "Wörthstraße" },
  { category: "green", name: "Kässbohrerstraße" },
  { category: "yellow", name: "Platzgasse" },
  { category: "yellow", name: "Schaffnerstraße" },
  { category: "yellow", name: "Kornhausplatz" },
  { category: "red", name: "Fischergasse" },
  { category: "red", name: "Schwörhausgasse" },
  { category: "red", name: "Sedanstraße" },
  { category: "blue", name: "Donaustadion", objectQuery: 'nwr["name"="Donaustadion"]["leisure"="stadium"]', replacement: [10.0076, 48.405] },
  { category: "blue", name: "Stadthaus", objectQuery: 'way["name"="Stadthaus"]["building"]' },
];

const AREA = 'area["name"="Ulm"]["admin_level"="6"]->.ulm;';

const BBOX = "48.33,9.85,48.47,10.08";

async function districts(points) {
  const parts = points.map(
    ([lng, lat], i) => `make marker index=${i};out;is_in(${lat},${lng})->.a;area.a["boundary"="administrative"]["admin_level"="10"];out tags;`,
  );
  const d = await overpass(`[out:json][timeout:90];${parts.join("")}`);
  const names = [];
  let currentRun = -1;
  for (const e of d.elements) {
    if (e.type === "marker") currentRun = Number(e.tags.index);
    else if (currentRun >= 0 && names[currentRun] === undefined) names[currentRun] = e.tags?.name;
  }
  return names;
}

async function main() {
  const sp = await stationStart(BBOX);
  const extras = await loadStructures(BBOX);
  START.point = sp.point;
  const entries = [];
  const number = { green: 0, yellow: 0, red: 0, blue: 0 };
  for (const z of TARGETS) {
    let geometry = null;
    let targetPoint;
    if (z.objectQuery) {
      const d = await overpass(`[out:json][timeout:60];${AREA}${z.objectQuery}(area.ulm);out center;`);
      const e = d.elements[0];
      const c = e ? (e.center ?? { lon: e.lon, lat: e.lat }) : null;
      targetPoint = c ? [roundCoordinate(c.lon), roundCoordinate(c.lat)] : z.replacement;
      geometry = { type: "Point", coordinates: targetPoint };
    } else {
      const d = await overpass(`[out:json][timeout:60];${AREA}way["highway"]["highway"!~"footway|platform|steps|path|cycleway"]["name"="${z.name}"](area.ulm);out geom;`);
      geometry = waysToGeometry(d.elements);
      if (!geometry) throw new Error(`No geometry for ${z.name}`);
      targetPoint = pointOnLine(geometry);
    }
    const route = (await osrmRoute(START.point, targetPoint, sp.direction)).routes?.[0];
    let steps = route ? osrmToSteps(route, extras) : [];
    if (steps[0]?.label === "Keplerstraße") steps[0] = { ...steps[0], hint: "Karlstraße überqueren" };
    const i = steps.findIndex((x) => nameMatches(x.label, [z.name]));
    if (i >= 0) steps = steps.slice(0, i + 1);
    number[z.category]++;
    entries.push({
      id: `demo-${z.category}-${number[z.category]}`,
      number: number[z.category],
      category: z.category,
      name: z.name,
      aliases: [],
      district: undefined,
      geometry,
      targetPoint,
      reviewStatus: "ok",
      approaches: steps.length
        ? [{ id: `demo-${z.category}-${number[z.category]}-r1`, source: "routing", status: "unverified", steps, note: "Automatisch berechneter Vorschlag (OSRM auf OpenStreetMap-Daten). Nicht geprüft." }]
        : [],
    });
    console.log(z.name, "–", steps.length, "steps");
  }
  const parts = await districts(entries.map((e) => e.targetPoint));
  entries.forEach((e, i) => (e.district = parts[i]));
  const catalog = {
    format: "ortskunde-catalog",
    version: 1,
    name: "Demo-Katalog",
    asOf: new Date().toISOString().slice(0, 10),
    demo: true,
    hint:
      "Frei gewählte Beispielziele zum Ausprobieren. Kein Prüfungskatalog. Anfahrten sind ungeprüfte Routing-Vorschläge. Kartendaten © OpenStreetMap-Mitwirkende (ODbL).",
    rules: { minutes: 20, count: { green: 4, yellow: 3, red: 3, blue: 2 }, toPass: { green: 3, yellow: 2, red: 1, blue: 2 }, maxGap: 2 },
    start: { name: START.name, hint: "Erster Schritt ist das Einmünden in bzw. Überqueren der Karlstraße.", point: START.point },
    entries,
  };
  await writeFile("src/data/demo-catalog.json", JSON.stringify(catalog, null, 1) + "\n");
  console.log("written: src/data/demo-catalog.json");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
