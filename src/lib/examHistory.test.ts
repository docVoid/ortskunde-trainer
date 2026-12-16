import { describe, expect, it } from "@jest/globals";
import { examHistoryOf, withExamResult, MAX_EXAM_HISTORY_PER_CATALOG } from "./examHistory";
import type { ExamHistoryEntry } from "./storage";

const result = (date: number): ExamHistoryEntry => ({ date, passed: true, result: {} });

describe("exam history", () => {
  it("keeps results apart per catalog", () => {
    const history = withExamResult(withExamResult([], result(1), "demo"), result(2), "c:muster-ff");
    expect(examHistoryOf(history, "demo").map((entry) => entry.date)).toEqual([1]);
    expect(examHistoryOf(history, "c:muster-ff").map((entry) => entry.date)).toEqual([2]);
  });

  it("replaces the result of the same exam instead of adding it twice", () => {
    const history = withExamResult(withExamResult([], result(1), "demo"), { ...result(1), passed: false }, "demo");
    expect(examHistoryOf(history, "demo")).toEqual([{ date: 1, passed: false, result: {}, catalog: "demo" }]);
  });

  it("limits the history of one catalog without dropping others", () => {
    let history = withExamResult([], result(0), "demo");
    for (let date = 1; date <= MAX_EXAM_HISTORY_PER_CATALOG + 5; date++) history = withExamResult(history, result(date), "c:muster-ff");
    expect(examHistoryOf(history, "c:muster-ff")).toHaveLength(MAX_EXAM_HISTORY_PER_CATALOG);
    expect(examHistoryOf(history, "c:muster-ff")[0].date).toBe(MAX_EXAM_HISTORY_PER_CATALOG + 5);
    expect(examHistoryOf(history, "demo")).toHaveLength(1);
  });
});
