import { describe, expect, it } from "@jest/globals";
import { sampleCatalog } from "@/testing/catalogFixtures";
import { canPlacePoint, createEmptyCatalog, createEntry, parseList, removedEntryIds, withCategory, withEntry, withoutEntry, withPoint } from "./catalogEditing";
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

  it("places points only where no street line would be lost", () => {
    const blank = createEntry(catalog, "green", 1);
    expect(canPlacePoint(blank)).toBe(true);
    expect(withPoint(blank, [10, 48]).geometry).toEqual({ type: "Point", coordinates: [10, 48] });
    const line = { ...blank, geometry: { type: "LineString" as const, coordinates: [[10, 48], [10.1, 48.1]] as [number, number][] } };
    expect(canPlacePoint(line)).toBe(false);
  });

  it("parses comma separated lists", () => {
    expect(parseList(" a, b ,, c ")).toEqual(["a", "b", "c"]);
  });
});
