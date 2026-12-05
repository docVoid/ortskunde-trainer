import { describe, expect, it } from "@jest/globals";
import { sampleCatalog } from "@/testing/catalogFixtures";
import {
  copiedCatalog,
  createEmptyCatalog,
  createEntry,
  locationKindOf,
  parseList,
  removedEntryIds,
  withCategory,
  withEntry,
  withoutEntry,
  withoutGeometry,
  withPoint,
  withStreet,
} from "./catalogEditing";
import type { Geometry } from "./schema";
import { catalogSchema } from "./schema";

describe("catalog editing", () => {
  const catalog = sampleCatalog();

  it("creates a valid catalog without entries", () => {
    const empty = createEmptyCatalog({ name: " Ortskunde Musterstadt ", startName: " Wache Mitte ", startPoint: [9.99, 48.4] });
    expect(empty.entries).toEqual([]);
    expect(empty.name).toBe("Ortskunde Musterstadt");
    expect(empty.start).toEqual({ name: "Wache Mitte", point: [9.99, 48.4] });
    expect(catalogSchema.safeParse(empty).success).toBe(true);
  });

  it("copies a catalog as an independent, non-demo catalog", () => {
    const original = sampleCatalog({ name: "Demo", demo: true });
    const copy = copiedCatalog(original);
    expect(copy.name).toBe("Demo (Kopie)");
    expect(copy.demo).toBe(false);
    expect(copy.entries).toEqual(original.entries);
    expect(copy.entries).not.toBe(original.entries);
  });

  it("creates a new entry with a fresh id and the next number of its category", () => {
    const highestGreen = Math.max(...catalog.entries.filter((e) => e.category === "green").map((e) => e.number));
    const entry = createEntry(catalog, "green", 1);
    expect(entry.number).toBe(highestGreen + 1);
    expect(catalog.entries.map((e) => e.id)).not.toContain(entry.id);
    expect(catalogSchema.safeParse(withEntry(catalog, entry)).success).toBe(true);
  });

  it("avoids id collisions within the same millisecond", () => {
    const first = createEntry(catalog, "red", 5);
    const second = createEntry(withEntry(catalog, first), "red", 5);
    expect(second.id).not.toBe(first.id);
  });

  it("replaces and removes entries by id", () => {
    const entry = catalog.entries[0];
    const renamed = withEntry(catalog, { ...entry, name: "Umbenannt" });
    expect(renamed.entries).toHaveLength(catalog.entries.length);
    expect(renamed.entries[0].name).toBe("Umbenannt");
    const removed = withoutEntry(catalog, entry.id);
    expect(removedEntryIds(catalog, removed)).toEqual([entry.id]);
  });

  it("renumbers an entry when its category changes", () => {
    const entry = catalog.entries.find((e) => e.category === "green")!;
    const moved = withCategory(catalog, entry, "blue");
    expect(moved.category).toBe("blue");
    expect(withCategory(catalog, entry, "green")).toBe(entry);
  });

  const westPart: Geometry = { type: "LineString", coordinates: [[10, 48], [10.001, 48]] };
  const eastPart: Geometry = { type: "LineString", coordinates: [[10.001, 48], [10.002, 48]] };

  it("derives the location kind from the geometry, else from the category", () => {
    expect(locationKindOf(createEntry(catalog, "green", 1))).toBe("street");
    expect(locationKindOf(createEntry(catalog, "blue", 1))).toBe("object");
    expect(locationKindOf({ ...createEntry(catalog, "blue", 1), geometry: westPart })).toBe("street");
    expect(locationKindOf(withPoint(createEntry(catalog, "green", 1), [10, 48]))).toBe("object");
  });

  it("takes over a picked street and names an unnamed entry after it", () => {
    const street = withStreet(createEntry(catalog, "green", 1), "Hauptstraße", westPart);
    expect(street.name).toBe("Hauptstraße");
    expect(street.geometry).toEqual(westPart);
    const named = withStreet({ ...createEntry(catalog, "green", 1), name: "Am Markt" }, "Hauptstraße", westPart);
    expect(named.name).toBe("Am Markt");
  });

  it("adds further parts of the same street and replaces a different street", () => {
    const street = withStreet(createEntry(catalog, "green", 1), "Hauptstraße", westPart);
    const extended = withStreet(street, "Hauptstr.", eastPart);
    expect(extended.geometry?.type).toBe("MultiLineString");
    const replaced = withStreet(extended, "Bahnhofstraße", eastPart);
    expect(replaced.geometry).toEqual(eastPart);
    expect(withoutGeometry(replaced).geometry).toBeNull();
  });

  it("parses comma separated lists", () => {
    expect(parseList(" a, b ,, c ")).toEqual(["a", "b", "c"]);
  });
});
