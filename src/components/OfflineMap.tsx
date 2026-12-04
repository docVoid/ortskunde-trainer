"use client";

import { useEffect, useState } from "react";
import { Button } from "./Controls";
import { saveOfflineMap, offlineMapStatus } from "@/lib/mapStyle";

export function OfflineMap() {
  const [offlineStatus, setOfflineStatus] = useState<{ saved: number; total: number } | null | undefined>(undefined);
  const [running, setRunning] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    offlineMapStatus().then(setOfflineStatus);
  }, []);

  if (offlineStatus === undefined) return null;
  if (offlineStatus === null) return <p className="text-[15px] text-muted mt-1">Für diese Version ist keine Offline-Karte eingerichtet.</p>;

  const done = offlineStatus.saved >= offlineStatus.total;
  return (
    <div className="mt-2">
      <p className="text-[15px]">
        {done
          ? "Die Offline-Karte ist auf diesem Gerät gespeichert."
          : `Ausschnitt Ulm/Neu-Ulm, etwa 17 MB. Gespeichert: ${Math.round((offlineStatus.saved / offlineStatus.total) * 100)} %.`}
      </p>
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
            {running === null ? "Offline-Karte speichern" : `Speichere … ${Math.round(running * 100)} %`}
          </Button>
        </div>
      )}
      {error && <p className="text-[15px] text-accent mt-1">{error}</p>}
    </div>
  );
}
