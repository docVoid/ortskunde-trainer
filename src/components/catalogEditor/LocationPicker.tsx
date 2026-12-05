"use client";

import { useState } from "react";
import { Button, ToggleButton } from "@/components/Controls";
import { MapView } from "@/components/MapView";
import { locationKindOf, withPoint, withStreet, withoutGeometry, type LocationKind } from "@/lib/catalogEditing";
import type { Catalog, Entry } from "@/lib/schema";
import type { StreetPick } from "@/lib/streetPicking";

const KIND_LABEL: Record<LocationKind, string> = {
  street: "Straße",
  object: "Objekt (Punkt)",
};

const KIND_HELP: Record<LocationKind, string> = {
  street:
    "Auf die Straße tippen: Der ganze zusammenhängende Verlauf mit diesem Namen wird markiert. Teile außerhalb des Kartenausschnitts durch erneutes Tippen auf dieselbe Straße ergänzen.",
  object: "Auf die Karte tippen, um die Lage des Gebäudes oder Objekts als Punkt zu setzen.",
};

const PICK_PROBLEM: Record<Exclude<StreetPick["kind"], "street">, string> = {
  zoomIn: "Bitte näher heranzoomen, um eine Straße zu wählen.",
  noStreet: "Dort wurde keine Straße mit Namen gefunden. Genauer auf die Straße tippen.",
};

function KindChoice({ kind, onChange }: { kind: LocationKind; onChange: (kind: LocationKind) => void }) {
  return (
    <div role="group" aria-label="Art der Lage" className="flex flex-wrap gap-2 mt-1">
      {(Object.keys(KIND_LABEL) as LocationKind[]).map((option) => (
        <ToggleButton key={option} isOn={kind === option} onClick={() => onChange(option)}>
          {KIND_LABEL[option]}
        </ToggleButton>
      ))}
    </div>
  );
}

export function LocationPicker({ catalog, entry, onChange }: { catalog: Catalog; entry: Entry; onChange: (entry: Entry) => void }) {
  const [kind, setKind] = useState<LocationKind>(() => locationKindOf(entry));
  const [problem, setProblem] = useState<string | null>(null);

  const pickStreet = (pick: StreetPick) => {
    if (pick.kind !== "street") return setProblem(PICK_PROBLEM[pick.kind]);
    setProblem(null);
    onChange(withStreet(entry, pick.name, pick.geometry));
  };

  return (
    <div>
      <p className="text-[15px] font-semibold">Lage</p>
      <KindChoice kind={kind} onChange={setKind} />
      <p className="text-[14px] text-muted mt-2">{KIND_HELP[kind]}</p>
      {problem && (
        <p role="status" className="text-[14px] mt-1">
          {problem}
        </p>
      )}
      <div className="mt-2">
        <MapView
          target={entry.geometry}
          start={catalog.start.point}
          onMapClick={kind === "object" ? (point) => onChange(withPoint(entry, point)) : undefined}
          onStreetPick={kind === "street" ? pickStreet : undefined}
          ariaLabel={`Lage von ${entry.name}`}
        />
      </div>
      {entry.geometry && (
        <Button kind="quiet" className="mt-2" onClick={() => onChange(withoutGeometry(entry))}>
          Lage entfernen
        </Button>
      )}
    </div>
  );
}
