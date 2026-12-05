"use client";

import { useState } from "react";
import { Button } from "@/components/Controls";
import { EntriesPanel } from "@/components/catalogEditor/EntriesPanel";
import { GeneralForm } from "@/components/catalogEditor/GeneralForm";
import { useCatalogs } from "@/components/catalogs/CatalogProvider";
import { ErrorList } from "@/components/catalogs/ErrorList";
import { TabBar } from "@/components/forms/TabBar";
import type { StoredCatalog } from "@/lib/catalogLibrary";
import type { Catalog } from "@/lib/schema";
import { SharePanel } from "./SharePanel";

const TABS = [
  { id: "entries", label: "Einträge" },
  { id: "general", label: "Allgemein" },
  { id: "share", label: "Weitergeben" },
] as const;

type TabId = (typeof TABS)[number]["id"];

const SAVED_MESSAGE = "Gespeichert.";

function SaveStatus({ errors }: { errors: string[] }) {
  if (errors.length > 0) return <ErrorList title="Noch nicht gespeichert, bitte ergänzen:" errors={errors} />;
  return <p className="mt-1 text-[15px] text-muted">Nur auf diesem Gerät gespeichert. Änderungen werden automatisch gesichert.</p>;
}

function ActiveState({ stored }: { stored: StoredCatalog }) {
  const { active, activate } = useCatalogs();
  if (active.key === stored.key) return <span className="text-[13px] uppercase tracking-wide text-ok">aktiv</span>;
  return (
    <Button kind="quiet" onClick={() => activate(stored.key)}>
      Zum Lernen aktivieren
    </Button>
  );
}

interface DeviceCatalogWorkspaceProps {
  stored: StoredCatalog;
  catalog: Catalog;
  errors: string[];
  onChange: (catalog: Catalog) => void;
}

export function DeviceCatalogWorkspace({ stored, catalog, errors, onChange }: DeviceCatalogWorkspaceProps) {
  const [tab, setTab] = useState<TabId>("entries");
  return (
    <div className="mt-2">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xl">
          <strong>{catalog.name || "Ohne Namen"}</strong>
        </p>
        <ActiveState stored={stored} />
      </div>
      <SaveStatus errors={errors} />
      <TabBar tabs={TABS} selected={tab} onSelect={setTab} label="Bereiche" />
      <section role="tabpanel" className="mt-4">
        {tab === "entries" && <EntriesPanel catalog={catalog} onChange={onChange} savedMessage={SAVED_MESSAGE} />}
        {tab === "general" && <GeneralForm catalog={catalog} onChange={onChange} />}
        {tab === "share" && <SharePanel stored={stored} />}
      </section>
    </div>
  );
}
