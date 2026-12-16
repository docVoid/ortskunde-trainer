import { describe, expect, it } from "@jest/globals";
import { recordExamOutcomes } from "./examRecording";
import { answerCard, newCard } from "./leitner";

const ANSWERED_AT = 1_000;
const earlier = answerCard(newCard("a:drive", 0), true, 0);
const outcomes = [
  { entryId: "a", fulfilled: true },
  { entryId: "b", fulfilled: false },
];

describe("exam recording", () => {
  const first = recordExamOutcomes({}, outcomes, { "a:drive": earlier }, ANSWERED_AT)!;

  it("answers every task once", () => {
    expect(first.updatedCards).toEqual([
      answerCard(earlier, true, ANSWERED_AT),
      answerCard(newCard("b:drive", ANSWERED_AT), false, ANSWERED_AT),
    ]);
  });

  it("does nothing while the outcomes stay the same", () => {
    expect(recordExamOutcomes(first, outcomes, {}, ANSWERED_AT)).toBeNull();
  });

  it("corrects a changed rating without counting the exam twice", () => {
    const corrected = [{ entryId: "a", fulfilled: false }, outcomes[1]];
    const second = recordExamOutcomes(first, corrected, { "a:drive": first.updatedCards[0] }, ANSWERED_AT)!;
    expect(second.updatedCards).toEqual([answerCard(earlier, false, ANSWERED_AT)]);
  });
});
