"use client";

import { createSerialQueue } from "./serialQueue";
import { load, save } from "./storage";
import type { Catalog } from "./schema";

export interface EditorDraft {
  baseVersion: number;
  catalog: Catalog;
  rebaseOnLoad?: boolean;
}

const UNKNOWN_BASE_VERSION = 0;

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

export async function hasPendingOnlineDraft(slug: string): Promise<boolean> {
  const draft = await loadDraft(slug);
  return !!draft && !draft.rebaseOnLoad;
}

export function handOverDeviceCatalog(slug: string, catalog: Catalog): Promise<void> {
  return saveDraft(slug, { baseVersion: UNKNOWN_BASE_VERSION, catalog, rebaseOnLoad: true });
}
