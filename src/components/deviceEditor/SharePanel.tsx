"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/Controls";
import { useCatalogs } from "@/components/catalogs/CatalogProvider";
import { CatalogDetailsForm } from "@/components/creator/CatalogDetailsForm";
import { CreatedCatalog } from "@/components/creator/CreatedCatalog";
import type { CreatedCatalogResponse } from "@/lib/catalogApiTypes";
import type { SharedCatalog, StoredCatalog } from "@/lib/catalogLibrary";
import { downloadCatalog } from "@/lib/download";
import { handOverDeviceCatalog, hasPendingOnlineDraft } from "@/lib/editorDrafts";
import { editorPath } from "@/lib/paths";

const REPLACE_ONLINE_DRAFT_QUESTION =
  "Auf diesem Gerät gibt es schon einen unveröffentlichten Entwurf im Online-Editor. Durch den Stand dieses Katalogs ersetzen?";

function ExportSection({ stored }: { stored: StoredCatalog }) {
  return (
    <section aria-labelledby="h-export">
      <h3 id="h-export" className="heading text-lg">
        Als Datei weitergeben
      </h3>
      <p className="text-[15px] mt-1">
        Die Datei kannst du sichern, per Mail oder Messenger weitergeben und auf anderen Geräten unter „Kataloge → Datei
        einlesen“ öffnen. Dafür ist kein Server nötig.
      </p>
      <Button className="mt-2" onClick={() => downloadCatalog(stored.catalog)}>
        Als Datei exportieren
      </Button>
    </section>
  );
}

function SharedStatus({ stored, shared }: { stored: StoredCatalog; shared: SharedCatalog }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  const publishChanges = async () => {
    if ((await hasPendingOnlineDraft(shared.slug)) && !window.confirm(REPLACE_ONLINE_DRAFT_QUESTION)) return;
    setBusy(true);
    try {
      await handOverDeviceCatalog(shared.slug, stored.catalog);
      router.push(editorPath(shared.slug));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <p className="text-[15px]">
        Online bereitgestellt unter der Kennung <strong>{shared.slug}</strong>. Änderungen hier bleiben zunächst auf diesem
        Gerät. Zum Veröffentlichen meldest du dich im Online-Bereich mit dem Bearbeiter-Code an.
      </p>
      <Button kind="primary" className="mt-2" disabled={busy} onClick={publishChanges}>
        Diesen Stand online veröffentlichen
      </Button>
    </div>
  );
}

function OnlineShareForm({ stored }: { stored: StoredCatalog }) {
  const { rememberSharing } = useCatalogs();
  const [open, setOpen] = useState(false);
  const [created, setCreated] = useState<CreatedCatalogResponse | null>(null);

  const onCreated = async (response: CreatedCatalogResponse) => {
    setCreated(response);
    await rememberSharing(stored.key, { slug: response.slug });
  };

  if (created) return <CreatedCatalog created={created} />;
  if (stored.shared) return <SharedStatus stored={stored} shared={stored.shared} />;
  return (
    <div>
      <p className="text-[15px]">
        Für Organisationen, die den Katalog ihren Mitgliedern bereitstellen wollen. Mitglieder schalten ihn mit einem Code frei
        und erhalten neue Versionen automatisch. Der Katalog ist zunächst privat.
      </p>
      {open ? (
        <div className="mt-3">
          <CatalogDetailsForm catalog={stored.catalog} onCreated={onCreated} />
        </div>
      ) : (
        <Button className="mt-2" onClick={() => setOpen(true)}>
          Online bereitstellen …
        </Button>
      )}
    </div>
  );
}

export function SharePanel({ stored }: { stored: StoredCatalog }) {
  return (
    <div className="space-y-8">
      <ExportSection stored={stored} />
      <section aria-labelledby="h-online-share">
        <h3 id="h-online-share" className="heading text-lg">
          Online freigeben
        </h3>
        <div className="mt-1">
          <OnlineShareForm stored={stored} />
        </div>
      </section>
    </div>
  );
}
