# Masterliste

Werkzeug und Export-Pipeline zur [MunichWays Masterliste](https://docs.google.com/spreadsheets/d/1PZ_4oEh7ycMILtyvlzan2lax4qjPPQeQLvmxTJbDpds/edit?usp=sharing).
Teil der [MunichWays-Übersicht](https://github.com/MunichWays).

*English: the Masterliste is an optional Google Sheet with extra details for
Munich (priority routes, photos, demands, planning status). This repository
holds the tool that links its entries with OpenStreetMap and the weekly GitHub
Actions export of the resulting GeoJSON files.*

## Worum geht es

Die Masterliste ist eine Google-Tabelle von MunichWays mit **zusätzlichen
Details für München**: RadlVorrang-Routen, Fotos, Forderungen, Planungs- und
Umsetzungsstand, Geheimtipps. Sie ist ein optionaler Zusatz. Die Grundlage
von RadlNavi und App ist OpenStreetMap: weltweit eine Basis-Färbung, in Bayern
die Bewertung über `class:bicycle` und die
[MunichWays Formel](https://radlnavi.munichways.de/formel/). Siehe die
[MunichWays-Übersicht](https://github.com/MunichWays).

Dieses Repository enthält zwei Dinge:

1. **Mapping-Oberfläche** (`npm start`): eine Webanwendung im Browser, mit der
   man Einträge der Masterliste den passenden Wegen in OpenStreetMap zuordnet.
   Sie braucht eine Google-Anmeldung mit Zugriff auf die Masterliste.
2. **GeoJSON-Export** (`create_geojson.mjs`): verbindet Masterliste und OSM-Daten
   zu den V20- und Happy-Bike-Level-Dateien. Ein GitHub-Workflow veröffentlicht
   sie jeden Sonntag auf `https://www.munichways.de/App/` und in Google Drive.

Wer die Dateien nutzt: die MunichWays App (München-Details), RadlNavi (Geheimtipps im
Entdecken-Routing, Straßendetails) und
[munichways-daten](https://github.com/MunichWays/munichways-daten)
(Karten auf der Website).

## Was geht lokal ohne Google-Zugang

- Tests: `npm test`
- Happy-Bike-Level-Dateien aus einer vorhandenen V20-Datei erzeugen, z. B. aus
  `https://www.munichways.de/App/IST_RadlVorrangNetz_MunichWays_V20.geojson`
  (siehe unten `npm run build:happy-bike-level`).

Für die Mapping-Oberfläche und den vollständigen Export braucht man Zugriff
auf die Masterliste bzw. das Servicekonto. Bitte beim MunichWays-Team anfragen.

## Installation

1. Node.js 24 und npm müssen lokal installiert sein (bspw. über https://nodejs.org/en/download/).
2. Installation der Abhängigkeiten über `npm install`.
3. Starten der Anwendung über `npm start`.

## Bedienung
https://github.com/MunichWays/masterliste/wiki

Im Feld „gehe direkt zu“ funktionieren `unique_id` (z. B. `12912`), die ganze
`MunichWays_ID` (z. B. `LHM-West.BA21_12912_RV04`) und die Zeilennummer im Blatt
`webapp`. Die `unique_id` hat Vorrang; sie beginnt bei 10000.

**Zuordnungen hängen nur an der `unique_id`.** Bezirk und Streckennummer in der
`MunichWays_ID` dürfen sich ändern, die Zuordnung bleibt (`munichways_id.mjs`).
Dateien in Google Drive behalten dabei ihren alten Namen; beim nächsten Speichern
steht die neue `MunichWays_ID` im Inhalt. Gibt es zu einer `unique_id` mehrere
Dateien, zählt die mit der heutigen `MunichWays_ID`, sonst die zuletzt geänderte.
Die `unique_id` selbst darf nie geändert oder neu vergeben werden.

## Entwicklerinfo

- `npm start` erstellt zuerst `dist/main.js` und startet danach `server.mjs` auf Port 8080.
- OSM-Daten werden über den lokalen Proxy `/osm-api/*` von der offiziellen OSM-API geladen. Dadurch werden Browser-CORS-Probleme vermieden.
- Nach Änderungen Browser-Cache leeren bzw. die Versionskennung in `index.html` anpassen und mit `Strg+F5` neu laden.
- Die aktuell geladene Version ist als Build-Kennung in der Oberfläche sichtbar.

## GeoJSON-Export

`node create_geojson.mjs` erzeugt fünf Dateien:

- `IST_RadlVorrangNetz_Oberbayern_V20.geojson`: vollständiger bisheriger
  V20-Datenbestand für Oberbayern.
- `IST_RadlVorrangNetz_MunichWays_V20.geojson`: vollständige V20-Felder,
  begrenzt auf München. Masterlisten-Einträge werden über das Präfix `LHM`
  gefiltert, reine OSM-Einträge über die amtlichen Stadtbezirksgrenzen.
- `happy_bike_level_munich.geojson`: schlanke München-Datei.
- `happy_bike_level_munich_RV.geojson`: schlanke München-Datei, die nur
  RadlVorrang-Strecken enthält. Sie ist als mitgeliefertes App-Asset vorgesehen.
- `happy_bike_level_oberbayern.geojson`: schlanke Oberbayern-Datei zum
  Nachladen und Zwischenspeichern in der App.

Die schlanke München-Datei enthält nur Geometrie sowie `munichways_id`,
`osm_id`, `color` und `munichways_mw_rv_route`. Features mit `color: "blue"`
(`class:bicycle=0`) werden nicht exportiert. Die Stadtbezirksgrenzen stammen
vom WFS des GeodatenService München und werden in WGS84 geladen.
`happy_bike_level_munich_RV.geojson` enthält davon nur Features, deren
`munichways_mw_rv_route` mindestens einen Wert außer `-` enthält.

Das bestehende Feld `osm_smoothness` der vollständigen V20-Exporte wird mit
`cycleway:smoothness` befüllt, falls vorhanden, sonst mit `smoothness`.
Entsprechend verwendet `osm_width` den Wert von `cycleway:width`, falls vorhanden,
sonst `width`. `osm_surface` verwendet analog `cycleway:surface`, sonst `surface`.
Seitenspezifische Angaben werden ebenfalls berücksichtigt: Für jede physische
OSM-Way-Seite gilt `cycleway:<Seite>:<Attribut>` vor dem Kompatibilitätsalias
`cycleway:<Attribut>:<Seite>`, dann `cycleway:both:<Attribut>` bzw.
`cycleway:<Attribut>:both`, `cycleway:<Attribut>` und den allgemeinen Tags.
Leere Werte fallen zur nächsten Angabe zurück; unbekannte nichtleere Werte
werden unverändert übernommen. `cycleway:<Seite>=no/separate` verhindert die
Übernahme dortiger Radwegattribute auf die Fahrbahn. `surface:left/right`,
`smoothness:left/right` und `width:left/right` ohne Präfix werden als physische
Seitenangaben angezeigt, nicht als Fahrtrichtung interpretiert.

Sind beide Seiten gleich, bleibt der einzelne Wert erhalten. Unterschiedliche
Werte stehen im bestehenden Feld, beispielsweise
`osm_surface: "links: sett; rechts: asphalt"` an der Gerner Straße. Ist nur eine
Seite bekannt, steht dort etwa `rechts: asphalt`. Bei vorhandenen Radwegbreiten
wird eine fehlende Gegenseitenbreite nicht durch die Gesamtfahrbahnbreite ersetzt.
Ohne Radwegbreite bleibt der bisherige allgemeine Breitenwert erhalten.

Die Mapping-Oberfläche zeigt dieselben Werte in den bestehenden Zeilen
`smoothness`, `surface` und `width`; die ursprünglichen OSM-Tags werden weiterhin
unverändert in den Zuordnungsdateien gespeichert. Es gibt keine zusätzlichen
Spalten, GeoJSON-Felder oder Eingabefelder. Die schlanken Happy-Bike-Level-Exporte
bleiben unverändert.

Eine vorhandene V20-Datei kann ohne Google-Zugang und OSM-Download lokal
konvertiert werden:

```sh
npm run build:happy-bike-level
```

Eigene Ein- und Ausgabepfade können direkt an das Script übergeben werden:

```sh
node scripts/build_happy_bike_level.mjs input.geojson output.geojson
```

Tests:

```sh
npm test
```

## Automatische Veröffentlichung

Der Workflow „Build and publish MunichWays GeoJSON“ läuft sonntags gegen
20 Uhr Europe/Berlin (Sommer- und Winterzeit) sowie manuell. GitHub kann
geplante Läufe verzögert starten. Alle fünf Dateien werden als Artefakt
gesichert und anschließend in Google Drive und per FTP mit TLS veröffentlicht.
In Google Drive liegen nur die aktuellen Dateien; der Workflow erzeugt dort
keine Sicherungskopien. Bestehende Dateien werden aktualisiert, damit ihre IDs
und Links erhalten bleiben.

Schlägt das Erzeugen der Dateien fehl, etwa weil Geofabrik gerade nicht
erreichbar ist, startet „Retry failed GeoJSON build“ den Lauf nach 15, dann
nach weiteren 60 und 120 Minuten neu. Fehler beim Hochladen werden nicht
automatisch wiederholt.

Die OSM-Datei von Geofabrik wird einen Tag lang im GitHub-Cache aufgehoben (der Tag
beginnt um 03:00 UTC, Geofabrik veröffentlicht nachts). Weitere Läufe am selben Tag,
auch nach einem Fehler in einem späteren Schritt, laden sie nicht noch einmal herunter.

Die FTP-Veröffentlichung übernimmt die lftp-Schritte aus dem
[munichways-daten-Workflow](https://github.com/MunichWays/munichways-daten/blob/main/.github/workflows/export.yml).
Das FTP-Konto startet bereits im Web-Verzeichnis `App/`: Aktuelle Dateien
werden nach `.` hochgeladen, datierte Kopien nach `/save` (Web-Pfad `App/save/`).
Archiviert werden die neu erzeugten Dateien des jeweiligen Laufs, beispielsweise
`happy_bike_level_munich_2026-10-07_18-00-00.geojson` (UTC).
Bestehende Archive bleiben erhalten. Nach dem Upload prüft lftp alle fünf
aktuellen Dateien und ihre fünf datierten Kopien auf Vorhandensein.
Aktuelle Dateien und Archive erhalten explizit die Berechtigung `644`
(Eigentümer darf schreiben, alle dürfen lesen), lokal vor dem Upload und
anschließend auf dem FTP-Server.
TLS- und Zertifikats-Einstellungen entsprechen dem Referenz-Workflow.

Repository-Konfiguration unter Settings → Secrets and variables → Actions:

- Secret `SERVICE_ACCOUNT_JSON`: bestehendes Google-Servicekonto mit
  Lesezugriff auf die Quelldaten für den Export.
- Secret `GOOGLE_DRIVE_UPLOAD_SERVICE_ACCOUNT_JSON`: separates Upload-Servicekonto
  mit Schreibzugriff auf den Download-Ordner in der Google-Workspace-Geteilten Ablage.
- Variable `GOOGLE_DRIVE_DOWNLOAD_FOLDER_ID`: ID des Google-Drive-Download-Ordners
  (laut Issue #4: `1u4Q1dyMuB1n0j2_YgQxiK_xfLVC1VYE9`; vor Einrichtung prüfen).
- Variablen `FTP_SERVER` (z. B. `ftp.munichways.de`) und `FTP_USERNAME`;
  Secret `FTP_PASSWORD`. Das Konto muss im Verzeichnis `App/` starten.
  `FTP_URL` und `FTP_PATH` werden nicht verwendet.

Die Variablen und Secrets können in den Organisationseinstellungen von MunichWays
unter Secrets and variables → Actions liegen. Die Zugriffsrichtlinie muss das
Repository `masterliste` einschließen.

Fehlende Konfiguration oder Uploadfehler lassen den Workflow fehlschlagen;
das Build-Artefakt bleibt verfügbar. Die beiden Ziele werden nacheinander
aktualisiert; bei einem Fehler kann ein Ziel bereits aktualisiert sein.
Das Servicekonto benötigt einen Shared Drive oder eine passende Google-Workspace-
Konfiguration mit Speicherberechtigung, um neue Dateien anzulegen.

Der npm-Cache enthält nur heruntergeladene Abhängigkeiten und wird über
`package-lock.json` versioniert. Er muss nicht gelöscht werden. Der lokale
`cache/` für Drive-Quelldaten und `map.osm.pbf` werden im Workflow nicht
zwischengespeichert und daher bei jedem Lauf frisch geladen.
