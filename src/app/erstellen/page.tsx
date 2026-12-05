"use client";

import Link from "next/link";
import { CatalogSourcePicker } from "@/components/creator/CatalogSourcePicker";
import { useCreateLocalCatalog } from "@/components/deviceEditor/useCreateLocalCatalog";
import { copiedCatalog } from "@/lib/catalogEditing";

export default function CreateCatalogPage() {
  const createLocalCatalog = useCreateLocalCatalog();
  return (
    <div>
      <Link href="/katalog/" className="text-[15px] text-muted hover:text-ink">
        ← Kataloge
      </Link>
      <h1 className="heading text-3xl mt-1">Neuen Katalog erstellen</h1>
      <p className="mt-1 text-[15px]">
        Der Katalog wird nur auf diesem Gerät gespeichert, ohne Anmeldung und ohne Upload. Später kannst du ihn als Datei
        exportieren oder online für deine Organisation bereitstellen.
      </p>
      <div className="mt-6">
        <CatalogSourcePicker onPick={createLocalCatalog} onCopy={(catalog) => createLocalCatalog(copiedCatalog(catalog))} />
      </div>
    </div>
  );
}
