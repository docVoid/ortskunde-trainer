import { describe, expect, it } from "@jest/globals";
import { distanceTo, distanceInMeters, bounds, rateHit } from "./geo";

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
  it("rates hits", () => {
    expect(rateHit(50)).toBe("hit");
    expect(rateHit(300)).toBe("near");
    expect(rateHit(1000)).toBe("miss");
  });
});
