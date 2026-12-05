"use client";

import { useState } from "react";
import { Button, Checkbox } from "@/components/Controls";
import { SubmissionErrorMessage } from "@/components/forms/SubmissionErrorMessage";
import { TextField } from "@/components/forms/TextField";
import { useSubmission } from "@/components/forms/useSubmission";
import { createCatalog } from "@/lib/catalogApi";
import type { CreatedCatalogResponse } from "@/lib/catalogApiTypes";
import { fileSafeName } from "@/lib/download";
import type { Catalog } from "@/lib/schema";

const SLUG_FALLBACK = "katalog";

export function CatalogDetailsForm({ catalog, onCreated }: { catalog: Catalog; onCreated: (created: CreatedCatalogResponse) => void }) {
  const { busy, error, submit } = useSubmission();
  const [slug, setSlug] = useState(fileSafeName(catalog.name, SLUG_FALLBACK));
  const [region, setRegion] = useState("");
  const [publisher, setPublisher] = useState("");
  const [rightsConfirmed, setRightsConfirmed] = useState(false);

  const create = async (event: React.FormEvent) => {
    event.preventDefault();
    const created = await submit(() =>
      createCatalog({
        slug,
        region,
        publisher,
        rightsConfirmed: rightsConfirmed as true,
        catalog,
      }),
    );
    if (created) onCreated(created);
  };

  return (
    <form onSubmit={create} className="space-y-4 max-w-xl">
      <TextField
        label="Kennung"
        value={slug}
        onValueChange={setSlug}
        autoCapitalize="none"
        hint="Kurz und eindeutig, z. B. „musterstadt-ff“. Kleinbuchstaben, Ziffern und Bindestriche. Damit wird der Katalog freigeschaltet."
        required
      />
      <TextField label="Region" value={region} onValueChange={setRegion} hint="z. B. „Musterstadt und Umgebung“" required />
      <TextField label="Herausgeber" value={publisher} onValueChange={setPublisher} hint="z. B. „Freiwillige Feuerwehr Musterstadt“" required />
      <Checkbox isOn={rightsConfirmed} onValueChange={setRightsConfirmed} className="items-start">
        <span className="text-[15px]">
          Ich bin berechtigt, diese Inhalte im Namen des Herausgebers hochzuladen. Sie sind nicht als Verschlusssache
          eingestuft und enthalten keine personenbezogenen Daten. Ich räume dem Betreiber das einfache, unentgeltliche Recht
          ein, sie zu speichern und freigeschalteten Nutzern bereitzustellen, nach Freigabe auch allen Nutzern. Ich kann die
          Löschung jederzeit verlangen.
        </span>
      </Checkbox>
      <Button kind="primary" type="submit" disabled={busy || !rightsConfirmed}>
        {busy ? "Lege an …" : "Katalog anlegen"}
      </Button>
      <SubmissionErrorMessage error={error} />
    </form>
  );
}
