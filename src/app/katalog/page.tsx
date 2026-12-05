"use client";

import Link from "next/link";
import { useAppData } from "@/components/AppData";
import { AddCatalogOptions } from "@/components/catalogs/AddCatalogOptions";
import { MyCatalogs } from "@/components/catalogs/MyCatalogs";
import type { Approach } from "@/lib/schema";

function ApproachSummary() {
  const { catalog } = useAppData();
  const count = (status: Approach["status"]) => catalog.entries.reduce((sum, e) => sum + e.approaches.filter((a) => a.status === status).length, 0);
  return (
    <p className="text-[15px] text-muted mt-1">
      Aktiv: <strong className="text-ink">{catalog.name}</strong>
      {catalog.asOf && <> · Stand {catalog.asOf}</>}. Anfahrten: {count("verified")} geprüft, {count("matched")} abgeglichen,{" "}
      {count("unverified")} ungeprüft.
    </p>
  );
}

export default function CatalogPage() {
  return (
    <div>
      <h1 className="heading text-3xl">Kataloge</h1>
      <ApproachSummary />

      <section className="mt-6" aria-labelledby="h-mine">
        <h2 id="h-mine" className="heading text-xl">
          Auf diesem Gerät
        </h2>
        <p className="text-[15px] mt-1">Alle Kataloge funktionieren offline. Lernstand und Merkliste gelten je Katalog.</p>
        <MyCatalogs />
      </section>

      <section className="mt-8" aria-labelledby="h-add">
        <h2 id="h-add" className="heading text-xl">
          Katalog hinzufügen
        </h2>
        <AddCatalogOptions />
      </section>

      <section className="mt-8" aria-labelledby="h-publisher">
        <h2 id="h-publisher" className="heading text-xl">
          Für Bearbeitende
        </h2>
        <p className="text-[15px] mt-1">
          Einen online bereitgestellten Katalog mit Kennung und Bearbeiter-Code ändern und neue Versionen veröffentlichen:{" "}
          <Link href="/bearbeiten/" className="underline underline-offset-2">
            Online-Katalog bearbeiten
          </Link>
          .
        </p>
      </section>
    </div>
  );
}
