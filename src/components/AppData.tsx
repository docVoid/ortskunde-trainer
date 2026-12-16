"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { useCatalogs } from "@/components/catalogs/CatalogProvider";
import { progressPrefix } from "@/lib/catalogLibrary";
import { examHistoryOf, withExamResult } from "@/lib/examHistory";
import { answerCard, cardId, newCard, type Card, type Exercise } from "@/lib/leitner";
import type { Entry, Catalog } from "@/lib/schema";
import {
  load,
  save,
  DEFAULT_SETTINGS,
  type Settings,
  type ExamHistoryEntry,
} from "@/lib/storage";

interface AppDataValue {
  loaded: boolean;
  catalog: Catalog;
  updateEntry: (e: Entry) => Promise<void>;
  entry: (id: string) => Entry | undefined;

  cards: Record<string, Card>;
  recordAnswer: (entryId: string, exercise: Exercise, correct: boolean) => void;
  saveCards: (updated: Card[]) => void;
  clearProgress: () => Promise<void>;

  bookmarks: string[];
  toggleBookmark: (id: string) => void;

  settings: Settings;
  updateSettings: (e: Partial<Settings>) => void;

  examHistory: ExamHistoryEntry[];
  addExamResult: (v: ExamHistoryEntry) => void;
}

const Ctx = createContext<AppDataValue | null>(null);

export function AppDataProvider({ children }: { children: React.ReactNode }) {
  const { loaded: catalogsLoaded, active, editActiveCatalog } = useCatalogs();
  const catalog = active.catalog;
  const [storageLoaded, setStorageLoaded] = useState(false);
  const [allCards, setAllCards] = useState<Record<string, Card>>({});
  const [allBookmarks, setAllBookmarks] = useState<Record<string, string[]>>({});
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [allExamHistory, setAllExamHistory] = useState<ExamHistoryEntry[]>([]);

  useEffect(() => {
    let mounted = true;
    (async () => {
      const [storedCards, m, e, v] = await Promise.all([
        load<Record<string, Card>>("cards"),
        load<Record<string, string[]>>("bookmarks"),
        load<Settings>("settings"),
        load<ExamHistoryEntry[]>("history"),
      ]);
      if (!mounted) return;
      if (storedCards) setAllCards(storedCards);
      if (m && !Array.isArray(m)) setAllBookmarks(m);
      if (e) setSettings({ ...DEFAULT_SETTINGS, ...e });
      if (v) setAllExamHistory(v);
      setStorageLoaded(true);
    })();
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    const html = document.documentElement;
    const apply = () => {
      const dark =
        settings.theme === "dark" ||
        (settings.theme === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches);
      html.dataset.theme = dark ? "dark" : "light";
    };
    apply();
    try {
      localStorage.setItem("theme", settings.theme);
    } catch {}
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    mq.addEventListener("change", apply);
    return () => mq.removeEventListener("change", apply);
  }, [settings.theme]);

  const loaded = catalogsLoaded && storageLoaded;
  const p = progressPrefix(active);

  const cards = useMemo(() => {
    const r: Record<string, Card> = {};
    for (const [id, card] of Object.entries(allCards)) {
      if (id.startsWith(p + "|")) r[id.slice(p.length + 1)] = card;
    }
    return r;
  }, [allCards, p]);

  const bookmarks = allBookmarks[p] ?? [];

  const updateEntry = useCallback(
    (e: Entry) => editActiveCatalog({ ...catalog, entries: catalog.entries.map((x) => (x.id === e.id ? e : x)) }),
    [catalog, editActiveCatalog],
  );

  const entry = useCallback((id: string) => catalog.entries.find((e) => e.id === id), [catalog]);

  const recordAnswer = useCallback(
    (entryId: string, exercise: Exercise, correct: boolean) => {
      setAllCards((previous) => {
        const id = `${p}|${cardId(entryId, exercise)}`;
        const now = Date.now();
        const created = { ...previous, [id]: answerCard(previous[id] ?? newCard(cardId(entryId, exercise), now), correct, now) };
        void save("cards", created);
        return created;
      });
    },
    [p],
  );

  const saveCards = useCallback(
    (updated: Card[]) => {
      setAllCards((previous) => {
        const created = { ...previous, ...Object.fromEntries(updated.map((card) => [`${p}|${card.id}`, card])) };
        void save("cards", created);
        return created;
      });
    },
    [p],
  );

  const clearProgress = useCallback(async () => {
    setAllCards((previous) => {
      const created = Object.fromEntries(Object.entries(previous).filter(([id]) => !id.startsWith(p + "|")));
      void save("cards", created);
      return created;
    });
  }, [p]);

  const toggleBookmark = useCallback(
    (id: string) => {
      setAllBookmarks((previous) => {
        const list = previous[p] ?? [];
        const created = { ...previous, [p]: list.includes(id) ? list.filter((x) => x !== id) : [...list, id] };
        void save("bookmarks", created);
        return created;
      });
    },
    [p],
  );

  const updateSettings = useCallback((e: Partial<Settings>) => {
    setSettings((previous) => {
      const created = { ...previous, ...e };
      void save("settings", created);
      return created;
    });
  }, []);

  const examHistory = useMemo(() => examHistoryOf(allExamHistory, p), [allExamHistory, p]);

  const addExamResult = useCallback(
    (v: ExamHistoryEntry) => {
      setAllExamHistory((previous) => {
        const created = withExamResult(previous, v, p);
        void save("history", created);
        return created;
      });
    },
    [p],
  );

  const value: AppDataValue = {
    loaded,
    catalog,
    updateEntry,
    entry,
    cards,
    recordAnswer,
    saveCards,
    clearProgress,
    bookmarks,
    toggleBookmark,
    settings,
    updateSettings,
    examHistory,
    addExamResult,
  };

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAppData(): AppDataValue {
  const w = useContext(Ctx);
  if (!w) throw new Error("useAppData outside of AppDataProvider");
  return w;
}
