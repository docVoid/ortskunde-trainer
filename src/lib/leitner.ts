
export const BOXES = 5;
export const INTERVAL_DAYS = [0, 1, 3, 7, 16];

export type Exercise = "where" | "name" | "district" | "drive";

export interface Card {
  id: string;
  box: number;
  due: number;
  correct: number;
  wrong: number;
  lastAnswered: number;
  lastCorrect: boolean;
}

const MS_PER_DAY = 24 * 60 * 60 * 1000;
const SOLID_FROM_BOX = 4;

export function cardId(entryId: string, exercise: Exercise): string {
  return `${entryId}:${exercise}`;
}

export function newCard(id: string, now: number): Card {
  return { id, box: 1, due: now, correct: 0, wrong: 0, lastAnswered: 0, lastCorrect: false };
}

export function answerCard(card: Card, correct: boolean, now: number): Card {
  const box = correct ? Math.min(BOXES, card.box + 1) : 1;
  return {
    ...card,
    box,
    due: now + INTERVAL_DAYS[box - 1] * MS_PER_DAY,
    correct: card.correct + (correct ? 1 : 0),
    wrong: card.wrong + (correct ? 0 : 1),
    lastAnswered: now,
    lastCorrect: correct,
  };
}

export type Mastery = "unseen" | "shaky" | "solid";

export function masteryOf(cards: (Card | undefined)[]): Mastery {
  const practiced = cards.filter((k): k is Card => !!k && k.correct + k.wrong > 0);
  if (practiced.length === 0) return "unseen";
  const solid = practiced.every((k) => k.box >= SOLID_FROM_BOX && k.lastCorrect);
  return solid ? "solid" : "shaky";
}

export function sortForPractice(cards: Card[], now: number): Card[] {
  return [...cards].sort((a, b) => {
    const notDue = (k: Card) => (k.due <= now ? 0 : 1);
    return notDue(a) - notDue(b) || a.box - b.box || a.due - b.due;
  });
}
