"use client";

import { Button } from "@/components/Controls";
import { CategoryCounts } from "@/components/Category";
import { useCatalogs } from "@/components/catalogs/CatalogProvider";
import { EmptyCatalogForm } from "@/components/creator/EmptyCatalogForm";
import type { StoredCatalog } from "@/lib/catalogLibrary";
import type { Catalog } from "@/lib/schema";

function TemplateRow({ stored, onPick }: { stored: StoredCatalog; onPick: (catalog: Catalog) => void }) {
  return (
    <li className="py-3 border-b border-rule flex flex-wrap items-center justify-between gap-3">
      <div>
        <p>
          <strong>{stored.catalog.name}</strong>
        </p>
        <CategoryCounts entries={stored.catalog.entries} />
      </div>
      <Button onClick={() => onPick(stored.catalog)}>Als Vorlage kopieren</Button>
    </li>
  );
}

export function CatalogSourcePicker({ onPick, onCopy }: { onPick: (catalog: Catalog) => void; onCopy: (catalog: Catalog) => void }) {
  const { catalogs } = useCatalogs();
  return (
    <div className="space-y-8">
      <section aria-labelledby="h-empty">
        <h2 id="h-empty" className="heading text-xl">
          Leer beginnen
        </h2>
        <p className="text-[15px] mt-1">Ein neuer Katalog ohne Einträge. Die Einträge legst du danach an.</p>
        <EmptyCatalogForm onCreate={onPick} />
      </section>
      <section aria-labelledby="h-template">
        <h2 id="h-template" className="heading text-xl">
          Vorhandenen Katalog als Vorlage
        </h2>
        <p className="text-[15px] mt-1">
          Eine eigene Kopie eines Katalogs auf diesem Gerät. Das Original bleibt unverändert, Lernstand wird nicht übernommen.
        </p>
        <ul className="mt-2 border-t border-rule">
          {catalogs.map((stored) => (
            <TemplateRow key={stored.key} stored={stored} onPick={onCopy} />
          ))}
        </ul>
      </section>
    </div>
  );
}
