"use client";

import { MapView } from "@/components/MapView";
import { TextField } from "@/components/forms/TextField";
import type { Catalog } from "@/lib/schema";

const COORDINATE_DIGITS = 6;

export function GeneralForm({ catalog, onChange }: { catalog: Catalog; onChange: (catalog: Catalog) => void }) {
  const set = (part: Partial<Catalog>) => onChange({ ...catalog, ...part });
  const setStart = (part: Partial<Catalog["start"]>) => set({ start: { ...catalog.start, ...part } });
  const [lng, lat] = catalog.start.point;
  return (
    <div className="space-y-4">
      <TextField label="Name des Katalogs" value={catalog.name} onValueChange={(name) => set({ name })} required />
      <TextField label="Stand" value={catalog.asOf ?? ""} onValueChange={(asOf) => set({ asOf: asOf || undefined })} hint="z. B. 2026-12-04" />
      <TextField label="Hinweis" value={catalog.hint ?? ""} onValueChange={(hint) => set({ hint: hint || undefined })} hint="Erscheint unter dem Katalognamen, z. B. Quellen." />
      <fieldset className="border border-rule p-3 space-y-3">
        <legend className="px-1 font-semibold">Wache (Startpunkt aller Anfahrten)</legend>
        <TextField label="Name" value={catalog.start.name} onValueChange={(name) => setStart({ name })} required />
        <TextField label="Hinweis zum ersten Schritt" value={catalog.start.hint ?? ""} onValueChange={(hint) => setStart({ hint: hint || undefined })} />
        <p className="text-[15px]">
          Position: {lat.toFixed(COORDINATE_DIGITS)}, {lng.toFixed(COORDINATE_DIGITS)}. Zum Ändern auf die Karte tippen.
        </p>
        <MapView start={catalog.start.point} marker={catalog.start.point} onMapClick={(point) => setStart({ point })} ariaLabel="Karte zur Wahl der Wache" />
      </fieldset>
    </div>
  );
}
