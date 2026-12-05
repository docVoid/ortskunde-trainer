"use client";

import { useState } from "react";
import { CategoryCounts } from "@/components/Category";
import { CatalogDetailsForm } from "@/components/creator/CatalogDetailsForm";
import { CatalogSourcePicker } from "@/components/creator/CatalogSourcePicker";
import { CreatedCatalog } from "@/components/creator/CreatedCatalog";
import type { CreatedCatalogResponse } from "@/lib/catalogApiTypes";
import type { Catalog } from "@/lib/schema";

export default function CreateCatalogPage() {
  const [catalog, setCatalog] = useState<Catalog | null>(null);
  const [created, setCreated] = useState<CreatedCatalogResponse | null>(null);

  return (
    <div>
      <h1 className="heading text-3xl">Katalog erstellen</h1>
      <p className="mt-1 text-[15px]">
        Für Feuerwehren, die ihren Ortskunde-Katalog online bereitstellen wollen. Der Katalog ist zunächst privat und nur mit
        Mitglieder-Code erreichbar.
      </p>
      <div className="mt-5">
        {created ? (
          <CreatedCatalog created={created} />
        ) : catalog ? (
          <>
            <p>
              Grundlage: <strong>{catalog.name}</strong> mit {catalog.entries.length} Einträgen.{" "}
              <button type="button" className="underline underline-offset-2 text-[15px]" onClick={() => setCatalog(null)}>
                Andere Grundlage wählen
              </button>
            </p>
            <CategoryCounts entries={catalog.entries} className="mt-1 mb-4" />
            <CatalogDetailsForm catalog={catalog} onCreated={setCreated} />
          </>
        ) : (
          <CatalogSourcePicker onPick={setCatalog} />
        )}
      </div>
    </div>
  );
}
