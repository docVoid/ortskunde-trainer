"use client";

import { Button } from "@/components/Controls";
import { CatalogFileImport } from "@/components/catalogs/CatalogFileImport";
import { useCatalogs } from "@/components/catalogs/CatalogProvider";
import { EmptyCatalogForm } from "@/components/creator/EmptyCatalogForm";
import type { Catalog } from "@/lib/schema";

export function CatalogSourcePicker({ onPick }: { onPick: (catalog: Catalog) => void }) {
  const { active } = useCatalogs();
  return (
    <div className="space-y-6">
      <section aria-labelledby="h-empty">
        <h2 id="h-empty" className="heading text-xl">
          Leer beginnen
        </h2>
        <p className="text-[15px] mt-1">Ein neuer Katalog ohne Einträge. Die Einträge legst du danach im Bearbeiten-Bereich an.</p>
        <EmptyCatalogForm onCreate={onPick} />
      </section>
      <section aria-labelledby="h-file">
        <h2 id="h-file" className="heading text-xl">
          Aus Datei
        </h2>
        <p className="text-[15px] mt-1">Eine Katalogdatei (.katalog.json) im Format dieser App.</p>
        <CatalogFileImport confirmLabel="Diesen Katalog verwenden" onConfirm={onPick} />
      </section>
      {active.origin === "file" && (
        <section aria-labelledby="h-active">
          <h2 id="h-active" className="heading text-xl">
            Aktuellen Katalog verwenden
          </h2>
          <p className="text-[15px] mt-1">„{active.catalog.name}“ ist auf diesem Gerät aus einer Datei eingelesen.</p>
          <Button className="mt-2" onClick={() => onPick(structuredClone(active.catalog))}>
            Diesen Katalog verwenden
          </Button>
        </section>
      )}
    </div>
  );
}
