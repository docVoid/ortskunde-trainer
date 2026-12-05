import { describe, expect, it } from "@jest/globals";
import { createSerialQueue } from "./serialQueue";

const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

describe("serial queue", () => {
  it("runs work in the order it was queued, even when earlier work is slower", async () => {
    const enqueue = createSerialQueue();
    const finished: string[] = [];
    await Promise.all([
      enqueue(async () => {
        await delay(20);
        finished.push("first");
      }),
      enqueue(async () => {
        finished.push("second");
      }),
    ]);
    expect(finished).toEqual(["first", "second"]);
  });

  it("keeps going after a failed task", async () => {
    const enqueue = createSerialQueue();
    const failed = enqueue(async () => {
      throw new Error("boom");
    });
    await expect(failed).rejects.toThrow("boom");
    await expect(enqueue(async () => "next")).resolves.toBe("next");
  });
});
