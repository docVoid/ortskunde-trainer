import { cardId, newCard, sortForPractice, type Card, type Exercise } from "./leitner";
import type { Entry } from "./schema";
import { shuffle, seededRandom } from "./draw";

export const EXERCISES: Exercise[] = ["where", "name", "district", "drive"];

export const EXERCISE_LABEL: Record<Exercise, string> = {
  where: "Wo liegt das?",
  name: "Wie heißt die markierte Straße?",
  district: "Welcher Ortsteil?",
  drive: "Fahrt üben",
};

export const EXERCISE_DESCRIPTION: Record<Exercise, string> = {
  where: "Name lesen und auf der Karte ohne Beschriftung tippen, wo das Ziel liegt.",
  name: "Eine Straße ist auf der Karte markiert. Namen eintippen.",
  district: "Zu einem Namen den richtigen Ortsteil wählen.",
  drive: "Vom Startpunkt aus Schritt für Schritt Richtung wählen und die nächste Straße nennen.",
};

export function isSuitable(e: Entry, u: Exercise): boolean {
  switch (u) {
    case "where":
      return !!e.geometry;
    case "name":
      return !!e.geometry && e.geometry.type !== "Point";
    case "district":
      return !!e.district;
    case "drive":
      return e.approaches.length > 0;
  }
}

export function buildRound(
  entries: Entry[],
  exercise: Exercise,
  cards: Record<string, Card>,
  count: number,
  now: number,
  seed = now,
): Entry[] {
  const candidates = shuffle(
    entries.filter((e) => isSuitable(e, exercise)),
    seededRandom(seed),
  );
  const withCard = candidates.map((e) => cards[cardId(e.id, exercise)] ?? newCard(cardId(e.id, exercise), now));
  const sorted = sortForPractice(withCard, now);
  const byId = new Map(candidates.map((e) => [cardId(e.id, exercise), e]));
  return sorted.slice(0, count).map((k) => byId.get(k.id)!);
}

export function answerOptions(correct: string, allItems: string[], rnd: () => number, n = 4): string[] {
  const others = shuffle(
    [...new Set(allItems)].filter((x) => x !== correct),
    rnd,
  ).slice(0, n - 1);
  return shuffle([correct, ...others], rnd);
}
