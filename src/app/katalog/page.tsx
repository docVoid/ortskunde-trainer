"use client";

import { useRef, useState } from "react";
import { useAppData } from "@/components/AppData";
import { Button, Feedback, Checkbox, ToggleButton } from "@/components/Controls";
import { CategoryCounts } from "@/components/Category";
import { OfflineMap } from "@/components/OfflineMap";
import { replaceUmlauts } from "@/lib/names";
import { validateCatalog, type Catalog } from "@/lib/schema";
import type { Settings } from "@/lib/storage";

function fileName(k: Catalog) {
  const base = replaceUmlauts(k.name.toLowerCase())
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  return `${base || "katalog"}.katalog.json`;
}

export default function CatalogPage() {
  const { catalog, setCatalog, resetToDemo, settings, updateSettings } = useAppData();
  const file = useRef<HTMLInputElement>(null);
  const [errors, setErrors] = useState<string[] | null>(null);
  const [preview, setPreview] = useState<Catalog | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const importFile = async (f: File | undefined) => {
    setErrors(null);
    setPreview(null);
    setMessage(null);
    if (!f) return;
    let data: unknown;
    try {
      data = JSON.parse(await f.text());
    } catch {
      setErrors(["Die Datei ist kein gültiges JSON. Bitte die exportierte Katalogdatei (.katalog.json) wählen."]);
      return;
    }
    const r = validateCatalog(data);
    if (r.ok) setPreview(r.catalog);
    else setErrors(r.errors);
  };

  const exportCatalog = () => {
    const blob = new Blob([JSON.stringify(catalog, null, 1)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = fileName(catalog);
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const approachStatusCount = (st: string) => catalog.entries.reduce((s, e) => s + e.approaches.filter((a) => a.status === st).length, 0);

  return (
    <div>
      <h1 className="heading text-3xl">Katalog und Einstellungen</h1>

      <section className="mt-5" aria-labelledby="h-current">
        <h2 id="h-current" className="heading text-xl">
          Aktueller Katalog
        </h2>
        <p className="mt-1">
          <strong>{catalog.name}</strong>
          {catalog.asOf && <span className="text-muted"> · Stand {catalog.asOf}</span>}
        </p>
        {catalog.hint && <p className="text-[15px] text-muted mt-1">{catalog.hint}</p>}
        <CategoryCounts entries={catalog.entries} className="mt-2" />
        <p className="text-[15px] text-muted mt-1">
          Anfahrten: {approachStatusCount("verified")} geprüft, {approachStatusCount("matched")} abgeglichen, {approachStatusCount("unverified")} ungeprüft.
        </p>
        <div className="mt-3 flex flex-wrap gap-3">
          <Button onClick={exportCatalog}>Katalog exportieren</Button>
          {!catalog.demo && (
            <Button
              kind="quiet"
              onClick={async () => {
                await resetToDemo();
                setMessage("Demo-Katalog wieder aktiv. Dein Lernstand zum eigenen Katalog bleibt gespeichert.");
              }}
            >
              Zum Demo-Katalog wechseln
            </Button>
          )}
        </div>
      </section>

      <section className="mt-8" aria-labelledby="h-import">
        <h2 id="h-import" className="heading text-xl">
          Eigenen Katalog einlesen
        </h2>
        <p className="text-[15px] mt-1">
          Die Datei wird nur auf diesem Gerät gespeichert (im Browser) und funktioniert danach offline. Nichts wird
          hochgeladen.
        </p>
        <input
          ref={file}
          type="file"
          accept=".json,application/json"
          className="sr-only"
          id="catalog-file"
          onChange={(e) => importFile(e.target.files?.[0])}
        />
        <label htmlFor="catalog-file" className="mt-3 h-12 px-5 inline-flex items-center border border-ink cursor-pointer hover:bg-ink/5">
          Datei wählen …
        </label>

        {errors && (
          <div className="mt-3">
            <Feedback kind="wrong">
              <p className="font-semibold">Die Datei konnte nicht übernommen werden:</p>
              <ul className="list-disc pl-5 mt-1 text-[15px]">
                {errors.map((f, i) => (
                  <li key={i}>{f}</li>
                ))}
              </ul>
            </Feedback>
          </div>
        )}
        {preview && (
          <div className="mt-3 border border-rule p-3">
            <p>
              <strong>{preview.name}</strong> mit {preview.entries.length} Einträgen
              {preview.asOf ? `, Stand ${preview.asOf}` : ""}.
            </p>
            <CategoryCounts entries={preview.entries} className="mt-1" />
            <div className="mt-3 flex gap-3">
              <Button
                kind="primary"
                onClick={async () => {
                  await setCatalog(preview);
                  setPreview(null);
                  if (file.current) file.current.value = "";
                  setMessage(`„${preview.name}“ ist jetzt aktiv.`);
                }}
              >
                Übernehmen
              </Button>
              <Button onClick={() => setPreview(null)}>Verwerfen</Button>
            </div>
          </div>
        )}
        {message && (
          <div className="mt-3">
            <Feedback kind="correct">{message}</Feedback>
          </div>
        )}
      </section>

      <section className="mt-8" aria-labelledby="h-settings">
        <h2 id="h-settings" className="heading text-xl">
          Einstellungen
        </h2>
        <fieldset className="mt-2">
          <legend className="text-[15px] text-muted mb-1">Darstellung</legend>
          <div className="flex flex-wrap gap-2">
            {(
              [
                ["system", "wie System"],
                ["light", "hell"],
                ["dark", "dunkel"],
              ] as [Settings["theme"], string][]
            ).map(([w, l]) => (
              <ToggleButton key={w} isOn={settings.theme === w} onClick={() => updateSettings({ theme: w })}>
                {l}
              </ToggleButton>
            ))}
          </div>
        </fieldset>
        <Checkbox className="mt-4" isOn={settings.blankMap} onValueChange={(isOn) => updateSettings({ blankMap: isOn })}>
          Beim Lernen Karte ohne Straßennamen
        </Checkbox>
        <Checkbox className="mt-3" isOn={settings.districtOnSheet} onValueChange={(isOn) => updateSettings({ districtOnSheet: isOn })}>
          Ortsteil im Prüfungsbogen anzeigen
        </Checkbox>
      </section>

      <section className="mt-8" aria-labelledby="h-offline">
        <h2 id="h-offline" className="heading text-xl">
          Offline-Karte
        </h2>
        <p className="text-[15px] text-muted mt-1">
          Online zeigt die App basemap.de. Ohne Verbindung wird ein eigener Kartenausschnitt auf OpenStreetMap-Basis
          verwendet. Damit er unterwegs sicher verfügbar ist, hier einmal speichern.
        </p>
        <OfflineMap />
      </section>

      <section className="mt-8" aria-labelledby="h-install">
        <h2 id="h-install" className="heading text-xl">
          Als App installieren
        </h2>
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
      </section>

      <section className="mt-8" aria-labelledby="h-sources">
        <h2 id="h-sources" className="heading text-xl">
          Quellen und Lizenzen
        </h2>
        <ul className="mt-1 text-[15px] space-y-1.5 list-disc pl-5">
          <li>
            Online-Karte: basemap.de Web Vektor, © GeoBasis-DE /{" "}
            <a className="underline" href="https://www.bkg.bund.de" target="_blank" rel="noopener">
              BKG
            </a>{" "}
            ({new Date().getFullYear()}),{" "}
            <a className="underline" href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">
              CC BY 4.0
            </a>
            . Darstellung verändert: Beschriftungen werden für Übungen ausgeblendet, Ziele hervorgehoben.
          </li>
          <li>
            Straßenverläufe und Routing-Vorschläge: ©{" "}
            <a className="underline" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">
              OpenStreetMap-Mitwirkende
            </a>
            , ODbL. Routen berechnet mit OSRM, gegengeprüft mit Valhalla.
          </li>
          <li>
            Offline-Karte: ©{" "}
            <a className="underline" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">
              OpenStreetMap-Mitwirkende
            </a>
            , ODbL, aufbereitet mit{" "}
            <a className="underline" href="https://protomaps.com" target="_blank" rel="noopener">
              Protomaps
            </a>
            . Schriften Noto Sans (SIL Open Font License).
          </li>
          <li>Schriften: Barlow und Barlow Condensed, SIL Open Font License.</li>
          <li>Programmcode: MIT-Lizenz.</li>
        </ul>
      </section>

    </div>
  );
}
