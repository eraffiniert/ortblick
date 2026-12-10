# OrtBlick-Quellcodeexport

- Exportiert am: **10. Dezember 2026**
- Aktuelle gespeicherte Site-Version: **41**
- Quellcode-Commit: `f2146372ae22b6e5abae64040871b6795dcef2c8`
- Ausgangspunkt: aktuelles Quellrepository der bestehenden OrtBlick-Site, frisch abgerufen.
- Verzeichnis für GitHub: der Inhalt dieses Ordners, nicht ein zusätzlicher verschachtelter Projektordner.

## Enthalten

Alle 367 versionierten Quelldateien des abgerufenen Standes: Anwendung, Backend-Routen, Datenmodelle, statische Kartendaten, Paketdefinition und Lockdatei, SQL-Migrationen, Tests, Dokumentation und Drittanbieterhinweise. Die Datei `EXPORT_MANIFEST.json` nennt die SHA-256-Prüfsumme jeder ursprünglichen Datei.

Die Laufzeitdateien wurden unverändert übernommen. Für den Export wurde die README durch eine aktualisierte Repository-Übersicht ersetzt; das Original liegt unter `docs/README_SOURCE.md`. Zusätzlich gibt es diese Exportbeschreibung, eine ausschließlich leere lokale Secret-Vorlage und erweiterte Ausschlüsse in `.gitignore`.

## Nicht enthalten

- Git-Historie, Repository-Zugangsparameter oder Git-Zugangstoken.
- API-Schlüssel, private Umgebungsdateien und der Verschlüsselungsschlüssel der laufenden App.
- Produktive D1-Daten, gespeicherte Standorte, Watchlists, Favoriten, Abonnements und persönliche Einstellungen.
- `node_modules`, Build-Ausgaben, Cache, lokale Datenbanken und temporäre Werkzeugdateien.

Dies ist ein Quellcodeexport, keine vollständige Datensicherung der laufenden App. Bereits in der gehosteten App hinterlegte Schlüssel werden nicht automatisch in eine neue Installation übernommen.

## GitHub

Für ein neues privates Repository kann dieser Ordner als Arbeitsverzeichnis verwendet werden. Vor dem ersten Push Zielkonto und Repository-URL prüfen. Es wurde keine GitHub-PAT-Datei und kein Zugang im Export hinterlegt.

```bash
git init -b main
git add .
git commit -m "Import OrtBlick source"
```

Der anschließende Remote und Push hängen vom tatsächlich erstellten Repository und der vorhandenen GitHub-Anmeldung ab.
