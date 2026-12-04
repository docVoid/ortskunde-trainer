"use client";

import { useId } from "react";
import { MapView } from "@/components/MapView";
import { TextField } from "@/components/forms/TextField";
import { canPlacePoint, parseList, withCategory, withPoint } from "@/lib/catalogEditing";
import { CATEGORIES, CATEGORY_LABEL, type Catalog, type Category, type Entry } from "@/lib/schema";

function CategorySelect({ value, onChange }: { value: Category; onChange: (category: Category) => void }) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="block text-[15px] font-semibold">
        Kategorie
      </label>
      <select id={id} value={value} onChange={(e) => onChange(e.target.value as Category)} className="mt-1 h-11 px-2 border border-ink bg-surface">
        {CATEGORIES.map((category) => (
          <option key={category} value={category}>
            {CATEGORY_LABEL[category]}
          </option>
        ))}
      </select>
    </div>
  );
}

function LocationPicker({ catalog, entry, onChange }: { catalog: Catalog; entry: Entry; onChange: (entry: Entry) => void }) {
  const placeable = canPlacePoint(entry);
  return (
    <div>
      <p className="text-[15px] font-semibold">Lage</p>
      <p className="text-[14px] text-muted">
        {placeable
          ? "Auf die Karte tippen, um die Lage als Punkt zu setzen."
          : "Der Straßenverlauf kommt aus der Katalogdatei und wird hier nur angezeigt."}
      </p>
      <MapView
        target={entry.geometry}
        start={catalog.start.point}
        onMapClick={placeable ? (point) => onChange(withPoint(entry, point)) : undefined}
        ariaLabel={`Lage von ${entry.name}`}
      />
    </div>
  );
}

export function EntryForm({ catalog, entry, onChange }: { catalog: Catalog; entry: Entry; onChange: (entry: Entry) => void }) {
  const set = (part: Partial<Entry>) => onChange({ ...entry, ...part });
  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-[1fr_auto_auto]">
        <TextField label="Name" value={entry.name} onValueChange={(name) => set({ name })} required />
        <CategorySelect value={entry.category} onChange={(category) => onChange(withCategory(catalog, entry, category))} />
        <TextField
          label="Nummer"
          type="number"
          min={1}
          value={entry.number}
          onValueChange={(value) => set({ number: Math.max(1, Math.trunc(Number(value)) || 1) })}
          className="w-28"
        />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField label="Ortsteil" value={entry.district ?? ""} onValueChange={(district) => set({ district: district || undefined })} />
        <TextField label="Straße (bei Objekten)" value={entry.street ?? ""} onValueChange={(street) => set({ street: street || undefined })} />
      </div>
      <TextField
        label="Weitere gültige Schreibweisen"
        value={entry.aliases.join(", ")}
        onValueChange={(text) => set({ aliases: parseList(text) })}
        hint="Mit Komma getrennt."
      />
      <LocationPicker catalog={catalog} entry={entry} onChange={onChange} />
    </div>
  );
}
