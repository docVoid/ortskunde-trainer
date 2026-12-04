"use client";

import Link from "next/link";
import { useState } from "react";
import { useAppData } from "@/components/AppData";
import { Button, Feedback, Checkbox, ToggleButton } from "@/components/Controls";
import { CategoryCounts } from "@/components/Category";
import { OfflineMap } from "@/components/OfflineMap";
import { CatalogFileImport } from "@/components/catalogs/CatalogFileImport";
import { useCatalogs } from "@/components/catalogs/CatalogProvider";
import { MyCatalogs } from "@/components/catalogs/MyCatalogs";
import { fileCatalog } from "@/lib/catalogLibrary";
import { downloadCatalog } from "@/lib/download";
import type { Settings } from "@/lib/storage";

const ONLINE_LINKS = [
  { href: "/kataloge/", label: "Öffentliche Kataloge" },
  { href: "/freischalten/", label: "Mit Code freischalten" },
  { href: "/erstellen/", label: "Katalog erstellen" },
  { href: "/bearbeiten/", label: "Online-Katalog bearbeiten" },
];

export default function CatalogPage() {
  const { catalog, settings, updateSettings } = useAppData();
  const { addCatalog } = useCatalogs();
  const [message, setMessage] = useState<string | null>(null);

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
          <Button onClick={() => downloadCatalog(catalog)}>Katalog exportieren</Button>
        </div>
      </section>

      <section className="mt-8" aria-labelledby="h-mine">
        <h2 id="h-mine" className="heading text-xl">
          Meine Kataloge
        </h2>
        <p className="text-[15px] mt-1">
          Alle Kataloge sind auf diesem Gerät gespeichert und funktionieren offline. Lernstand und Merkliste gelten je Katalog.
        </p>
        <MyCatalogs />
      </section>

      <section className="mt-8" aria-labelledby="h-online">
        <h2 id="h-online" className="heading text-xl">
          Online-Kataloge
        </h2>
        <p className="text-[15px] mt-1">
          Feuerwehren können Kataloge online bereitstellen. Öffentliche Kataloge kann jeder abonnieren, private werden mit
          Kennung und Mitglieder-Code freigeschaltet. Mit Verbindung prüft die App, ob es eine neue Version gibt.
        </p>
        <ul className="mt-2 space-y-1.5">
          {ONLINE_LINKS.map(({ href, label }) => (
            <li key={href}>
              <Link href={href} className="underline underline-offset-2">
                {label}
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-8" aria-labelledby="h-import">
        <h2 id="h-import" className="heading text-xl">
          Katalog aus Datei einlesen
        </h2>
        <p className="text-[15px] mt-1">
          Die Datei wird nur auf diesem Gerät gespeichert (im Browser) und funktioniert danach offline. Dabei wird nichts
          hochgeladen.
        </p>
        <CatalogFileImport
          confirmLabel="Übernehmen"
          onConfirm={async (imported) => {
            await addCatalog(fileCatalog(imported));
            setMessage(`„${imported.name}“ ist jetzt aktiv.`);
          }}
        />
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
