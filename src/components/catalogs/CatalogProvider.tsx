"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import rawDemo from "@/data/demo-catalog.json";
import { checkForUpdate } from "@/lib/catalogApi";
import {
  acceptPendingUpdate,
  canApplyAutomatically,
  demoCatalog,
  isUpdateCheckDue,
  migrateLegacyCatalog,
  upsertCatalog,
  withEditedCatalog,
  withoutCatalog,
  withSharing,
  withUpdateResults,
  DEMO_KEY,
  type CheckedCatalog,
  type SharedCatalog,
  type StoredCatalog,
} from "@/lib/catalogLibrary";
import { catalogSchema, type Catalog } from "@/lib/schema";
import { load, removeKey, save } from "@/lib/storage";

export const DEMO_CATALOG: Catalog = catalogSchema.parse(rawDemo);
const DEMO_ENTRY = demoCatalog(DEMO_CATALOG);

interface CatalogContextValue {
  loaded: boolean;
  catalogs: StoredCatalog[];
  active: StoredCatalog;
  checking: boolean;
  activate: (key: string) => Promise<void>;
  addCatalog: (stored: StoredCatalog) => Promise<void>;
  removeCatalog: (key: string) => Promise<void>;
  editActiveCatalog: (catalog: Catalog) => Promise<void>;
  editCatalog: (key: string, catalog: Catalog) => Promise<void>;
  rememberSharing: (key: string, shared: SharedCatalog) => Promise<void>;
  applyUpdate: (key: string) => Promise<void>;
  checkForUpdates: (force?: boolean) => Promise<void>;
}

const CatalogContext = createContext<CatalogContextValue | null>(null);

function withValidCatalogs(list: StoredCatalog[]): StoredCatalog[] {
  return list.flatMap((stored) => {
    const parsed = catalogSchema.safeParse(stored.catalog);
    return parsed.success ? [{ ...stored, catalog: parsed.data }] : [];
  });
}

async function loadLibrary(): Promise<{ list: StoredCatalog[]; activeKey: string }> {
  const [storedList, storedActiveKey, legacy] = await Promise.all([
    load<StoredCatalog[]>("catalogs"),
    load<string>("activeCatalog"),
    load<unknown>("catalog"),
  ]);
  let list = withValidCatalogs(storedList ?? []);
  let activeKey = storedActiveKey ?? DEMO_KEY;
  if (legacy !== undefined) {
    const migrated = migrateLegacyCatalog(legacy);
    if (migrated) {
      list = upsertCatalog(list, migrated);
      activeKey = storedActiveKey ?? migrated.key;
    }
    await Promise.all([save("catalogs", list), save("activeCatalog", activeKey), removeKey("catalog")]);
  }
  list = list.map((stored) => (canApplyAutomatically(stored) ? acceptPendingUpdate(stored) : stored));
  return { list, activeKey };
}

export function CatalogProvider({ children }: { children: React.ReactNode }) {
  const [loaded, setLoaded] = useState(false);
  const [list, setList] = useState<StoredCatalog[]>([]);
  const [activeKey, setActiveKey] = useState(DEMO_KEY);
  const [checking, setChecking] = useState(false);
  const listRef = useRef<StoredCatalog[]>([]);
  const checkingRef = useRef(false);

  const commitList = useCallback(async (next: StoredCatalog[]) => {
    listRef.current = next;
    setList(next);
    await save("catalogs", next);
  }, []);

  const commitActiveKey = useCallback(async (key: string) => {
    setActiveKey(key);
    await save("activeCatalog", key);
  }, []);

  const checkForUpdates = useCallback(
    async (force = false) => {
      if (checkingRef.current) return;
      const now = Date.now();
      const due = listRef.current.filter((stored) => stored.origin === "online" && (force || isUpdateCheckDue(stored, now)));
      if (due.length === 0) return;
      checkingRef.current = true;
      setChecking(true);
      try {
        const checked: CheckedCatalog[] = [];
        for (const stored of due) checked.push({ key: stored.key, result: await checkForUpdate(stored) });
        await commitList(withUpdateResults(listRef.current, checked, Date.now()));
      } finally {
        checkingRef.current = false;
        setChecking(false);
      }
    },
    [commitList],
  );

  useEffect(() => {
    let active = true;
    loadLibrary().then(({ list: loadedList, activeKey: loadedKey }) => {
      if (!active) return;
      listRef.current = loadedList;
      setList(loadedList);
      setActiveKey(loadedList.some((stored) => stored.key === loadedKey) ? loadedKey : DEMO_KEY);
      setLoaded(true);
      void save("catalogs", loadedList);
      void checkForUpdates();
    });
    return () => {
      active = false;
    };
  }, [checkForUpdates]);

  useEffect(() => {
    const checkWhenVisible = () => {
      if (document.visibilityState === "visible") void checkForUpdates();
    };
    const checkWhenOnline = () => void checkForUpdates();
    window.addEventListener("online", checkWhenOnline);
    document.addEventListener("visibilitychange", checkWhenVisible);
    return () => {
      window.removeEventListener("online", checkWhenOnline);
      document.removeEventListener("visibilitychange", checkWhenVisible);
    };
  }, [checkForUpdates]);

  const catalogs = useMemo(() => {
    const demo = list.find((stored) => stored.key === DEMO_KEY) ?? DEMO_ENTRY;
    return [demo, ...list.filter((stored) => stored.key !== DEMO_KEY)];
  }, [list]);
  const active = catalogs.find((stored) => stored.key === activeKey) ?? DEMO_ENTRY;

  const activate = useCallback((key: string) => commitActiveKey(key), [commitActiveKey]);

  const addCatalog = useCallback(
    async (stored: StoredCatalog) => {
      await commitList(upsertCatalog(listRef.current, stored));
      await commitActiveKey(stored.key);
    },
    [commitList, commitActiveKey],
  );

  const removeCatalog = useCallback(
    async (key: string) => {
      await commitList(withoutCatalog(listRef.current, key));
      if (key === activeKey) await commitActiveKey(DEMO_KEY);
    },
    [commitList, commitActiveKey, activeKey],
  );

  const findStored = useCallback(
    (key: string) => listRef.current.find((stored) => stored.key === key) ?? (key === DEMO_KEY ? DEMO_ENTRY : undefined),
    [],
  );

  const editCatalog = useCallback(
    async (key: string, catalog: Catalog) => {
      const current = findStored(key);
      if (current) await commitList(upsertCatalog(listRef.current, withEditedCatalog(current, catalog)));
    },
    [commitList, findStored],
  );

  const editActiveCatalog = useCallback((catalog: Catalog) => editCatalog(activeKey, catalog), [editCatalog, activeKey]);

  const rememberSharing = useCallback(
    async (key: string, shared: SharedCatalog) => {
      const current = findStored(key);
      if (current) await commitList(upsertCatalog(listRef.current, withSharing(current, shared)));
    },
    [commitList, findStored],
  );

  const applyUpdate = useCallback(
    async (key: string) => {
      const current = listRef.current.find((stored) => stored.key === key);
      if (current) await commitList(upsertCatalog(listRef.current, acceptPendingUpdate(current)));
    },
    [commitList],
  );

  const value: CatalogContextValue = {
    loaded,
    catalogs,
    active,
    checking,
    activate,
    addCatalog,
    removeCatalog,
    editActiveCatalog,
    editCatalog,
    rememberSharing,
    applyUpdate,
    checkForUpdates,
  };

  return <CatalogContext.Provider value={value}>{children}</CatalogContext.Provider>;
}

export function useCatalogs(): CatalogContextValue {
  const context = useContext(CatalogContext);
  if (!context) throw new Error("useCatalogs outside of CatalogProvider");
  return context;
}
