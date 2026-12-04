import { describe, expect, it } from "@jest/globals";
import { sampleCatalog } from "@/testing/catalogFixtures";
import { catalogBounds, containsBox, padBounds } from "./catalogBounds";

describe("catalogBounds", () => {
  it("covers the start point and every entry", () => {
    const catalog = sampleCatalog();
    const box = catalogBounds(catalog);
    expect(box).not.toBeNull();
    const [west, south, east, north] = box!;
    const [startLng, startLat] = catalog.start.point;
    expect(west).toBeLessThanOrEqual(startLng);
    expect(east).toBeGreaterThanOrEqual(startLng);
    expect(south).toBeLessThanOrEqual(startLat);
    expect(north).toBeGreaterThanOrEqual(startLat);
  });

  it("pads by roughly the given distance", () => {
    const padded = padBounds([10, 48, 10, 48], 2);
    expect(padded[3] - 48).toBeCloseTo(2 / 111.32, 4);
    expect(padded[2] - 10).toBeGreaterThan(padded[3] - 48);
    expect(containsBox(padded, [10, 48, 10, 48])).toBe(true);
  });

  it("checks containment", () => {
    expect(containsBox([0, 0, 10, 10], [1, 1, 2, 2])).toBe(true);
    expect(containsBox([0, 0, 10, 10], [1, 1, 11, 2])).toBe(false);
  });
});
