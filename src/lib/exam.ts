import type { Row } from "./grading";
import type { Card } from "./leitner";
import type { Catalog } from "./schema";
import { drawExam } from "./draw";

export interface RunningExam {
  catalogName: string;
  seed: number;
  startedAt: number;
  minutes: number;
  ids: string[];
  answers: Record<string, Row[]>;
  submittedAt: number | null;
  manual: Record<string, boolean>;
  cardsBefore?: Record<string, Card | null>;
  recordedOutcomes?: Record<string, boolean>;
}

const STORAGE_KEY = "ortskunde-exam";
export const INITIAL_ROWS = 6;

export function emptyRows(n = INITIAL_ROWS): Row[] {
  return Array.from({ length: n }, () => ({ direction: null, text: "" }));
}

export function loadExam(): RunningExam | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as RunningExam) : null;
  } catch {
    return null;
  }
}

export function saveExam(p: RunningExam | null) {
  try {
    if (p) localStorage.setItem(STORAGE_KEY, JSON.stringify(p));
    else localStorage.removeItem(STORAGE_KEY);
  } catch {}
}

export const MS_PER_MINUTE = 60_000;

export function remainingTime(p: Pick<RunningExam, "startedAt" | "minutes">, now: number): number {
  return Math.max(0, p.startedAt + p.minutes * MS_PER_MINUTE - now);
}

export function formatTime(ms: number): string {
  const s = Math.ceil(ms / 1000);
  const m = Math.floor(s / 60);
  return `${String(m).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
}

function randomSeed(now: number): number {
  return (now ^ Math.floor(Math.random() * 2 ** 31)) >>> 0;
}

export function newExam(catalog: Catalog, now: number, seed = randomSeed(now)): RunningExam {
  const { tasks } = drawExam(catalog.entries, catalog.rules, seed);
  return {
    catalogName: catalog.name,
    seed,
    startedAt: now,
    minutes: catalog.rules.minutes,
    ids: tasks.map((a) => a.id),
    answers: Object.fromEntries(tasks.map((a) => [a.id, emptyRows()])),
    submittedAt: null,
    manual: {},
  };
}
