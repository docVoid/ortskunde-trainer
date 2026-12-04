import { describe, expect, it } from "@jest/globals";
import { answerCard, newCard, sortForPractice, masteryOf } from "./leitner";

const DAY_MS = 86_400_000;

describe("Leitner", () => {
  it("moves forward when right and back when wrong", () => {
    let k = newCard("x:where", 0);
    k = answerCard(k, true, 0);
    expect(k.box).toBe(2);
    expect(k.due).toBe(DAY_MS);
    k = answerCard(k, true, 0);
    expect(k.box).toBe(3);
    k = answerCard(k, false, 0);
    expect(k.box).toBe(1);
    expect(k.wrong).toBe(1);
  });

  it("stays in the last box", () => {
    let k = newCard("x:where", 0);
    for (let i = 0; i < 10; i++) k = answerCard(k, true, 0);
    expect(k.box).toBe(5);
  });

  it("determines mastery", () => {
    expect(masteryOf([undefined])).toBe("unseen");
    let k = answerCard(newCard("a", 0), true, 0);
    expect(masteryOf([k])).toBe("shaky");
    for (let i = 0; i < 3; i++) k = answerCard(k, true, 0);
    expect(masteryOf([k])).toBe("solid");
    expect(masteryOf([k, answerCard(newCard("b", 0), false, 0)])).toBe("shaky");
  });

  it("sorts due and weak cards first", () => {
    const a = { ...newCard("a", 0), box: 3, due: 0 };
    const b = { ...newCard("b", 0), box: 1, due: 0 };
    const c = { ...newCard("c", 0), box: 1, due: 10 * DAY_MS };
    expect(sortForPractice([c, a, b], DAY_MS).map((k) => k.id)).toEqual(["b", "a", "c"]);
  });
});
