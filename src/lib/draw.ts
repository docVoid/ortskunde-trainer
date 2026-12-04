import type { Entry, Category, ExamRules } from "./schema";
import { CATEGORIES } from "./schema";

export function seededRandom(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffle<T>(list: readonly T[], rnd: () => number): T[] {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export interface Draw {
  tasks: Entry[];
  tooFew: { category: Category; required: number; available: number }[];
}

export function drawExam(entries: Entry[], rules: ExamRules, seed: number): Draw {
  const rnd = seededRandom(seed);
  const tasks: Entry[] = [];
  const tooFew: Draw["tooFew"] = [];
  for (const k of CATEGORIES) {
    const pool = entries.filter((e) => e.category === k);
    const required = rules.count[k];
    if (pool.length < required) tooFew.push({ category: k, required, available: pool.length });
    tasks.push(...shuffle(pool, rnd).slice(0, required));
  }
  return { tasks, tooFew };
}
