import { nameMatches } from "./names";
import type { Approach, Entry, Category, ExamRules, Direction, Step } from "./schema";
import { CATEGORIES } from "./schema";

export interface Row {
  direction: Direction | null;
  text: string;
}

export interface StepComparison {
  reference: Step;
  row: number | null;
  directionMatches: boolean | null;
}

export interface TaskResult {
  fulfilled: boolean;
  targetNamed: boolean;
  longestGap: number;
  named: number;
  total: number;
  directionErrors: number;
  approachId: string | null;
  comparison: StepComparison[];
  reason: string;
}

function validNames(s: Step): string[] {
  return [s.label, ...s.aliases];
}

export function alignRows(rows: Row[], reference: Step[]): (number | null)[] {
  const n = reference.length;
  const m = rows.length;
  const matches: boolean[][] = reference.map((r) => rows.map((z) => nameMatches(z.text, validNames(r))));
  const longestFrom: number[][] = Array.from({ length: n + 1 }, () => new Array<number>(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) {
      longestFrom[i][j] = matches[i][j] ? 1 + longestFrom[i + 1][j + 1] : Math.max(longestFrom[i + 1][j], longestFrom[i][j + 1]);
    }
  }
  const result: (number | null)[] = new Array(n).fill(null);
  let i = 0;
  let j = 0;
  while (i < n && j < m) {
    if (matches[i][j] && longestFrom[i][j] === 1 + longestFrom[i + 1][j + 1]) {
      result[i] = j;
      i++;
      j++;
    } else if (longestFrom[i + 1][j] >= longestFrom[i][j + 1]) {
      i++;
    } else {
      j++;
    }
  }
  return result;
}

export function longestGap(alignment: (number | null)[]): number {
  let max = 0;
  let currentRun = 0;
  for (const z of alignment) {
    if (z === null) {
      currentRun++;
      max = Math.max(max, currentRun);
    } else {
      currentRun = 0;
    }
  }
  return max;
}

function lastRow(rows: Row[]): Row | undefined {
  for (let i = rows.length - 1; i >= 0; i--) if (rows[i].text.trim()) return rows[i];
  return undefined;
}

function compareWith(rows: Row[], approach: Approach, entry: Entry, maxGap: number): TaskResult {
  const ref = approach.steps;
  const alignment = alignRows(rows, ref);
  const comparison: StepComparison[] = ref.map((r, i) => {
    const z = alignment[i];
    return {
      reference: r,
      row: z,
      directionMatches: z === null ? null : rows[z].direction === null ? false : rows[z].direction === r.direction,
    };
  });
  const gap = longestGap(alignment);
  const named = alignment.filter((z) => z !== null).length;
  const directionErrors = comparison.filter((v) => v.directionMatches === false).length;

  const last = lastRow(rows);
  const targetNames = [entry.name, ...entry.aliases, ...(entry.street ? [entry.street] : []), ...validNames(ref[ref.length - 1])];
  const targetNamed = !!last && nameMatches(last.text, targetNames);

  const fulfilled = targetNamed && gap <= maxGap;
  let reason: string;
  if (!last) reason = "Keine Straße eingetragen.";
  else if (!targetNamed) reason = "Das Ziel ist nicht als letzte Zeile genannt.";
  else if (gap > maxGap)
    reason = `${gap} aufeinanderfolgende Straßen der Referenzroute fehlen (erlaubt sind höchstens ${maxGap}).`;
  else if (named === ref.length) reason = "Alle Straßen der Referenzroute genannt.";
  else reason = `Ziel erreicht, ${ref.length - named} Straße(n) der Referenzroute fehlen, aber nie mehr als ${maxGap} am Stück.`;

  return {
    fulfilled,
    targetNamed,
    longestGap: gap,
    named,
    total: ref.length,
    directionErrors,
    approachId: approach.id,
    comparison,
    reason,
  };
}

export function filledRows(rows: Row[]): Row[] {
  return rows.filter((z) => z.text.trim() !== "");
}

export function gradeTask(rows: Row[], entry: Entry, maxGap = 2): TaskResult {
  const filled = filledRows(rows);
  if (entry.approaches.length === 0) {
    const last = lastRow(filled);
    const targetNamed = !!last && nameMatches(last.text, [entry.name, ...entry.aliases]);
    return {
      fulfilled: targetNamed,
      targetNamed,
      longestGap: 0,
      named: 0,
      total: 0,
      directionErrors: 0,
      approachId: null,
      comparison: [],
      reason: "Für diesen Eintrag gibt es keine Referenzroute. Bitte selbst werten.",
    };
  }
  const candidates = entry.approaches.map((a) => compareWith(filled, a, entry, maxGap));
  candidates.sort(
    (a, b) =>
      Number(b.fulfilled) - Number(a.fulfilled) ||
      b.named / b.total - a.named / a.total ||
      a.longestGap - b.longestGap ||
      a.directionErrors - b.directionErrors,
  );
  return candidates[0];
}

export interface CategoryResult {
  category: Category;
  asked: number;
  correct: number;
  needed: number;
  passed: boolean;
}

export interface ExamResult {
  passed: boolean;
  categories: CategoryResult[];
}

export function evaluateExam(
  tasks: { category: Category; fulfilled: boolean }[],
  rules: ExamRules,
): ExamResult {
  const categories = CATEGORIES.map((k) => {
    const inCategory = tasks.filter((a) => a.category === k);
    const correct = inCategory.filter((a) => a.fulfilled).length;
    const needed = rules.toPass[k];
    return { category: k, asked: inCategory.length, correct, needed, passed: correct >= needed };
  });
  return { passed: categories.every((k) => k.passed), categories };
}
