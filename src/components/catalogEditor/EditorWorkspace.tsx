"use client";

import { useState } from "react";
import { Button, Feedback } from "@/components/Controls";
import { TabBar } from "@/components/forms/TabBar";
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

const DRAFT_SAVED_MESSAGE = "In den Entwurf übernommen. Zum Veröffentlichen oben „Version veröffentlichen“ wählen.";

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
      <TabBar tabs={TABS} selected={tab} onSelect={setTab} label="Bereiche" />
      <section role="tabpanel" className="mt-4">
        {tab === "entries" && <EntriesPanel catalog={state.catalog} onChange={update} savedMessage={DRAFT_SAVED_MESSAGE} />}
        {tab === "general" && <GeneralForm catalog={state.catalog} onChange={update} />}
        {tab === "access" && <AccessPanel info={info} onInfo={onInfo} />}
      </section>
    </div>
  );
}
