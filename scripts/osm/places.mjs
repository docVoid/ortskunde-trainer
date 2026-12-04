import { bearing, metersBetween, roundCoordinate } from "./geometry.mjs";
import { overpass } from "./network.mjs";

const FOOT_AND_CYCLE_WAYS = new Set(["footway", "path", "cycleway", "steps", "pedestrian", "bridleway", "track"]);
const STRUCTURE_BOUNDS_PADDING_DEGREES = 0.0003;
const START_OFFSET_FROM_JUNCTION_DEGREES = 0.00025;

function isInsidePolygon(p, polygon) {
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const [a, b] = [polygon[i], polygon[j]];
    if (a.lat > p[1] !== b.lat > p[1] && p[0] < ((b.lon - a.lon) * (p[1] - a.lat)) / (b.lat - a.lat) + a.lon) inside = !inside;
  }
  return inside;
}

function midpoint(line) {
  const h = Math.max(1, Math.floor(line.length / 2));
  return [(line[h - 1][0] + line[h][0]) / 2, (line[h - 1][1] + line[h][1]) / 2];
}

function is(tag) {
  return tag && tag !== "no";
}

function structureName(road, bridgeAreas) {
  const tags = road.tags;
  if (is(tags.tunnel)) {
    return { name: tags["tunnel:name"] ?? (/tunnel$/i.test(tags.name ?? "") ? tags.name : null), aliases: [] };
  }
  if (!is(tags.bridge)) return { name: null, aliases: [] };
  const line = road.geometry.map((p) => [p.lon, p.lat]);
  const area = bridgeAreas.find((f) => isInsidePolygon(midpoint(line), f.geometry));
  const name = tags["bridge:name"] ?? area?.tags.name ?? (/brücke$/i.test(tags.name ?? "") ? tags.name : null);
  const aliases = [area?.tags.short_name, area?.tags.name !== name ? area?.tags.name : null].filter(Boolean);
  return { name, aliases };
}

function boundingBox(lines) {
  const xs = lines.flat().map((p) => p[0]);
  const ys = lines.flat().map((p) => p[1]);
  const padding = STRUCTURE_BOUNDS_PADDING_DEGREES;
  return [Math.min(...xs) - padding, Math.min(...ys) - padding, Math.max(...xs) + padding, Math.max(...ys) + padding];
}

function addToStructures(structures, name, aliases, road) {
  let b = structures.find((x) => x.name === name);
  if (!b) structures.push((b = { name, aliases: [], lines: [], streets: [], anyStreet: false }));
  b.lines.push(road.geometry.map((p) => [p.lon, p.lat]));
  const streets = [road.tags.name, ...(road.tags.ref ?? "").split(";")].filter(Boolean).map((x) => x.trim());
  if (streets.length) b.streets.push(...streets.filter((x) => !b.streets.includes(x)));
  else b.anyStreet = true;
  for (const a of aliases) if (!b.aliases.includes(a) && a !== name) b.aliases.push(a);
}

export async function loadStructures(bbox) {
  const d = await overpass(
    `[out:json][timeout:180];(way["highway"]["bridge"](${bbox});way["highway"]["tunnel"](${bbox});way["man_made"="bridge"]["name"](${bbox}););out geom tags;`,
  );
  const bridgeAreas = d.elements.filter((e) => e.tags.man_made === "bridge" && e.geometry);
  const structures = [];
  for (const road of d.elements) {
    if (!road.tags.highway || FOOT_AND_CYCLE_WAYS.has(road.tags.highway) || !road.geometry) continue;
    const { name, aliases } = structureName(road, bridgeAreas);
    if (name) addToStructures(structures, name, aliases, road);
  }
  for (const b of structures) b.bounds = boundingBox(b.lines);
  const a = await overpass(`[out:json][timeout:60];node["highway"="motorway_junction"]["name"](${bbox});out;`);
  const interchanges = a.elements.map((n) => ({ name: n.tags.name, point: [n.lon, n.lat] }));
  return { structures, interchanges };
}

export async function stationStart(bbox) {
  const f = await overpass(`[out:json][timeout:60];nwr["amenity"="fire_station"]["name"="Feuerwache Ulm"](${bbox});out center tags;`);
  const d = await overpass(`[out:json][timeout:60];way["highway"]["name"~"^(Keplerstraße|Karlstraße)$"](${bbox});out geom tags;`);
  const station = [f.elements[0].center.lon, f.elements[0].center.lat];
  const keplerWays = d.elements.filter((e) => e.tags.name === "Keplerstraße" && e.geometry);
  const karlPoints = new Set(
    d.elements.filter((e) => e.tags.name === "Karlstraße" && e.geometry).flatMap((e) => e.geometry.map((p) => `${p.lon},${p.lat}`)),
  );
  let next = null;
  for (const road of keplerWays) {
    const g = road.geometry;
    for (const [end, neighbor] of [[g[0], g[1]], [g.at(-1), g.at(-2)]]) {
      if (!karlPoints.has(`${end.lon},${end.lat}`)) continue;
      const distance = metersBetween([neighbor.lon, neighbor.lat], station);
      if (!next || distance < next.distance) next = { end, neighbor, distance };
    }
  }
  if (!next) throw new Error("Junction Keplerstraße/Karlstraße not found");
  const { end, neighbor } = next;
  const t = Math.min(1, START_OFFSET_FROM_JUNCTION_DEGREES / Math.hypot(neighbor.lon - end.lon, neighbor.lat - end.lat));
  const point = [roundCoordinate(end.lon + (neighbor.lon - end.lon) * t), roundCoordinate(end.lat + (neighbor.lat - end.lat) * t)];
  return { point, direction: bearing(point, [end.lon, end.lat]) };
}
