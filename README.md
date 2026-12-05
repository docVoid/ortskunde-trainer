# Ortskunde-Trainer

Lern-Web-App für schriftliche Ortskundeprüfungen von Maschinistinnen und Maschinisten: nachschlagen, mit Karteikarten lernen, Anfahrten Schritt für Schritt üben und eine Prüfung unter Zeitdruck simulieren. Die App läuft im Browser, lässt sich auf dem Handy als App installieren und funktioniert offline.

> Maßgeblich sind immer die Unterlagen der eigenen Ausbildung.

Der Trainer ist generisch. Im Repository liegt nur ein kleiner, frei gewählter **Demo-Katalog** mit zwölf Beispielzielen. Echte Kataloge kommen auf drei Wegen auf das Gerät:

- **Selbst erstellt:** leer oder mit einem vorhandenen Katalog als Vorlage. Der Katalog liegt nur im Browser, lässt sich vollständig bearbeiten, als Datei exportieren und bei Bedarf später online bereitstellen.
- **Als Datei:** einmalig einlesen. Die Datei wird nur im Browser gespeichert (IndexedDB) und nirgends hochgeladen.
- **Online:** Organisationen (z. B. Feuerwehren oder Rettungsdienste) stellen einen Katalog bereit und pflegen ihn dort. Öffentliche Kataloge kann jeder abonnieren, private werden mit Kennung und Mitglieder-Code freigeschaltet. Auch online bezogene Kataloge liegen danach auf dem Gerät und funktionieren offline. Mit Verbindung prüft die App auf neue Versionen.

<!-- TODO Screenshots (nur Demo-Daten): docs/nachschlagen.png, docs/fahrt.png, docs/pruefung.png -->

## Funktionen

- **Nachschlagen:** Suche, Filter nach Kategorie und Ortsteil, Merkliste. Die Detailansicht zeigt Karte und Anfahrt als Schrittliste im Stil des Prüfungsbogens.
- **Lernen:** Karteikarten nach dem Leitner-System. Drei Übungen:
  - „Wo liegt das?“ auf einer Karte ohne Beschriftung
  - „Wie heißt die markierte Straße?“
  - „Welcher Ortsteil?“
- **Fahrt üben:** vom Startpunkt aus Richtung ankreuzen und nächste Straße nennen. Drei Hilfestufen: Anfangsbuchstabe, Auswahl, Lösung.
- **Prüfung:**
  - Ziehung nach Kategorien (Standard 8/4/4/2) mit Timer (Standard 45 Minuten), Bogen wie im Original, ohne Karte und ohne Autovervollständigung.
  - Die Auswertung gilt je Kategorie. Deine Route steht neben der Referenzroute, und du kannst jede Aufgabe selbst als „Ziel erreicht“ werten.
- **Fortschritt:** sicher / wackelig / neu je Kategorie, „Schwache zuerst üben“, Verlauf der Probeprüfungen.
- **Routen-Editor:** Schritte ändern und sortieren, Richtung setzen, Notiz ergänzen, als „geprüft“ markieren, Katalog exportieren.
- **Kataloge (`/katalog/`):** mehrere Kataloge auf einem Gerät, Lernstand und Merkliste je Katalog. Eigene Kataloge erstellen (`/erstellen/`) und auf dem Gerät bearbeiten (`/katalog/bearbeiten/`), exportieren oder online bereitstellen.
- **Einstellungen (`/einstellungen/`):** Darstellung, Offline-Karte, Installation, Quellen.
- **Online-Kataloge:** öffentliche Liste (`/kataloge/`), Freischalten mit Code (`/freischalten/`), online bearbeiten (Straßen per Tippen samt ganzem Verlauf, Objekte als Punkt) und Versionen veröffentlichen (`/bearbeiten/`), Prüfung und Freigabe durch die Verwaltung (`/admin/`).

### Bewertung

- Straßennamen werden tolerant verglichen. Groß- und Kleinschreibung, „Str.“/„Straße“, Bindestriche, Leerzeichen, Umlaute, kleine Tippfehler und hinterlegte Aliasse zählen nicht als Fehler. Bei Nummern (B10/B30) wird streng verglichen.
- Eine Aufgabe gilt als erfüllt, wenn das Ziel genannt ist und nie mehr als zwei Straßen der Referenzroute am Stück fehlen. Falsch benannte Straßen zählen dabei wie fehlende.
- Das Ergebnis ist ein Vorschlag, weil es mehrere gültige Wege geben kann.

Die Logik liegt in `src/lib/grading.ts` und ist mit Tests abgesichert (`npm test`).

## Eigenen Katalog verwenden

1. Katalogdatei erstellen: JSON im Format von [`src/data/demo-catalog.json`](src/data/demo-catalog.json), Schema in [`src/lib/schema.ts`](src/lib/schema.ts). Dateiname am besten `<name>.katalog.json`.
   Alternativ in der App unter **Kataloge → Selbst erstellen** anlegen und bearbeiten.
2. In der App unter **Kataloge → Datei einlesen** die Datei wählen. Fehler werden mit Eintrag und Feld angezeigt.
3. Nach dem Einlesen ist der Katalog offline verfügbar und unter **Kataloge → Bearbeiten** änderbar. Änderungen lassen sich wieder exportieren.
4. Optional online bereitstellen: im Katalog-Editor unter **Weitergeben → Online bereitstellen**. Spätere lokale Änderungen werden dort mit „Diesen Stand online veröffentlichen“ als neue Version übernommen. Danach werden Kennung, Mitglieder-Code und Bearbeiter-Code einmalig angezeigt. Die Codes werden nur als Hash gespeichert und lassen sich nicht erneut anzeigen, nur ersetzen. Neue Kataloge sind privat. Öffentlich werden sie erst nach Antrag und Prüfung.

Wichtig:

- `*.katalog.json` und der Ordner `privat/` sind per `.gitignore` vom Repository ausgeschlossen. Echte Kataloge, Unterlagen und Anfahrten gehören nicht ins Repository.
- Automatisch berechnete Anfahrten sind immer als **ungeprüft** markiert. Feuerwehranfahrten können abweichen (Sonderrechte, Durchfahrten, für Einsatzfahrzeuge freigegebene Wege).

### Wichtige Felder

| Feld | Bedeutung |
| --- | --- |
| `entries[].category` | `green`, `yellow`, `red` oder `blue` |
| `entries[].name` / `aliases` | gelernte Schreibweise und weitere gültige Schreibweisen |
| `entries[].district` | Ortsteil |
| `entries[].geometry` | GeoJSON `Point`, `LineString` oder `MultiLineString` (WGS84) |
| `entries[].reviewStatus` | `ok`, `unclear` oder `missing` |
| `entries[].approaches[].steps[]` | `direction` (`left`, `straight`, `right`, `uturn`), `label`, `aliases`, `hint` |
| `entries[].approaches[].status` | `unverified`, `matched` (zwei Routenplaner stimmen überein) oder `verified` (von Hand bestätigt) |
| `rules` | `minutes`, `count` je Kategorie, `toPass` je Kategorie, `maxGap` (erlaubte Lücke) |

## Entwicklung

```bash
npm install
npm run setup-env   # erzeugt .env.local mit zufälligen Secrets (überschreibt nichts)
npm run db:up       # lokales Postgres per Docker (z. B. Rancher Desktop)
npm run db:migrate  # Tabellen anlegen
npm run dev         # Entwicklungsserver auf http://localhost:3000
npm test            # Tests (Jest)
npm run build       # Build
npm start           # Build ausführen auf http://localhost:3100
npm run db:down     # Datenbank stoppen
```

Das Admin-Passwort für `/admin/` steht als `ADMIN_PASSWORD` in `.env.local` und lässt sich dort ändern. `.env.local` ist per `.gitignore` ausgeschlossen. Welche Variablen nötig sind, zeigt `.env.example`.

Ohne Datenbank laufen alle Lern- und Offline-Funktionen weiter. Nur die Online-Kataloge brauchen sie. Die Tests nutzen PGlite (Postgres im Prozess) und brauchen keine laufende Datenbank.

Technik:

- Next.js (App Router), TypeScript, Tailwind CSS. Die Seiten werden statisch vorgerendert, die API unter `/api` läuft als Route Handler.
- Postgres über `pg` (lokal Docker, gehostet z. B. Neon)
- MapLibre GL
- zod für das Katalogformat und die API, idb-keyval für den lokalen Speicher
- Kein Tracking. Lernende brauchen kein Konto. Bearbeitende melden sich mit dem Bearbeiter-Code an, die Verwaltung mit einem Passwort.

Der Service Worker wird unter `/sw.js` aus `src/service-worker/sw-template.js` erzeugt. Er speichert alle Seiten und Dateien der App vor, damit sie offline funktioniert. API-Anfragen gehen immer ans Netz.

Den Demo-Katalog erzeugt `node scripts/demo-catalog.mjs`. Das Skript fragt OpenStreetMap schonend und mit Cache ab (Overpass, OSRM).

### Offline-Karte

Online nutzt die App basemap.de Web Vektor. Ohne Verbindung (oder wenn basemap.de nicht erreichbar ist) nutzt sie einen eigenen Kartenausschnitt auf OpenStreetMap-Basis unter `public/offline-map/`. `npm run offline-map` lädt ihn aus dem aktuellen [Protomaps](https://protomaps.com)-Build. Der Ausschnitt ergibt sich aus den Koordinaten eines Katalogs plus 2 km Rand (Standard: Demo-Katalog):

```bash
npm run offline-map -- --catalog privat/stadt.katalog.json --label "Musterstadt"
npm run offline-map -- --bounds 9.90,48.36,10.05,48.43 --label "Ulm"
```

Die Zoomstufen stehen in `scripts/download-map.mjs` (`MAXZOOM`). Er ist nicht im Repository. In der App speichert **Einstellungen → Offline-Karte speichern** ihn auf dem Gerät. `tile.openstreetmap.org` wird nicht verwendet.

### Anfahrten berechnen

Die Skripte berechnen Anfahrten mit OSRM. Richtungen gelten aus Sicht des Fahrers: links, geradeaus oder rechts relativ zur eigenen Fahrtrichtung, nicht nach Himmelsrichtung. Benannte Brücken, Tunnel, Knoten und Anschlussstellen erscheinen als eigene Zeile. Eine zweite Berechnung mit Valhalla dient als Gegenprüfung. Wählen beide Routenplaner dieselben Straßen, gilt die Anfahrt als **abgeglichen**. Von Hand bestätigte Anfahrten sind **geprüft**.

## Quellen und Lizenzen

- **Programmcode:** MIT-Lizenz, siehe [LICENSE](LICENSE). Die Lizenz gilt nicht für Karten- und Geodaten.
- **Online-Karte:** basemap.de Web Vektor, © GeoBasis-DE / [BKG](https://www.bkg.bund.de) (Jahr des Datenbezugs), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Die Darstellung ist verändert: Beschriftungen werden für Übungen ausgeblendet, Ziele hervorgehoben.
- **Straßenverläufe, Objekte und Routing-Vorschläge im Demo-Katalog:** © [OpenStreetMap-Mitwirkende](https://www.openstreetmap.org/copyright), ODbL 1.0. Routen berechnet mit [OSRM](https://project-osrm.org).
- **Offline-Karte:** OpenStreetMap-Daten (ODbL), aufbereitet mit [Protomaps](https://protomaps.com). Schrift Noto Sans (SIL Open Font License).
- **Straßenverläufe aus dem Online-Editor:** Beim Anlegen einer Straße wird ihr Verlauf aus der angezeigten Karte übernommen, online aus basemap.de Web Vektor (© GeoBasis-DE / BKG, CC BY 4.0), offline aus den OpenStreetMap-Daten der Offline-Karte (ODbL).
- **Gegenprüfung der Routen:** [Valhalla](https://valhalla.github.io/valhalla/) auf dem Server der FOSSGIS e.V.
- **Schriften:** Barlow und Barlow Condensed, SIL Open Font License 1.1 (über `@fontsource`, selbst gehostet).
