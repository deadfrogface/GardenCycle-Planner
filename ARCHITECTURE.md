# Architektur – GardenCycle Pro

Kleine Electron-App, aufgeteilt in klar getrennte Systeme. Abhängigkeiten zeigen nur nach innen:
Ansicht -> Dienst -> Kern, der Speicher ist ein austauschbarer Adapter. Jedes System ist ein Ordner unter `modules/`
mit genau einem Einstieg `index.js` (UMD: im Fenster als `window.GardenCycle…`, in Node per `require`, daher ohne Fenster testbar).

## Systemkarte

| System | Ordner | Schicht | Aufgabe | darf nutzen |
|---|---|---|---|---|
| shared | `modules/shared` | Kern | Datum (`addDays`), IDs, Listenhelfer, leerer Stand | – |
| pflanzen | `modules/pflanzen` | Kern | Pflanzenregeln, Kategorien/Saisons, Standardliste aus JSON | shared |
| beete | `modules/beete` | Kern | Beete, Fläche, belegte Fläche, Beet-Typen | shared |
| planung | `modules/planung` | Kern | Pflanzzyklen (`computeDates`), Einträge, Fruchtfolge-Warnungen | shared |
| kalender | `modules/kalender` | Kern | Ereignisse, Filter, Monatsraster, CSV-/PDF-Zeilen | planung |
| uebersicht | `modules/uebersicht` | Kern | Dashboard-Kennzahlen (aktiv, nächste Ernte, freie Beete) | planung |
| speicher | `modules/speicher` | Adapter | Brücke zu `window.gardenCycleAPI` (preload/IPC) | – (Brücke und `shared` werden hineingereicht) |
| daten | `modules/daten` | Dienst | `createService(storage)`: laden, Standard-Pflanzen, alle Schreibzugriffe | shared, pflanzen, beete, planung |
| Ansicht | `app.js`, `index.html`, `style.css` | UI | Darstellung und Eingabe, nur über die Einstiege | alle Einstiege |
| Hülle | `main.js`, `preload.js` | Electron | Fenster, Dateien (JSON im Nutzerordner), Speichern-Dialog | – |

```
Ansicht (app.js)
   |-- daten (Dienst) -----> speicher (Adapter) -> preload -> main.js (Dateien)
   |        |--> pflanzen, beete, planung --> shared
   |-- kalender, uebersicht --> planung --> shared
```

## Regeln

1. Kern-Systeme sind rein: kein `document`/`window`, keine Dateien, kein Netz, kein Electron.
2. Ein System greift nur auf den Einstieg (`../system`) eines erlaubten Systems zu, nie in dessen Innereien.
3. Nur `daten` schreibt über den Speicher; nur `speicher` kennt `gardenCycleAPI`; nur die Ansicht fasst das DOM an.
4. Konstanten (Kategorien, Beet-Typen, Monatsnamen, Limits) stehen als `CONFIG` am Anfang des jeweiligen Systems.
5. Neues System: Ordner mit `index.js`, Eintrag in `tests/abhaengigkeiten.test.js` (`ALLOWED`), `index.html` in Abhängigkeitsreihenfolge.

## Tests

`npm test` (= `node --test`, keine Pakete). `tests/abhaengigkeiten.test.js` meldet verbotene Importe, Umgebungszugriffe im Kern,
falsche Ladereihenfolge und prüft den Electron-Grundschutz. `tests/kern.test.js` vergleicht die Kern-Systeme mit dem
Stand vor dem Umbau (`tests/fixtures/golden.json`). `tests/daten.test.js` testet den Dienst mit einem Speicher-Testdouble.
Hinweis: `addDays` rechnet in der lokalen Zeitzone (wie bisher); der Golden-Stand wurde in Europe/Berlin erzeugt.

## Electron

`contextIsolation: true`, `nodeIntegration: false`, `sandbox: true`, Navigation und neue Fenster gesperrt,
Content-Security-Policy per Meta-Tag (nur eigene Skripte/Styles). Das Fenster bekommt nur die vier Funktionen aus `preload.js`.
