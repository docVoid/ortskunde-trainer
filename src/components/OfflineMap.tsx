"use client";

import { useEffect, useState } from "react";
import { useAppData } from "./AppData";
import { Button } from "./Controls";
import { catalogBounds, containsBox } from "@/lib/catalogBounds";
import { saveOfflineMap, offlineMapStatus, type OfflineMapStatus } from "@/lib/mapStyle";

const BYTES_PER_MEGABYTE = 1_000_000;
const PERCENT = 100;

function areaDescription(status: OfflineMapStatus): string {
  const label = status.region ? `Ausschnitt ${status.region.label}` : "Kartenausschnitt";
  return status.bytes ? `${label}, etwa ${Math.round(status.bytes / BYTES_PER_MEGABYTE)} MB` : label;
}

function CoverageWarning({ status }: { status: OfflineMapStatus }) {
  const { catalog } = useAppData();
  const needed = catalogBounds(catalog);
  if (!status.region || !needed || containsBox(status.region.bounds, needed)) return null;
  return (
    <p className="text-[15px] text-warn mt-1">
      Der Ausschnitt dieser App-Version deckt „{catalog.name}“ nicht vollständig ab. Ohne Verbindung fehlt dort die
      Hintergrundkarte.
    </p>
  );
}

export function OfflineMap() {
  const [offlineStatus, setOfflineStatus] = useState<OfflineMapStatus | null | undefined>(undefined);
  const [running, setRunning] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    offlineMapStatus().then(setOfflineStatus);
  }, []);

  if (offlineStatus === undefined) return null;
  if (offlineStatus === null) return <p className="text-[15px] text-muted mt-1">Für diese Version ist keine Offline-Karte eingerichtet.</p>;

  const done = offlineStatus.saved >= offlineStatus.total;
  const savedPercent = Math.round((offlineStatus.saved / offlineStatus.total) * PERCENT);
  return (
    <div className="mt-2">
      <p className="text-[15px]">
        {done
          ? `${areaDescription(offlineStatus)}: auf diesem Gerät gespeichert.`
          : `${areaDescription(offlineStatus)}. Gespeichert: ${savedPercent} %.`}
      </p>
      <CoverageWarning status={offlineStatus} />
      {!done && (
        <div className="mt-2 flex flex-wrap items-center gap-3">
          <Button
            disabled={running !== null}
            onClick={async () => {
              setError(null);
              setRunning(0);
              try {
                await saveOfflineMap((a) => setRunning(a));
              } catch {
                setError("Das Speichern wurde unterbrochen. Bitte mit Internetverbindung erneut versuchen.");
              }
              setRunning(null);
              setOfflineStatus(await offlineMapStatus());
            }}
          >
            {running === null ? "Offline-Karte speichern" : `Speichere … ${Math.round(running * PERCENT)} %`}
          </Button>
        </div>
      )}
      {error && <p className="text-[15px] text-accent mt-1">{error}</p>}
    </div>
  );
}
