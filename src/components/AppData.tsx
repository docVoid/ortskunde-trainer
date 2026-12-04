"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import rawDemo from "@/data/demo-catalog.json";
import { answerCard, cardId, newCard, type Card, type Exercise } from "@/lib/leitner";
import { catalogSchema, type Entry, type Catalog } from "@/lib/schema";
import {
  load,
  removeKey,
  save,
  DEFAULT_SETTINGS,
  type Settings,
  type ExamHistoryEntry,
} from "@/lib/storage";

export const DEMO_CATALOG: Catalog = catalogSchema.parse(rawDemo);

interface AppDataValue {
  loaded: boolean;
  catalog: Catalog;
  setCatalog: (k: Catalog) => Promise<void>;
  resetToDemo: () => Promise<void>;
  updateEntry: (e: Entry) => Promise<void>;
  entry: (id: string) => Entry | undefined;

  cards: Record<string, Card>;
  recordAnswer: (entryId: string, exercise: Exercise, correct: boolean) => void;
  clearProgress: () => Promise<void>;

  bookmarks: string[];
  toggleBookmark: (id: string) => void;

  settings: Settings;
  updateSettings: (e: Partial<Settings>) => void;

  examHistory: ExamHistoryEntry[];
  addExamResult: (v: ExamHistoryEntry) => void;
}

const Ctx = createContext<AppDataValue | null>(null);

function prefix(k: Catalog) {
  return k.demo ? "demo" : `k:${k.name}`;
}

export function AppDataProvider({ children }: { children: React.ReactNode }) {
  const [loaded, setLoaded] = useState(false);
  const [catalog, setCatalogState] = useState<Catalog>(DEMO_CATALOG);
  const [allCards, setAllCards] = useState<Record<string, Card>>({});
  const [allBookmarks, setAllBookmarks] = useState<Record<string, string[]>>({});
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [examHistory, setExamHistory] = useState<ExamHistoryEntry[]>([]);

  useEffect(() => {
    let active = true;
    (async () => {
      const [k, storedCards, m, e, v] = await Promise.all([
        load<unknown>("catalog"),
        load<Record<string, Card>>("cards"),
        load<Record<string, string[]>>("bookmarks"),
        load<Settings>("settings"),
        load<ExamHistoryEntry[]>("history"),
      ]);
      if (!active) return;
      if (k) {
        const r = catalogSchema.safeParse(k);
        if (r.success) setCatalogState(r.data);
      }
      if (storedCards) setAllCards(storedCards);
      if (m && !Array.isArray(m)) setAllBookmarks(m);
      if (e) setSettings({ ...DEFAULT_SETTINGS, ...e });
      if (v) setExamHistory(v);
      setLoaded(true);
    })();
    return () => {
      active = false;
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

  const p = prefix(catalog);

  const cards = useMemo(() => {
    const r: Record<string, Card> = {};
    for (const [id, card] of Object.entries(allCards)) {
      if (id.startsWith(p + "|")) r[id.slice(p.length + 1)] = card;
    }
    return r;
  }, [allCards, p]);

  const bookmarks = allBookmarks[p] ?? [];

  const setCatalog = useCallback(async (k: Catalog) => {
    setCatalogState(k);
    await save("catalog", k);
  }, []);

  const resetToDemo = useCallback(async () => {
    setCatalogState(DEMO_CATALOG);
    await removeKey("catalog");
  }, []);

  const updateEntry = useCallback(
    async (e: Entry) => {
      const created: Catalog = { ...catalog, entries: catalog.entries.map((x) => (x.id === e.id ? e : x)) };
      setCatalogState(created);
      await save("catalog", created);
    },
    [catalog],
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

  const addExamResult = useCallback((v: ExamHistoryEntry) => {
    setExamHistory((previous) => {
      const created = [v, ...previous].slice(0, 50);
      void save("history", created);
      return created;
    });
  }, []);

  const value: AppDataValue = {
    loaded,
    catalog,
    setCatalog,
    resetToDemo,
    updateEntry,
    entry,
    cards,
    recordAnswer,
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
  if (!w) throw new Error("useAppDaten außerhalb von AppDatenProvider");
  return w;
}
