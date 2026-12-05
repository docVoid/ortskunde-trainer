import { describe, expect, it } from "@jest/globals";
import { distanceTo, distanceInMeters, bounds, rateGuess, rateHit } from "./geo";
import type { Entry } from "./schema";

describe("geo", () => {
  it("measures distances plausibly", () => {
    expect(distanceInMeters([10, 48], [10, 48.001])).toBeCloseTo(111.2, 0);
  });
  it("measures the perpendicular distance to a line", () => {
    const line = { type: "LineString" as const, coordinates: [[10, 48], [10.01, 48]] as [number, number][] };
    expect(distanceTo([10.005, 48.001], line)).toBeCloseTo(111.2, 0);
    expect(distanceTo([10.005, 48], line)).toBeLessThan(0.01);
  });
  it("takes the nearest of several lines", () => {
    const g = { type: "MultiLineString" as const, coordinates: [[[10, 48], [10, 48.01]], [[11, 48], [11, 48.01]]] as [number, number][][] };
    expect(distanceTo([10.99, 48.005], g)).toBeLessThan(800);
  });
  it("computes the bounds", () => {
    expect(bounds([{ type: "Point", coordinates: [10, 48] }, { type: "Point", coordinates: [11, 47] }])).toEqual([[10, 47], [11, 48]]);
    expect(bounds([])).toBeNull();
  });
  it("rates hits by distance", () => {
    expect(rateHit(50)).toBe("hit");
    expect(rateHit(100)).toBe("near");
    expect(rateHit(1000)).toBe("miss");
  });
  it("rates a near guess as near when another entry is closer", () => {
    expect(rateHit(50, undefined, true)).toBe("near");
  });
});

describe("rateGuess", () => {
  const street = (id: string, name: string, lat: number): Entry => ({
    id,
    number: 1,
    category: "yellow",
    name,
    aliases: [],
    geometry: { type: "LineString", coordinates: [[10, lat], [10.01, lat]] },
    reviewStatus: "ok",
    approaches: [],
  });
  const target = street("target", "Zielweg", 48);
  const neighbour = street("neighbour", "Nachbarweg", 48.0006);
  const entries = [target, neighbour];
  const metersNorth = (m: number): [number, number] => [10.005, 48 + m / 111_200];

  it("counts a guess on the target street as a hit", () => {
    expect(rateGuess(metersNorth(10), target, entries)).toEqual({ rating: "hit", meters: expect.any(Number) });
  });
  it("counts a guess on a neighbouring street as near and names it", () => {
    const result = rateGuess(metersNorth(60), target, entries);
    expect(result.rating).toBe("near");
    expect(result.closerEntryName).toBe("Nachbarweg");
  });
  it("counts a guess far away as a miss", () => {
    expect(rateGuess(metersNorth(500), target, entries).rating).toBe("miss");
  });
  it("ignores objects when rating a street", () => {
    const object: Entry = { ...street("object", "Objekt", 48), category: "blue", geometry: { type: "Point", coordinates: metersNorth(20) } };
    expect(rateGuess(metersNorth(20), target, [target, object]).rating).toBe("hit");
  });
  it("uses the wider radius for objects", () => {
    const object: Entry = { ...street("object", "Objekt", 48), category: "blue", geometry: { type: "Point", coordinates: [10, 48] } };
    expect(rateGuess([10, 48.001], object, [object]).rating).toBe("hit");
  });
});
