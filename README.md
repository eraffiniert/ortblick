# OrtBlick

Privates Research-Dashboard für Standorte, Weltgeschehen und Finanzmärkte. Mit interaktivem Globus, regionalen Warnflächen und transparent ausgewiesenen Datenquellen.

## Bereiche

- **Standorte:** Favorisierte Orte, amtliche Warnungen, Wetter, Umweltmessungen, Pegel, Strompreise und Wege.
- **Weltlage:** Dunkle 3D-Globus-/Kartenansicht mit granularen Reisehinweisen, Konflikten, Naturereignissen, Gesundheitsmeldungen, Nachrichten, Wahlen und öffentlicher Infrastruktur.
- **Beobachtungsebenen:** Öffentliche Webcams samt Favoriten, Satelliten und Umlaufbahnen, Flug- und Schiffsverkehr, Wetterdarstellung. Abdeckung und Aktualität hängen von Quelle, Schlüssel und Anbieterfreigaben ab.
- **Politischer Kontext:** Länder-/Regionalinformationen, Parlamente und Wahlen mit regionalen Schraffuren und Ergebnisansichten.
- **Finanzlage:** Aktien-/ETF-Watchlist, Quartalszahlen, Kurscharts, technische Indikatoren, Analysten-/Fondsansichten und Markt-Radar.
- **Einstellungen:** Datenbankgestützte persönliche Auswahl, Kartenpräferenzen und verschlüsselte API-Zugänge.

## Technischer Aufbau

| Teil | Technologie |
| --- | --- |
| Oberfläche | React 19, TypeScript, Tailwind CSS, Lucide |
| Anwendung | Vinext mit App-Router-Struktur und Vite |
| Laufzeit | Cloudflare Workers |
| Datenbank | Cloudflare D1 / SQLite, Drizzle-Migrationen |
| Karte | MapLibre GL und lokale GeoJSON-Daten |
| Satelliten | satellite.js / SGP4 |
| Private Anmeldung | ChatGPT Sites; lokale Entwicklungsanmeldung für die Vorschau |

## Lokal vorbereiten

Voraussetzung: Node.js 24 und pnpm **11.25.0** entsprechend der vorhandenen Paketdatei. Das Projekt verwendet `pnpm-lock.yaml`; keine zweite npm-Lockdatei erzeugen.

```bash
npm install --global pnpm@11.25.0
pnpm install --frozen-lockfile
pnpm dev
```

Die portable Entwicklungsumgebung verwendet standardmäßig `http://localhost:5173`. D1 muss mit den SQL-Migrationen in `drizzle/` initialisiert werden; eine produktive Datenbank ist nicht enthalten. Die vorhandene Vite-Konfiguration definiert die lokale D1-Bindung `DB`.

Für eine lokale Schlüsselablage `.dev.vars.example` nach `.dev.vars` kopieren und einen eigenen zufälligen `INTEGRATION_MASTER_KEY` einsetzen. Anbieter-Schlüssel werden anschließend in den Einstellungen der lokalen App neu eingetragen.

```bash
# Eigenen 256-Bit-Schlüssel erzeugen, nur lokal ausführen und privat aufbewahren:
node -e "console.log(require('node:crypto').randomBytes(32).toString('base64url'))"
```

## Prüfen und bauen

Nach Installation der Abhängigkeiten:

```bash
pnpm exec tsc --noEmit
node --test tests/*.test.mjs
pnpm build
```

Dieser Export wurde auf Vollständigkeit und unerwünschte Geheimnisse geprüft. Die ohne zusätzliche Pakete ausführbaren Finanz- und Darstellungsprüfungen liefen erfolgreich. Eine vollständige Neuinstallation, ein neuer Produktionsbuild und ein Browser-Test wurden für diesen unveränderten Quellcodeexport nicht erneut durchgeführt.

## Hosting und Zugangsschutz

**Ein GitHub-Repository ist noch kein eigenständig betriebenes Deployment.** Der exportierte Stand ist weiterhin auf Cloudflare Workers, D1 und die Sites-Authentifizierung ausgelegt. Für anderes Hosting müssen Laufzeit, Datenbank und Anmeldung angepasst werden.

Die vorhandene `.openai/hosting.json` bleibt zur nachvollziehbaren Zuordnung zur bisherigen App erhalten. Für eine unabhängige neue Installation muss die Hosting-Zuordnung bewusst neu konfiguriert werden. Der Export verändert die bestehende Site nicht und richtet keine GitHub-Actions-Veröffentlichung ein.

Einige Wartungs- und Hintergrundrouten verlassen sich auf die vorgeschaltete private Sites-Zugriffskontrolle. Sie dürfen bei einer späteren Migration nicht ohne gleichwertigen Zugangsschutz öffentlich erreichbar werden. Die lokale Vorschauanmeldung ist kein Ersatz für produktive Authentifizierung.

## Daten und Grenzen

Ein gültiger API-Zugang garantiert keine Datenabdeckung. Manche internationale Unternehmenskennzahlen, Analysten-, Flug- oder Schiffsdatensätze benötigen zusätzliche Freigaben oder kostenpflichtige Anbietertarife. Fehlende oder alte Daten sind keine Entwarnung.

Der Finanz-Markt-Radar zeigt einen Anbieterausschnitt aktiver US-Aktien und keine vollständige weltweite Marktübersicht. Die App führt keine Wertpapierorders aus. Datenaktualisierungen benötigen keine Modellaufrufe und werden während der Nutzung nach den jeweiligen Quellenintervallen geprüft.

## Dokumentation

- [Weltlage und Quellen](WORLD_DATA.md)
- [Finanzdaten, Indikatoren und API-Einrichtung](FINANCE_DATA.md)
- [Vorhandener privater Hintergrund-Updater](BACKGROUND_UPDATES.md), die frühere ChatGPT-Aufgabe wurde deaktiviert.
- [Exportumfang und Herkunft](EXPORT.md)
- [Originale Projekt-README](docs/README_SOURCE.md)

Drittanbieter-Lizenzen und Quellenhinweise bleiben erhalten. Für diesen Export wurde keine neue Open-Source-Lizenz festgelegt.
