"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { fetchCatalog, saveCatalog, type ApiResult } from "@/lib/catalogApi";
import { deleteDraft, loadDraft, saveDraft } from "@/lib/editorDrafts";
import type { Catalog } from "@/lib/schema";

type ReadyDraft = { status: "ready"; catalog: Catalog; published: Catalog; baseVersion: number; serverVersion: number; dirty: boolean };

export type DraftState = { status: "loading" } | { status: "failed"; message: string } | ReadyDraft;

const HTTP_CONFLICT = 409;
const NOT_LOADED_MESSAGE = "Der Katalog ist noch nicht geladen.";

export function useCatalogDraft(slug: string) {
  const [state, setState] = useState<DraftState>({ status: "loading" });
  const stateRef = useRef<DraftState>(state);

  const show = useCallback((next: DraftState) => {
    stateRef.current = next;
    setState(next);
  }, []);

  const readyState = (): ReadyDraft | null => (stateRef.current.status === "ready" ? stateRef.current : null);

  const reload = useCallback(async () => {
    show({ status: "loading" });
    const [loaded, draft] = await Promise.all([fetchCatalog(slug), loadDraft(slug)]);
    if (!loaded.ok) {
      show({ status: "failed", message: loaded.error });
      return;
    }
    const { catalog, version } = loaded.data;
    show({
      status: "ready",
      catalog: draft?.catalog ?? catalog,
      published: catalog,
      baseVersion: draft && !draft.rebaseOnLoad ? draft.baseVersion : version,
      serverVersion: version,
      dirty: !!draft,
    });
  }, [slug, show]);

  useEffect(() => {
    void reload();
  }, [reload]);

  const update = useCallback(
    (catalog: Catalog) => {
      const current = readyState();
      if (!current) return;
      show({ ...current, catalog, dirty: true });
      void saveDraft(slug, { baseVersion: current.baseVersion, catalog });
    },
    [slug, show],
  );

  const discard = useCallback(async () => {
    await deleteDraft(slug);
    await reload();
  }, [slug, reload]);

  const publish = useCallback(
    async (changeNote: string, overwriteVersion?: number): Promise<ApiResult<{ version: number }>> => {
      const current = readyState();
      if (!current) return { ok: false, status: 0, error: NOT_LOADED_MESSAGE };
      const submitted = current.catalog;
      const baseVersion = overwriteVersion ?? current.baseVersion;
      const result = await saveCatalog(slug, { catalog: submitted, baseVersion, changeNote: changeNote.trim() || undefined });
      const latest = readyState();
      if (!latest) return result;
      if (result.ok) {
        const version = result.data.version;
        const editedMeanwhile = latest.catalog !== submitted;
        show({ ...latest, published: submitted, baseVersion: version, serverVersion: version, dirty: editedMeanwhile });
        await (editedMeanwhile ? saveDraft(slug, { baseVersion: version, catalog: latest.catalog }) : deleteDraft(slug));
      } else if (result.status === HTTP_CONFLICT && result.currentVersion) {
        show({ ...latest, serverVersion: result.currentVersion });
      }
      return result;
    },
    [slug, show],
  );

  return { state, update, discard, publish, reload };
}
