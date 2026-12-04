import type { ExamHistoryEntry } from "./storage";

export const MAX_EXAM_HISTORY_PER_CATALOG = 50;

export function examHistoryOf(history: ExamHistoryEntry[], catalogPrefix: string): ExamHistoryEntry[] {
  return history.filter((entry) => entry.catalog === catalogPrefix);
}

export function withExamResult(history: ExamHistoryEntry[], result: ExamHistoryEntry, catalogPrefix: string): ExamHistoryEntry[] {
  const own = [{ ...result, catalog: catalogPrefix }, ...examHistoryOf(history, catalogPrefix)].slice(0, MAX_EXAM_HISTORY_PER_CATALOG);
  return [...own, ...history.filter((entry) => entry.catalog !== catalogPrefix)];
}
