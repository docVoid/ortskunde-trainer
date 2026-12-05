"use client";

import { Button } from "@/components/Controls";
import { useCatalogs } from "@/components/catalogs/CatalogProvider";
import { DEMO_KEY, type StoredCatalog } from "@/lib/catalogLibrary";

const ORIGIN_LABEL: Record<StoredCatalog["origin"], string> = {
  demo: "Demo",
  file: "aus Datei",
  online: "online",
};

function originText(stored: StoredCatalog): string {
  if (stored.origin !== "online") return ORIGIN_LABEL[stored.origin];
  return `${ORIGIN_LABEL.online} · Kennung ${stored.slug} · Version ${stored.version}`;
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

function CatalogRow({ stored, isActive }: { stored: StoredCatalog; isActive: boolean }) {
  const { activate, removeCatalog } = useCatalogs();
  const isEditedDemo = stored.key === DEMO_KEY && !!stored.locallyModified;
  const removable = stored.key !== DEMO_KEY;
  return (
    <li className="py-3 border-b border-rule">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p>
          <strong>{stored.catalog.name}</strong>
          {isActive && <span className="ml-2 text-[13px] uppercase tracking-wide text-ok">aktiv</span>}
        </p>
        <p className="text-[14px] text-muted">{originText(stored)}</p>
      </div>
      <StatusNotes stored={stored} />
      <PendingUpdate stored={stored} />
      <div className="mt-2 flex flex-wrap gap-2">
        {!isActive && <Button onClick={() => activate(stored.key)}>Aktivieren</Button>}
        {removable && (
          <Button kind="quiet" onClick={() => removeCatalog(stored.key)}>
            Vom Gerät entfernen
          </Button>
        )}
        {isEditedDemo && (
          <Button kind="quiet" onClick={() => removeCatalog(DEMO_KEY)}>
            Demo zurücksetzen
          </Button>
        )}
      </div>
    </li>
  );
}

export function MyCatalogs() {
  const { catalogs, active, checking, checkForUpdates } = useCatalogs();
  const hasOnlineCatalogs = catalogs.some((stored) => stored.origin === "online");
  return (
    <div>
      <ul className="mt-2 border-t border-rule">
        {catalogs.map((stored) => (
          <CatalogRow key={stored.key} stored={stored} isActive={stored.key === active.key} />
        ))}
      </ul>
      {hasOnlineCatalogs && (
        <Button kind="quiet" className="mt-3" disabled={checking} onClick={() => checkForUpdates(true)}>
          {checking ? "Prüfe …" : "Auf neue Versionen prüfen"}
        </Button>
      )}
    </div>
  );
}
