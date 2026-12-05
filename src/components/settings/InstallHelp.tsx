import { InstallButton } from "./InstallButton";

export function InstallHelp() {
  return (
    <>
      <InstallButton />
      <dl className="mt-1 text-[16px] space-y-2">
        <div>
          <dt className="font-semibold">iPhone und iPad (Safari)</dt>
          <dd>Teilen-Symbol antippen, dann „Zum Home-Bildschirm“.</dd>
        </div>
        <div>
          <dt className="font-semibold">Android (Chrome)</dt>
          <dd>Menü ⋮ öffnen, dann „App installieren“ oder „Zum Startbildschirm hinzufügen“.</dd>
        </div>
      </dl>
      <p className="text-[15px] text-muted mt-2">
        Nach dem ersten Öffnen funktioniert die App offline. Für die Karte ohne Verbindung die Offline-Karte speichern.
      </p>
    </>
  );
}
