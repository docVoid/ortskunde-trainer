import { describe, expect, it } from "@jest/globals";
import { examRulesSchema, type Entry, type Category } from "./schema";
import { shuffle, drawExam, seededRandom } from "./draw";

const rules = examRulesSchema.parse({});

function catalog(count: Record<Category, number>): Entry[] {
  return (Object.keys(count) as Category[]).flatMap((k) =>
    Array.from({ length: count[k] }, (_, i) => ({
      id: `${k}-${i + 1}`,
      number: i + 1,
      category: k,
      name: `${k} ${i + 1}`,
      aliases: [],
      geometry: null,
      reviewStatus: "ok" as const,
      approaches: [],
    })),
  );
}

describe("drawExam", () => {
  const full = catalog({ green: 50, yellow: 25, red: 25, blue: 25 });

  it("draws 8 green, 4 yellow, 4 red, 2 blue", () => {
    const { tasks, tooFew } = drawExam(full, rules, 1);
    expect(tasks).toHaveLength(18);
    const tally = (k: Category) => tasks.filter((a) => a.category === k).length;
    expect([tally("green"), tally("yellow"), tally("red"), tally("blue")]).toEqual([8, 4, 4, 2]);
    expect(tooFew).toEqual([]);
  });

  it("never draws an entry twice", () => {
    for (let seed = 0; seed < 50; seed++) {
      const ids = drawExam(full, rules, seed).tasks.map((a) => a.id);
      expect(new Set(ids).size).toBe(ids.length);
    }
  });

  it("is reproducible with the same seed and varies otherwise", () => {
    const a = drawExam(full, rules, 42).tasks.map((x) => x.id);
    const b = drawExam(full, rules, 42).tasks.map((x) => x.id);
    const c = drawExam(full, rules, 43).tasks.map((x) => x.id);
    expect(a).toEqual(b);
    expect(a).not.toEqual(c);
  });

  it("keeps the order green, yellow, red, blue", () => {
    const order = drawExam(full, rules, 7).tasks.map((a) => a.category);
    const expected = [...order].sort((x, y) => ["green", "yellow", "red", "blue"].indexOf(x) - ["green", "yellow", "red", "blue"].indexOf(y));
    expect(order).toEqual(expected);
  });

  it("reports categories that are too small and takes all available", () => {
    const small = catalog({ green: 4, yellow: 3, red: 3, blue: 2 });
    const { tasks, tooFew } = drawExam(small, rules, 1);
    expect(tasks).toHaveLength(12);
    expect(tooFew.map((z) => z.category)).toEqual(["green", "yellow", "red"]);
  });

  it("covers all entries over many draws", () => {
    const practiced = new Set<string>();
    for (let seed = 0; seed < 200; seed++) drawExam(full, rules, seed).tasks.forEach((a) => practiced.add(a.id));
    expect(practiced.size).toBe(125);
  });
});

describe("shuffle", () => {
  it("does not mutate the input and keeps all elements", () => {
    const list = [1, 2, 3, 4, 5];
    const m = shuffle(list, seededRandom(3));
    expect(list).toEqual([1, 2, 3, 4, 5]);
    expect([...m].sort()).toEqual(list);
  });
});
