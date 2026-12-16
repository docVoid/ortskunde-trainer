import { answerCard, cardId, newCard, type Card, type Exercise } from "./leitner";

const EXAM_EXERCISE: Exercise = "drive";

export interface ExamOutcome {
  entryId: string;
  fulfilled: boolean;
}

interface ExamRecording {
  cardsBefore?: Record<string, Card | null>;
  recordedOutcomes?: Record<string, boolean>;
}

export function recordExamOutcomes(
  recording: ExamRecording,
  outcomes: ExamOutcome[],
  cards: Record<string, Card>,
  answeredAt: number,
) {
  const changed = outcomes.filter((o) => recording.recordedOutcomes?.[o.entryId] !== o.fulfilled);
  if (changed.length === 0) return null;
  const cardsBefore =
    recording.cardsBefore ??
    Object.fromEntries(outcomes.map((o) => [o.entryId, cards[cardId(o.entryId, EXAM_EXERCISE)] ?? null]));
  const updatedCards = changed.map((o) => {
    const before = cardsBefore[o.entryId] ?? newCard(cardId(o.entryId, EXAM_EXERCISE), answeredAt);
    return answerCard(before, o.fulfilled, answeredAt);
  });
  const recordedOutcomes = Object.fromEntries(outcomes.map((o) => [o.entryId, o.fulfilled]));
  return { updatedCards, cardsBefore, recordedOutcomes };
}
