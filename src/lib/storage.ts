"use client";

import { createStore, del, get, set } from "idb-keyval";

const DATABASE_NAME = "ortskunde-trainer-data";
const STORE_NAME = "data";

const browserStore = typeof indexedDB !== "undefined" ? createStore(DATABASE_NAME, STORE_NAME) : undefined;

export interface Settings {
  theme: "system" | "light" | "dark";
  districtOnSheet: boolean;
  blankMap: boolean;
}

export const DEFAULT_SETTINGS: Settings = {
  theme: "system",
  districtOnSheet: true,
  blankMap: true,
};

export interface ExamHistoryEntry {
  date: number;
  passed: boolean;
  result: Record<string, { correct: number; asked: number }>;
  catalog?: string;
}

type StorageKey = "catalog" | "catalogs" | "activeCatalog" | "drafts" | "cards" | "bookmarks" | "settings" | "history";

export async function load<T>(k: StorageKey): Promise<T | undefined> {
  if (!browserStore) return undefined;
  return get<T>(k, browserStore);
}

export async function save<T>(k: StorageKey, value: T): Promise<void> {
  if (!browserStore) return;
  await set(k, value, browserStore);
}

export async function removeKey(k: StorageKey): Promise<void> {
  if (!browserStore) return;
  await del(k, browserStore);
}


export async function requestPersistentStorage(): Promise<void> {
  if (typeof navigator === "undefined" || !navigator.storage?.persist) return;
  try {
    await navigator.storage.persist();
  } catch {}
}
