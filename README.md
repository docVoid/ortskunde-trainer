# Ortskunde-Trainer

Lern-Web-App für schriftliche Ortskundeprüfungen von Maschinistinnen und Maschinisten: nachschlagen, mit Karteikarten lernen, Anfahrten Schritt für Schritt üben und eine Prüfung unter Zeitdruck simulieren. Die App läuft im Browser, lässt sich auf dem Handy als App installieren und funktioniert offline.

> Maßgeblich sind immer die Unterlagen der eigenen Ausbildung.

Der Trainer ist generisch. Im Repository liegt nur ein kleiner, frei gewählter **Demo-Katalog** mit zwölf Beispielzielen. Einen echten Prüfungskatalog liest man einmalig als Datei ein. Er wird nur im Browser gespeichert (IndexedDB) und nirgends hochgeladen.

<!-- TODO Screenshots (nur Demo-Daten): docs/nachschlagen.png, docs/fahrt.png, docs/pruefung.png -->

## Funktionen

- **Nachschlagen:** Suche, Filter nach Kategorie und Ortsteil, Merkliste. Die Detailansicht zeigt Karte und Anfahrt als Schrittliste im Stil des Prüfungsbogens.
- **Lernen:** Karteikarten nach dem Leitner-System. Drei Übungen:
  - „Wo liegt das?“ auf einer Karte ohne Beschriftung
  - „Wie heißt die markierte Straße?“
  - „Welcher Ortsteil?“
- **Fahrt üben:** von der Wache aus Richtung ankreuzen und nächste Straße nennen. Drei Hilfestufen: Anfangsbuchstabe, Auswahl, Lösung.
- **Prüfung:**
  - Ziehung nach Kategorien (Standard 8/4/4/2) mit Timer (Standard 45 Minuten), Bogen wie im Original, ohne Karte und ohne Autovervollständigung.
  - Die Auswertung gilt je Kategorie. Deine Route steht neben der Referenzroute, und du kannst jede Aufgabe selbst als „Ziel erreicht“ werten.
- **Fortschritt:** sicher / wackelig / neu je Kategorie, „Schwache zuerst üben“, Verlauf der Probeprüfungen.
- **Routen-Editor:** Schritte ändern und sortieren, Richtung setzen, Notiz ergänzen, als „geprüft“ markieren, Katalog exportieren.

### Bewertung

- Straßennamen werden tolerant verglichen. Groß- und Kleinschreibung, „Str.“/„Straße“, Bindestriche, Leerzeichen, Umlaute, kleine Tippfehler und hinterlegte Aliasse zählen nicht als Fehler. Bei Nummern (B10/B30) wird streng verglichen.
- Eine Aufgabe gilt als erfüllt, wenn das Ziel genannt ist und nie mehr als zwei Straßen der Referenzroute am Stück fehlen. Falsch benannte Straßen zählen dabei wie fehlende.
- Das Ergebnis ist ein Vorschlag, weil es mehrere gültige Wege geben kann.

Die Logik liegt in `src/lib/grading.ts` und ist mit Tests abgesichert (`npm test`).

## Eigenen Katalog verwenden

1. Katalogdatei erstellen: JSON im Format von [`src/data/demo-catalog.json`](src/data/demo-catalog.json), Schema in [`src/lib/schema.ts`](src/lib/schema.ts). Dateiname am besten `<name>.katalog.json`.
2. In der App unter **Einstellungen → Eigenen Katalog einlesen** die Datei wählen. Fehler werden mit Eintrag und Feld angezeigt.
3. Nach dem Einlesen ist der Katalog offline verfügbar. Änderungen aus dem Routen-Editor lassen sich wieder exportieren.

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
npm run dev      # Entwicklungsserver auf http://localhost:3000
npm test         # Tests (Vitest)
npm run build    # statischer Export nach out/ inkl. Service Worker
```

Technik:

- Next.js (App Router, statischer Export), TypeScript, Tailwind CSS
- MapLibre GL
- zod für das Katalogformat, idb-keyval für den lokalen Speicher
- Kein Server, keine Datenbank, kein Login, kein Tracking

Der Service Worker (`scripts/sw-template.js`) wird beim Build mit der Liste aller Dateien erzeugt.

Den Demo-Katalog erzeugt `node scripts/demo-catalog.mjs`. Das Skript fragt OpenStreetMap schonend und mit Cache ab (Overpass, OSRM).

### Offline-Karte

Online nutzt die App basemap.de Web Vektor. Ohne Verbindung (oder wenn basemap.de nicht erreichbar ist) nutzt sie einen eigenen Kartenausschnitt auf OpenStreetMap-Basis unter `public/offline-map/`. `npm run offline-map` lädt ihn aus dem aktuellen [Protomaps](https://protomaps.com)-Build. Ausschnitt und Zoomstufen stehen in `scripts/download-map.mjs` (`BOUNDS`, `MAXZOOM`). Er ist nicht im Repository. In der App speichert **Einstellungen → Offline-Karte speichern** ihn auf dem Gerät. `tile.openstreetmap.org` wird nicht verwendet.

### Anfahrten berechnen

Die Skripte berechnen Anfahrten mit OSRM. Richtungen gelten aus Sicht des Fahrers: links, geradeaus oder rechts relativ zur eigenen Fahrtrichtung, nicht nach Himmelsrichtung. Benannte Brücken, Tunnel, Knoten und Anschlussstellen erscheinen als eigene Zeile. Eine zweite Berechnung mit Valhalla dient als Gegenprüfung. Wählen beide Routenplaner dieselben Straßen, gilt die Anfahrt als **abgeglichen**. Von Hand bestätigte Anfahrten sind **geprüft**.

## Quellen und Lizenzen

- **Programmcode:** MIT-Lizenz, siehe [LICENSE](LICENSE). Die Lizenz gilt nicht für Karten- und Geodaten.
- **Online-Karte:** basemap.de Web Vektor, © GeoBasis-DE / [BKG](https://www.bkg.bund.de) (Jahr des Datenbezugs), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Die Darstellung ist verändert: Beschriftungen werden für Übungen ausgeblendet, Ziele hervorgehoben.
- **Straßenverläufe, Objekte und Routing-Vorschläge im Demo-Katalog:** © [OpenStreetMap-Mitwirkende](https://www.openstreetmap.org/copyright), ODbL 1.0. Routen berechnet mit [OSRM](https://project-osrm.org).
- **Offline-Karte:** OpenStreetMap-Daten (ODbL), aufbereitet mit [Protomaps](https://protomaps.com). Schrift Noto Sans (SIL Open Font License).
- **Gegenprüfung der Routen:** [Valhalla](https://valhalla.github.io/valhalla/) auf dem Server der FOSSGIS e.V.
- **Schriften:** Barlow und Barlow Condensed, SIL Open Font License 1.1 (über `@fontsource`, selbst gehostet).
