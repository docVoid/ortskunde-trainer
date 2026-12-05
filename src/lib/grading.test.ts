import { describe, expect, it } from "@jest/globals";
import { gradeTask, longestGap, alignRows, evaluateExam, type Row } from "./grading";
import { examRulesSchema, type Entry, type Step } from "./schema";

const s = (label: string, direction: Step["direction"] = "straight", aliases: string[] = []): Step => ({
  label,
  direction,
  aliases,
});

const route: Step[] = [
  s("Wachenstraße", "right"),
  s("Ahornbrücke"),
  s("Ring 2. Ausfahrt"),
  s("Birkenweg", "right"),
  s("Tunnelstraße"),
  s("B77", "straight", ["B 77 Ost"]),
  s("Kastanienallee", "right"),
  s("Zielweg", "left"),
];

const entry: Entry = {
  id: "test-1",
  number: 1,
  category: "green",
  name: "Zielweg",
  aliases: [],
  geometry: null,
  reviewStatus: "ok",
  approaches: [{ id: "a1", source: "manual", status: "verified", steps: route }],
};

const rows = (...names: (string | [string, Step["direction"]])[]): Row[] =>
  names.map((n) => (Array.isArray(n) ? { text: n[0], direction: n[1] } : { text: n, direction: "straight" }));

describe("longestGap", () => {
  it("finds the longest run of unnamed steps", () => {
    expect(longestGap([0, null, null, 3, null])).toBe(2);
    expect(longestGap([null, null, null])).toBe(3);
    expect(longestGap([0, 1, 2])).toBe(0);
    expect(longestGap([])).toBe(0);
  });
});

describe("alignRows", () => {
  it("aligns in order and skips extra streets", () => {
    const z = rows("Wachenstr.", "Umweg", "Ahornbrücke", "Zielweg");
    expect(alignRows(z, route)).toEqual([0, 2, null, null, null, null, null, 3]);
  });
  it("does not accept a swapped order as a full match", () => {
    const z = rows("Ahornbrücke", "Wachenstraße");
    const alignment = alignRows(z, route);
    expect(alignment.filter((x) => x !== null)).toHaveLength(1);
  });
});

describe("gradeTask", () => {
  it("passes with a complete route", () => {
    const z = rows(
      ["Wachenstr.", "right"],
      "Ahorn-Brücke",
      "Ring 2. Ausfahrt",
      ["Birkenweg", "right"],
      "Tunnelstrasse",
      "B 77",
      ["Kastanienalle", "right"],
      ["Zielweg", "left"],
    );
    const r = gradeTask(z, entry);
    expect(r.fulfilled).toBe(true);
    expect(r.named).toBe(8);
    expect(r.directionErrors).toBe(0);
  });

  it("passes with exactly 2 missing streets in a row", () => {
    const z = rows("Wachenstraße", "Ahornbrücke", "Ring 2. Ausfahrt", "B77", "Kastanienallee", "Zielweg");
    const r = gradeTask(z, entry);
    expect(r.longestGap).toBe(2);
    expect(r.fulfilled).toBe(true);
  });

  it("fails with 3 missing streets in a row", () => {
    const z = rows("Wachenstraße", "Ahornbrücke", "B77", "Kastanienallee", "Zielweg");
    const r = gradeTask(z, entry);
    expect(r.longestGap).toBe(3);
    expect(r.fulfilled).toBe(false);
  });

  it("allows several single gaps", () => {
    const z = rows("Wachenstraße", "Ring 2. Ausfahrt", "Tunnelstraße", "Kastanienallee", "Zielweg");
    const r = gradeTask(z, entry);
    expect(r.longestGap).toBe(1);
    expect(r.fulfilled).toBe(true);
  });

  it("counts wrongly named streets as unnamed", () => {
    const z = rows("Wachenstraße", "Ahornbrücke", "Erfundenweg", "Irrtumstraße", "Holzweg", "B77", "Kastanienallee", "Zielweg");
    const r = gradeTask(z, entry);
    expect(r.longestGap).toBe(3);
    expect(r.fulfilled).toBe(false);
  });

  it("fails when the target is missing", () => {
    const z = rows("Wachenstraße", "Ahornbrücke", "Ring 2. Ausfahrt", "Birkenweg", "Tunnelstraße", "B77", "Kastanienallee");
    const r = gradeTask(z, entry);
    expect(r.targetNamed).toBe(false);
    expect(r.fulfilled).toBe(false);
  });

  it("counts direction errors without failing the task", () => {
    const z = rows(["Wachenstraße", "left"], "Ahornbrücke", "Ring 2. Ausfahrt", "Birkenweg", "Tunnelstraße", "B77", "Kastanienallee", ["Zielweg", "left"]);
    const r = gradeTask(z, entry);
    expect(r.directionErrors).toBeGreaterThanOrEqual(1);
    expect(r.fulfilled).toBe(true);
  });

  it("takes the best of several reference routes", () => {
    const withAlternative: Entry = {
      ...entry,
      approaches: [
        ...entry.approaches,
        { id: "a2", source: "manual", status: "verified", steps: [s("Wachenstraße", "left"), s("Nordring"), s("Zielweg", "right")] },
      ],
    };
    const z = rows(["Wachenstraße", "left"], "Nordring", ["Zielweg", "right"]);
    const r = gradeTask(z, withAlternative);
    expect(r.approachId).toBe("a2");
    expect(r.fulfilled).toBe(true);
  });

  it("ignores empty rows", () => {
    const z = [...rows("Wachenstraße", "Ahornbrücke", "Ring 2. Ausfahrt", "Birkenweg", "Tunnelstraße", "B77", "Kastanienallee", "Zielweg"), { text: "", direction: null }];
    expect(gradeTask(z, entry).fulfilled).toBe(true);
  });

  it("without a reference route only the target counts", () => {
    const without: Entry = { ...entry, approaches: [] };
    expect(gradeTask(rows("Irgendwas", "Zielweg"), without).fulfilled).toBe(true);
    expect(gradeTask(rows("Irgendwas"), without).fulfilled).toBe(false);
  });
});

describe("evaluateExam", () => {
  const rules = examRulesSchema.parse({});
  const tasks = (g: number, ge: number, r: number, b: number) => [
    ...Array.from({ length: 8 }, (_, i) => ({ category: "green" as const, fulfilled: i < g })),
    ...Array.from({ length: 4 }, (_, i) => ({ category: "yellow" as const, fulfilled: i < ge })),
    ...Array.from({ length: 4 }, (_, i) => ({ category: "red" as const, fulfilled: i < r })),
    ...Array.from({ length: 2 }, (_, i) => ({ category: "blue" as const, fulfilled: i < b })),
  ];

  it("passes exactly at the limits 6/2/1/2", () => {
    expect(evaluateExam(tasks(6, 2, 1, 2), rules).passed).toBe(true);
  });
  it("requires every category to pass on its own", () => {
    expect(evaluateExam(tasks(8, 4, 4, 1), rules).passed).toBe(false);
    expect(evaluateExam(tasks(5, 4, 4, 2), rules).passed).toBe(false);
    expect(evaluateExam(tasks(8, 1, 4, 2), rules).passed).toBe(false);
    expect(evaluateExam(tasks(8, 4, 0, 2), rules).passed).toBe(false);
  });
  it("returns counts per category", () => {
    const r = evaluateExam(tasks(7, 3, 1, 2), rules);
    expect(r.categories.find((k) => k.category === "green")).toMatchObject({ asked: 8, correct: 7, needed: 6, passed: true });
  });
});
