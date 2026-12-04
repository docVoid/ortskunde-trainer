import type { Approach } from "@/lib/schema";
import { DirectionPicker } from "./DirectionPicker";

export function StatusBadge({ status }: { status: Approach["status"] }) {
  if (status === "matched")
    return (
      <span className="text-[14px] text-ok border border-ok border-dashed px-1.5" title="Zwei unabhängige Routenplaner wählen dieselben Straßen">
        abgeglichen
      </span>
    );
  return status === "verified" ? (
    <span className="text-[14px] text-ok border border-ok px-1.5">geprüft</span>
  ) : (
    <span className="text-[14px] text-warn border border-warn px-1.5">ungeprüft</span>
  );
}

const SOURCE_LABEL: Record<Approach["source"], string> = {
  sheet: "aus dem Beispielbogen",
  routing: "Routing-Vorschlag",
  manual: "manuell erfasst",
  demo: "Demo",
};

export function StepList({ approach, startName }: { approach: Approach; startName?: string }) {
  return (
    <div>
      <div className="flex flex-wrap items-center gap-2 mb-2">
        <StatusBadge status={approach.status} />
        <span className="text-[14px] text-muted">{SOURCE_LABEL[approach.source]}</span>
      </div>
      {approach.status === "matched" && (
        <p className="text-[15px] text-muted mb-3">
          Automatisch berechnet und mit einem zweiten Routenplaner abgeglichen. Noch nicht von Hand bestätigt.
        </p>
      )}
      {approach.status === "unverified" && (
        <p className="text-[15px] text-warn mb-3">
          Ungeprüfter Vorschlag. Feuerwehranfahrten können abweichen (Sonderrechte, Durchfahrten). Bitte mit den
          Ausbildungsunterlagen abgleichen.
        </p>
      )}
      <ol className="border-t border-rule">
        {startName && (
          <li className="flex items-center gap-3 py-2 border-b border-rule text-muted text-[15px]">
            <span className="w-[7.5rem] shrink-0 text-center">Start</span>
            <span>{startName}</span>
          </li>
        )}
        {approach.steps.map((s, i) => (
          <li key={i} className="flex items-center gap-3 py-2 border-b border-rule">
            <DirectionPicker value={s.direction} size="small" withArrows={i === 0} ariaLabel={`Schritt ${i + 1}`} />
            <span className="min-w-0">
              <span className={i === approach.steps.length - 1 ? "font-semibold" : ""}>{s.label}</span>
              {s.hint && <span className="text-muted"> · {s.hint}</span>}
            </span>
          </li>
        ))}
      </ol>
      {approach.note && <p className="text-[15px] text-muted mt-2">{approach.note}</p>}
    </div>
  );
}
