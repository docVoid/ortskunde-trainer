# Ortskunde-Trainer

[![Live App](https://img.shields.io/website?url=https%3A%2F%2Fortskunde-trainer.pngrtz.com&label=live%20app&up_message=online&down_message=offline)](https://ortskunde-trainer.pngrtz.com)

Lern-Web-App für Ortskunde: Straßen und Objekte nachschlagen, mit Karteikarten lernen, Anfahrten üben und eine Prüfung simulieren. Gedacht für alle, die Ortskunde lernen oder anderen beibringen, etwa Feuerwehren, Rettungsdienste oder Fahrdienste. Die App läuft im Browser, lässt sich als App installieren und funktioniert offline.

Kataloge lassen sich selbst erstellen, als Datei weitergeben oder online bereitstellen und mit Code freischalten. Im Repository liegt nur ein kleiner Demo-Katalog.

## Stack

Next.js (App Router), TypeScript, Tailwind CSS, MapLibre GL, Postgres (nur für Online-Kataloge), Jest.

## Starten

```bash
npm install
npm run setup-env   # .env.local mit zufälligen Secrets anlegen
npm run db:up       # lokales Postgres per Docker
npm run db:migrate
npm run dev         # http://localhost:3000
```

Ohne Datenbank funktioniert alles außer den Online-Katalogen.

| Script                | Zweck                                   |
| --------------------- | --------------------------------------- |
| `npm run dev`         | Entwicklungsserver                      |
| `npm run build`       | Produktions-Build                       |
| `npm start`           | Build starten auf http://localhost:3100 |
| `npm test`            | Tests                                   |
| `npm run lint`        | TypeScript-Prüfung                      |
| `npm run offline-map` | Offline-Kartenausschnitt herunterladen  |
| `npm run db:down`     | Datenbank stoppen                       |

## Lizenz

Programmcode unter [MIT](LICENSE). Kartendaten: basemap.de (© GeoBasis-DE / BKG, CC BY 4.0) und © OpenStreetMap-Mitwirkende (ODbL).

---

Programmiert mit ❤️ von [void](https://github.com/docVoid/)
