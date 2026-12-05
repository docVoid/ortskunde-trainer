"use client";

import { useMemo, useState } from "react";
import { Button } from "@/components/Controls";
import { CategoryStripe } from "@/components/Category";
import { ApproachEditor } from "@/components/editor/ApproachEditor";
import { createEntry, withEntry, withoutEntry } from "@/lib/catalogEditing";
import { normalize } from "@/lib/names";
import { CATEGORY_LABEL, type Catalog, type Entry } from "@/lib/schema";
import { EntryForm } from "./EntryForm";

const DEFAULT_NEW_CATEGORY = "green";

function EntryPicker({ catalog, selectedId, onSelect }: { catalog: Catalog; selectedId: string | null; onSelect: (id: string) => void }) {
  const [search, setSearch] = useState("");
  const visible = useMemo(() => {
    const query = normalize(search);
    return catalog.entries.filter((e) => !query || normalize(e.name).includes(query));
  }, [catalog, search]);
  return (
    <div>
      <label htmlFor="entry-search" className="sr-only">
        Eintrag suchen
      </label>
      <input
        id="entry-search"
        type="search"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder="Eintrag suchen"
        className="w-full h-11 px-3 border border-ink bg-surface placeholder:text-muted"
      />
      <ul className="mt-2 max-h-72 overflow-y-auto border border-rule">
        {visible.map((entry) => (
          <li key={entry.id}>
            <button
              type="button"
              onClick={() => onSelect(entry.id)}
              aria-current={entry.id === selectedId ? "true" : undefined}
              className={`w-full flex items-stretch gap-2 text-left px-2 py-2 border-b border-rule ${entry.id === selectedId ? "bg-ink/8 font-semibold" : ""}`}
            >
              <CategoryStripe category={entry.category} />
              <span className="flex-1">{entry.name}</span>
              <span className="text-[14px] text-muted">
                {CATEGORY_LABEL[entry.category]} {entry.number}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

interface SelectedEntryProps {
  catalog: Catalog;
  entry: Entry;
  savedMessage: string;
  onChange: (entry: Entry) => void;
  onRemove: () => void;
}

function SelectedEntry({ catalog, entry, savedMessage, onChange, onRemove }: SelectedEntryProps) {
  return (
    <div className="mt-5 border-t-2 border-ink pt-4">
      <h3 className="heading text-xl">{entry.name}</h3>
      <div className="mt-3">
        <EntryForm key={entry.id} catalog={catalog} entry={entry} onChange={onChange} />
      </div>
      <h4 className="heading text-lg mt-6">Anfahrten</h4>
      <ApproachEditor key={entry.id} entry={entry} savedMessage={savedMessage} onSave={async (approaches) => onChange({ ...entry, approaches })} />
      <Button
        kind="quiet"
        className="mt-6"
        onClick={() => {
          if (window.confirm(`„${entry.name}“ aus dem Katalog entfernen? Lernstände zu diesem Eintrag gehen verloren.`)) onRemove();
        }}
      >
        Eintrag entfernen
      </Button>
    </div>
  );
}

export function EntriesPanel({ catalog, onChange, savedMessage }: { catalog: Catalog; onChange: (catalog: Catalog) => void; savedMessage: string }) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selected = catalog.entries.find((e) => e.id === selectedId) ?? null;

  const add = () => {
    const entry = createEntry(catalog, DEFAULT_NEW_CATEGORY);
    onChange(withEntry(catalog, entry));
    setSelectedId(entry.id);
  };

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
        <p className="text-[15px] text-muted">{catalog.entries.length} Einträge</p>
        <Button onClick={add}>Neuer Eintrag</Button>
      </div>
      <EntryPicker catalog={catalog} selectedId={selectedId} onSelect={setSelectedId} />
      {selected && (
        <SelectedEntry
          catalog={catalog}
          entry={selected}
          savedMessage={savedMessage}
          onChange={(entry) => onChange(withEntry(catalog, entry))}
          onRemove={() => {
            onChange(withoutEntry(catalog, selected.id));
            setSelectedId(null);
          }}
        />
      )}
    </div>
  );
}
