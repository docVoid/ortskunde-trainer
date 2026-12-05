"use client";

import { Button, ButtonLink } from "@/components/Controls";
import { CategoryCounts } from "@/components/Category";
import { useCatalogs } from "@/components/catalogs/CatalogProvider";
import { useCreateLocalCatalog } from "@/components/deviceEditor/useCreateLocalCatalog";
import { copiedCatalog } from "@/lib/catalogEditing";
import { DEMO_KEY, isDeviceCatalog, type StoredCatalog } from "@/lib/catalogLibrary";
import { downloadCatalog } from "@/lib/download";
import { deviceCatalogEditorPath } from "@/lib/paths";

const ORIGIN_LABEL: Record<StoredCatalog["origin"], string> = {
  demo: "Demo-Katalog",
  file: "Aus Datei eingelesen · nur auf diesem Gerät",
  local: "Eigener Katalog · nur auf diesem Gerät",
  online: "Online",
};

function originText(stored: StoredCatalog): string {
  if (stored.origin === "online") return `${ORIGIN_LABEL.online} · Kennung ${stored.slug} · Version ${stored.version}`;
  if (stored.shared) return `${ORIGIN_LABEL[stored.origin]} · online bereitgestellt als ${stored.shared.slug}`;
  return ORIGIN_LABEL[stored.origin];
}

function removalQuestion(stored: StoredCatalog): string {
  const name = `„${stored.catalog.name}“ von diesem Gerät entfernen?`;
  if (isDeviceCatalog(stored)) return `${name} Der Katalog ist nur hier gespeichert. Ohne Export geht er verloren.`;
  return `${name} Du kannst ihn später erneut abonnieren.`;
}

function StatusNotes({ stored }: { stored: StoredCatalog }) {
  return (
    <>
      {stored.accessLoss === "revoked" && (
        <p className="text-[15px] text-accent mt-1">
          Zugang abgelaufen. Mit neuem Mitglieder-Code unter „Mit Code freischalten“ erneut freischalten. Die gespeicherte
          Version bleibt nutzbar.
        </p>
      )}
      {stored.accessLoss === "unavailable" && (
        <p className="text-[15px] text-accent mt-1">
          Dieser Katalog ist online nicht mehr verfügbar (entfernt oder nicht mehr öffentlich). Die gespeicherte Version bleibt nutzbar.
        </p>
      )}
      {stored.locallyModified && <p className="text-[15px] text-warn mt-1">Enthält eigene, nur lokal gespeicherte Änderungen.</p>}
    </>
  );
}

function PendingUpdate({ stored }: { stored: StoredCatalog }) {
  const { applyUpdate } = useCatalogs();
  if (!stored.pendingUpdate) return null;
  return (
    <div className="mt-2 flex flex-wrap items-center gap-3">
      <span className="text-[15px]">
        Neue Version {stored.pendingUpdate.version} verfügbar
        {stored.locallyModified ? ". Übernehmen ersetzt deine lokalen Änderungen." : "."}
      </span>
      <Button kind="primary" onClick={() => applyUpdate(stored.key)}>
        Übernehmen
      </Button>
    </div>
  );
}

function CatalogActions({ stored, isActive }: { stored: StoredCatalog; isActive: boolean }) {
  const { activate, removeCatalog } = useCatalogs();
  const createLocalCatalog = useCreateLocalCatalog();
  const editable = isDeviceCatalog(stored);
  const isEditedDemo = stored.key === DEMO_KEY && !!stored.locallyModified;
  return (
    <div className="mt-3 flex flex-wrap gap-2">
      {!isActive && (
        <Button kind="primary" onClick={() => activate(stored.key)}>
          Aktivieren
        </Button>
      )}
      {editable ? (
        <ButtonLink href={deviceCatalogEditorPath(stored.key)}>Bearbeiten</ButtonLink>
      ) : (
        <Button onClick={() => createLocalCatalog(copiedCatalog(stored.catalog))}>Als eigenen Katalog kopieren</Button>
      )}
      <Button kind="quiet" onClick={() => downloadCatalog(stored.catalog)}>
        Exportieren
      </Button>
      {stored.key !== DEMO_KEY && (
        <Button
          kind="quiet"
          onClick={() => {
            if (window.confirm(removalQuestion(stored))) void removeCatalog(stored.key);
          }}
        >
          Entfernen
        </Button>
      )}
      {isEditedDemo && (
        <Button kind="quiet" onClick={() => removeCatalog(DEMO_KEY)}>
          Demo zurücksetzen
        </Button>
      )}
    </div>
  );
}

function CatalogRow({ stored, isActive }: { stored: StoredCatalog; isActive: boolean }) {
  return (
    <li className={`p-3 border ${isActive ? "border-ink border-l-4 border-l-accent" : "border-rule"}`}>
      <p className="flex flex-wrap items-baseline gap-x-2">
        <strong className="text-lg">{stored.catalog.name}</strong>
        {isActive && <span className="text-[13px] uppercase tracking-wide text-ok">aktiv</span>}
      </p>
      <p className="text-[14px] text-muted">{originText(stored)}</p>
      <CategoryCounts entries={stored.catalog.entries} className="mt-1" />
      <StatusNotes stored={stored} />
      <PendingUpdate stored={stored} />
      <CatalogActions stored={stored} isActive={isActive} />
    </li>
  );
}

export function MyCatalogs() {
  const { catalogs, active, checking, checkForUpdates } = useCatalogs();
  const hasOnlineCatalogs = catalogs.some((stored) => stored.origin === "online");
  return (
    <div>
      <ul className="mt-3 space-y-3">
        {catalogs.map((stored) => (
          <CatalogRow key={stored.key} stored={stored} isActive={stored.key === active.key} />
        ))}
      </ul>
      {hasOnlineCatalogs && (
        <Button kind="quiet" className="mt-3" disabled={checking} onClick={() => checkForUpdates(true)}>
          {checking ? "Prüfe …" : "Online-Kataloge auf neue Versionen prüfen"}
        </Button>
      )}
    </div>
  );
}
