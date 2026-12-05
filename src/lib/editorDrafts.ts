"use client";

import { createSerialQueue } from "./serialQueue";
import { load, save } from "./storage";
import type { Catalog } from "./schema";

export interface EditorDraft {
  baseVersion: number;
  catalog: Catalog;
}

type DraftsBySlug = Record<string, EditorDraft>;

const inOrder = createSerialQueue();

async function allDrafts(): Promise<DraftsBySlug> {
  return (await load<DraftsBySlug>("drafts")) ?? {};
}

export function loadDraft(slug: string): Promise<EditorDraft | undefined> {
  return inOrder(async () => (await allDrafts())[slug]);
}

export function saveDraft(slug: string, draft: EditorDraft): Promise<void> {
  return inOrder(async () => save("drafts", { ...(await allDrafts()), [slug]: draft }));
}

export function deleteDraft(slug: string): Promise<void> {
  return inOrder(async () => {
    const drafts = await allDrafts();
    delete drafts[slug];
    await save("drafts", drafts);
  });
}
