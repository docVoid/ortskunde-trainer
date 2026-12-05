import { describe, expect, it } from "@jest/globals";
// @ts-expect-error Skript ohne Typen
import { osrmToSteps, directionFrom } from "../../scripts/osm.mjs";

const m = (type: string, modifier: string | undefined, before: number, after: number) => ({
  type,
  modifier,
  bearing_before: before,
  bearing_after: after,
  location: [0, 0],
});

describe("directionFrom (driver's view)", () => {
  it("refers to the driving direction, not compass directions", () => {
    expect(directionFrom(m("turn", "right", 180, 270))).toBe("right");
    expect(directionFrom(m("turn", "left", 0, 270))).toBe("left");
  });

  it("counts slight turns at junctions and exits as turns", () => {
    expect(directionFrom(m("turn", "slight right", 90, 112))).toBe("right");
    expect(directionFrom(m("off ramp", "slight right", 90, 96))).toBe("right");
  });

  it("treats name changes and forks without a clear bend as straight", () => {
    expect(directionFrom(m("new name", "slight left", 90, 62))).toBe("straight");
    expect(directionFrom(m("fork", "slight right", 90, 100))).toBe("straight");
  });

  it("detects u-turns", () => {
    expect(directionFrom(m("continue", "uturn", 90, 270))).toBe("uturn");
  });
});

describe("osrmToSteps", () => {
  const step = (name: string, maneuver: ReturnType<typeof m>, ref?: string) => ({
    name,
    ref,
    maneuver,
    geometry: { coordinates: [] },
  });

  it("skips the start, merges equal names and keeps the direction of unnamed ramps", () => {
    const route = {
      legs: [
        {
          steps: [
            step("Wachenstraße", m("depart", undefined, 0, 180)),
            step("Hauptstraße", m("turn", "right", 180, 270)),
            step("Hauptstraße", m("continue", "straight", 270, 272)),
            step("", m("off ramp", "slight left", 272, 260)),
            step("", m("merge", "straight", 260, 262), "B 1"),
            step("Zielweg", m("end of road", "left", 262, 170)),
            step("Zielweg", m("arrive", undefined, 170, 170)),
          ],
        },
      ],
    };
    const s = osrmToSteps(route) as { direction: string; label: string }[];
    expect(s.map((x) => `${x.direction}:${x.label}`)).toEqual(["right:Hauptstraße", "left:B1", "left:Zielweg"]);
  });

  it("names a federal road only once until leaving it", () => {
    const route = {
      legs: [
        {
          steps: [
            step("Wachenstraße", m("depart", undefined, 0, 180)),
            step("Ringstraße", m("turn", "right", 180, 270), "B 9"),
            step("Talstraße", m("new name", "straight", 270, 272), "B 9"),
            step("Bergstraße", m("turn", "left", 272, 180), "B 9"),
            step("Zielweg", m("turn", "right", 180, 270)),
            step("Zielweg", m("arrive", undefined, 270, 270)),
          ],
        },
      ],
    };
    const s = osrmToSteps(route) as { direction: string; label: string; aliases: string[]; hint?: string }[];
    expect(s.map((x) => `${x.direction}:${x.label}`)).toEqual(["right:B9", "right:Zielweg"]);
    expect(s[0].aliases).toEqual(expect.arrayContaining(["Ringstraße", "Talstraße", "Bergstraße"]));
    expect(s[0].hint).toBe("über Ringstraße, Talstraße, Bergstraße");
  });
});
