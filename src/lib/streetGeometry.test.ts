import { describe, expect, it } from "@jest/globals";
import { cleanedLines, connectedLines, lineGeometry, linesOf, mergedLineGeometry, type Line } from "./streetGeometry";

const west: Line = [
  [10, 48],
  [10.001, 48],
];
const middle: Line = [
  [10.001, 48],
  [10.002, 48],
];
const east: Line = [
  [10.002, 48],
  [10.003, 48],
];
const farAway: Line = [
  [10.1, 48.1],
  [10.101, 48.1],
];

describe("street geometry", () => {
  it("collects all parts connected to the picked part, also over several steps", () => {
    const result = connectedLines([west], [east, farAway, middle]);
    expect(result).toEqual([west, middle, east]);
  });

  it("connects a side branch that starts on the street", () => {
    const branch: Line = [
      [10.0005, 48],
      [10.0005, 48.001],
    ];
    expect(connectedLines([west], [branch])).toContain(branch);
  });

  it("removes duplicates in either direction and rounds coordinates", () => {
    const tilePiece: Line = [
      [10.0000001, 48.0000001],
      [10.001, 48],
      [10.001, 48],
    ];
    expect(cleanedLines([west, [...west].reverse(), tilePiece])).toEqual([west]);
  });

  it("builds a LineString for one part and a MultiLineString for several", () => {
    expect(lineGeometry([west])).toEqual({ type: "LineString", coordinates: west });
    expect(lineGeometry([west, east])).toEqual({ type: "MultiLineString", coordinates: [west, east] });
    expect(lineGeometry([])).toBeNull();
  });

  it("merges new parts into an existing street", () => {
    const merged = mergedLineGeometry({ type: "LineString", coordinates: west }, { type: "LineString", coordinates: east });
    expect(linesOf(merged)).toEqual([west, east]);
    expect(linesOf({ type: "Point", coordinates: [10, 48] })).toEqual([]);
  });
});
