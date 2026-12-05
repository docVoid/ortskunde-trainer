import { normalize } from "./names";
import { DEFAULT_RULES, type Catalog, type Category, type Entry, type Geometry, type LngLat } from "./schema";
import { mergedLineGeometry } from "./streetGeometry";

const NEW_ENTRY_NAME = "Neuer Eintrag";
const ID_RADIX = 36;
const CATALOG_FORMAT = "ortskunde-catalog";
const CATALOG_FORMAT_VERSION = 1;

export interface EmptyCatalogDetails {
  name: string;
  startName: string;
  startPoint: LngLat;
}

const COPY_NAME_SUFFIX = " (Kopie)";

export function copiedCatalog(catalog: Catalog): Catalog {
  return { ...structuredClone(catalog), name: `${catalog.name}${COPY_NAME_SUFFIX}`, demo: false };
}

export function createEmptyCatalog({ name, startName, startPoint }: EmptyCatalogDetails): Catalog {
  return {
    format: CATALOG_FORMAT,
    version: CATALOG_FORMAT_VERSION,
    name: name.trim(),
    demo: false,
    start: { name: startName.trim(), point: startPoint },
    rules: structuredClone(DEFAULT_RULES),
    entries: [],
  };
}

function nextNumber(catalog: Catalog, category: Category): number {
  return catalog.entries.filter((e) => e.category === category).reduce((max, e) => Math.max(max, e.number), 0) + 1;
}

function uniqueId(catalog: Catalog, now: number): string {
  const taken = new Set(catalog.entries.map((e) => e.id));
  let counter = 0;
  let id = `e-${now.toString(ID_RADIX)}`;
  while (taken.has(id)) id = `e-${now.toString(ID_RADIX)}-${++counter}`;
  return id;
}

export function createEntry(catalog: Catalog, category: Category, now = Date.now()): Entry {
  return {
    id: uniqueId(catalog, now),
    number: nextNumber(catalog, category),
    category,
    name: NEW_ENTRY_NAME,
    aliases: [],
    geometry: null,
    reviewStatus: "unclear",
    approaches: [],
  };
}

export function withEntry(catalog: Catalog, entry: Entry): Catalog {
  const exists = catalog.entries.some((e) => e.id === entry.id);
  return { ...catalog, entries: exists ? catalog.entries.map((e) => (e.id === entry.id ? entry : e)) : [...catalog.entries, entry] };
}

export function withoutEntry(catalog: Catalog, id: string): Catalog {
  return { ...catalog, entries: catalog.entries.filter((e) => e.id !== id) };
}

export function withCategory(catalog: Catalog, entry: Entry, category: Category): Entry {
  return entry.category === category ? entry : { ...entry, category, number: nextNumber(catalog, category) };
}

export type LocationKind = "street" | "object";

const OBJECT_CATEGORY: Category = "blue";

export function locationKindOf(entry: Entry): LocationKind {
  if (entry.geometry) return entry.geometry.type === "Point" ? "object" : "street";
  return entry.category === OBJECT_CATEGORY ? "object" : "street";
}

function isUnnamed(entry: Entry): boolean {
  return entry.name.trim() === "" || entry.name === NEW_ENTRY_NAME;
}

function continuesStreet(entry: Entry, streetName: string): boolean {
  return locationKindOf(entry) === "street" && entry.geometry !== null && normalize(entry.name) === normalize(streetName);
}

export function withStreet(entry: Entry, streetName: string, geometry: Geometry): Entry {
  if (continuesStreet(entry, streetName)) return { ...entry, geometry: mergedLineGeometry(entry.geometry, geometry) };
  return { ...entry, geometry, name: isUnnamed(entry) ? streetName : entry.name };
}

export function withoutGeometry(entry: Entry): Entry {
  return { ...entry, geometry: null };
}

export function withPoint(entry: Entry, point: LngLat): Entry {
  return { ...entry, geometry: { type: "Point", coordinates: point } };
}

export function parseList(text: string): string[] {
  return text
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

export function removedEntryIds(before: Catalog, after: Catalog): string[] {
  const remaining = new Set(after.entries.map((e) => e.id));
  return before.entries.filter((e) => !remaining.has(e.id)).map((e) => e.id);
}
