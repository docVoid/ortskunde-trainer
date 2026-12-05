"use client";

import { useState } from "react";
import { Button, Feedback } from "@/components/Controls";
import type { EditorCatalogInfo } from "@/lib/catalogApiTypes";
import { AccessPanel } from "./AccessPanel";
import { EntriesPanel } from "./EntriesPanel";
import { GeneralForm } from "./GeneralForm";
import { PublishBar } from "./PublishBar";
import { useCatalogDraft } from "./useCatalogDraft";

const TABS = [
  { id: "entries", label: "Einträge" },
  { id: "general", label: "Allgemein" },
  { id: "access", label: "Zugang" },
] as const;

type TabId = (typeof TABS)[number]["id"];

export function EditorWorkspace({ info, onInfo, onLogout }: { info: EditorCatalogInfo; onInfo: (info: EditorCatalogInfo) => void; onLogout: () => void }) {
  const { state, update, discard, publish, reload } = useCatalogDraft(info.slug);
  const [tab, setTab] = useState<TabId>("entries");

  if (state.status === "loading") return <p className="mt-4 text-muted">Lade Katalog …</p>;
  if (state.status === "failed") {
    return (
      <div className="mt-4">
        <Feedback kind="wrong">{state.message}</Feedback>
        <Button className="mt-3" onClick={reload}>
          Erneut laden
        </Button>
      </div>
    );
  }

  return (
    <div className="mt-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p>
          <strong>{state.catalog.name}</strong> <span className="text-muted">· {info.slug}</span>
        </p>
        <Button kind="quiet" onClick={onLogout}>
          Abmelden
        </Button>
      </div>
      <PublishBar
        catalog={state.catalog}
        published={state.published}
        dirty={state.dirty}
        baseVersion={state.baseVersion}
        serverVersion={state.serverVersion}
        onPublish={publish}
        onDiscard={discard}
      />
      <div className="mt-6 flex flex-wrap gap-2" role="tablist" aria-label="Bereiche">
        {TABS.map(({ id, label }) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={tab === id}
            onClick={() => setTab(id)}
            className={`h-10 px-3 border ${tab === id ? "border-ink bg-ink/8 font-semibold" : "border-rule"}`}
          >
            {label}
          </button>
        ))}
      </div>
      <section role="tabpanel" className="mt-4">
        {tab === "entries" && <EntriesPanel catalog={state.catalog} onChange={update} />}
        {tab === "general" && <GeneralForm catalog={state.catalog} onChange={update} />}
        {tab === "access" && <AccessPanel info={info} onInfo={onInfo} />}
      </section>
    </div>
  );
}
