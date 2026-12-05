"use client";

import { useState } from "react";
import { Button } from "@/components/Controls";
import { MapView } from "@/components/MapView";
import { TextField } from "@/components/forms/TextField";
import { createEmptyCatalog } from "@/lib/catalogEditing";
import type { Catalog, LngLat } from "@/lib/schema";

const DEFAULT_START_NAME = "Feuerwache";

export function EmptyCatalogForm({ onCreate }: { onCreate: (catalog: Catalog) => void }) {
  const [name, setName] = useState("");
  const [startName, setStartName] = useState(DEFAULT_START_NAME);
  const [startPoint, setStartPoint] = useState<LngLat | null>(null);
  const complete = name.trim() !== "" && startName.trim() !== "" && startPoint !== null;

  const create = (event: React.FormEvent) => {
    event.preventDefault();
    if (startPoint) onCreate(createEmptyCatalog({ name, startName, startPoint }));
  };

  return (
    <form onSubmit={create} className="mt-2 space-y-3 max-w-xl">
      <TextField label="Name des Katalogs" value={name} onValueChange={setName} hint="z. B. „Ortskunde Musterstadt“" required />
      <TextField label="Wache" value={startName} onValueChange={setStartName} hint="Startpunkt aller Anfahrten" required />
      <p className="text-[15px]">
        {startPoint ? "Lage der Wache gesetzt." : "Auf die Karte tippen, um die Lage der Wache zu setzen."} Für eine genaue Lage
        vorher hineinzoomen. Sie lässt sich später im Bearbeiten-Bereich ändern.
      </p>
      <MapView start={startPoint} marker={startPoint} onMapClick={setStartPoint} ariaLabel="Karte zur Wahl der Wache" />
      <Button kind="primary" type="submit" disabled={!complete}>
        Leeren Katalog verwenden
      </Button>
    </form>
  );
}
