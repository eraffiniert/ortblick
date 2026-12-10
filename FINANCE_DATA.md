# Finanzlage

Private Aktien-/ETF-Watchlist, Unternehmensberichte, technische Charts und ein Markt-Radar. Keine Orderausführung, keine KI-generierten Kursprognosen. Alle Berechnungen laufen deterministisch in der App. Kein ChatGPT-Task und keine Modellaufrufe für Finanzaktualisierungen.

## Daten und Abdeckung

| Bereich | Quelle | Aktualisierung / Einschränkung |
| --- | --- | --- |
| Suche, Tageskurse, OHLC, Benchmarks | Yahoo Finance, öffentlich erreichbare JSON-Daten | Suche 1 h, Verlauf 15 min. Börsenabhängige Verzögerung. Keine garantierte öffentliche API-SLA. HTTP 401/403/429 werden respektiert, keine Cookie-/Crumb-Umgehung. |
| Quartalsberichte | SEC EDGAR Company Facts und offizielles Tickerverzeichnis | 6 h, Verzeichnis 24 h. Nur unterstützte SEC-Gesamtunternehmensdaten in US GAAP/IFRS. Nicht jedes internationale Börsensymbol hat eine SEC-Zuordnung. |
| Unternehmensprofil, zusätzliche Berichte, EPS-Erwartung | Alpha Vantage | Optionaler persönlicher Schlüssel, 24 h. App begrenzt Abrufe auf 25/UTC-Tag je Nutzer. Tarif und Symbolabdeckung beachten. |
| Analystenverteilung, Kursziele, einzelne Institute | Finnhub, Alpha Vantage als Konsens-Ergänzung | Optionaler Schlüssel, 24 h. Einzelne Datensätze können kostenpflichtig oder nicht freigeschaltet sein. |
| ETF-Volumen, Kosten, Holdings und Exposures | Alpha Vantage / Finnhub | Optional, 24 h. UCITS-Abdeckung und Fondsdetails nicht garantiert. Fehlende Daten bleiben als nicht ausgewiesen erkennbar. |
| Markt-Radar | Yahoo Finance most_actives, bis 80 geladene US-Titel | 5 min, längere Vergleichshistorien 6 h. Anbieter-Ausschnitt, kein vollständiger Weltmarkt oder Index. |
| Branchenzuordnung | Wikipedia, S&P-500-Verzeichnis, CC BY-SA | 24 h. Nicht zugeordnete Titel unter Weitere Branchen. |

Die Marktflächen verwenden tatsächliche aktuelle Marktkapitalisierungen der geladenen Unternehmen. Kein Ersatz fehlender Gewichte, keine Gleichgewichtung als angeblicher Börsenwert. Identische Unternehmensnamen verschiedener Aktienklassen werden dedupliziert. Andere Zeiträume ändern die Farbe, nicht die Flächengröße. Der Favoritenfilter zeigt nur die Schnittmenge mit dem vorhandenen Quellenausschnitt. Die Marktbreite gilt ausschließlich für diesen Ausschnitt.

Kurszeit, Berichtsperiode und Abrufzeit werden getrennt angezeigt. Stale/error/unconfigured bleiben sichtbar. Ein leeres Datenfeld ist kein Nullwert. Nach Quellenfehlern gilt die vorhandene zweiminütige Abrufsperre mit letztem Datenstand. Beim geöffneten und sichtbaren Finanz-Tab wird alle fünf Minuten geprüft, beim Wiederöffnen erneut; Quellencaches und Anbieterbudgets gelten weiterhin. Längere Heatmap-Zeiträume benötigen beim ersten Abruf zusätzliche historische Kurse mit maximal vier parallelen Abrufen. Der Analysebereich lädt standardmäßig den Tagesausschnitt.

## Formeln und Vergleichbarkeit

- SMA: arithmetisches Mittel der letzten 50/200 Handelstage. EMA mit arithmetischem Startwert, dann Faktor 2/(n+1).
- Bollinger: SMA20 ± 2 Populationsstandardabweichungen der letzten 20 Schlusskurse.
- RSI14: Wilder-Glättung. Flache Serie 50, nur Gewinne 100, nur Verluste 0.
- MACD: EMA12 minus EMA26; Signal EMA9 der MACD-Werte. Unvollständige Historie bleibt leer.
- Indikatoren werden vor dem Zuschnitt des sichtbaren Zeitraums berechnet. Tageskurse ohne Wiederanlage von Ausschüttungen, keine Total-Return-Reihe.
- Drawdown: größter Rückgang vom vorangegangenen Hoch im letzten verfügbaren Jahr. Volatilität: Stichprobenstandardabweichung täglicher logarithmischer Renditen × sqrt(252).
- Periodenveränderung: letzter verfügbarer Schlusskurs gegenüber dem vorherigen Handelstag bzw. letztem verfügbaren Kurs vor dem Vergleichsdatum. YTD verwendet den letzten Kurs vor dem 1. Januar. Fehlende oder über zehn Tage entfernte Vergleichsbasis bleibt unbekannt.
- SEC-Quartale: echte Einzelperioden von 65–110 Tagen. Kumulierte Cashflows werden nur bei identischem Geschäftsjahresbeginn mit dem passenden Vorquartal differenziert. EPS wird niemals aus kumulierten EPS subtrahiert. Abgeleitete Werte sind markiert.
- TTM nur bei vier vollständigen aufeinanderfolgenden Quartalen. Freier Cashflow = operativer Cashflow minus absolute Sachinvestitionen. Schulden nur bei vollständig vorhandenen Komponenten. Berichtswährung bleibt erhalten, auch wenn eine ADR in anderer Währung notiert.
- Analystenkursziel-Abstand nur bei eindeutig gleicher Kurs-/Zielwährung. Weder fehlende Zustimmung noch fehlende historische Werte werden zu 0 umgedeutet. Externe Einstufungen sind keine eigenen Empfehlungen.
- Alpha-Vantage-ETF-Ratios werden von Bruchteilen auf Prozent umgerechnet. Finnhub-ETF-Prozentangaben bleiben Prozent; AUM wird ohne erfundenen Millionenfaktor übernommen. Finnhub-Pfade sind `/etf/*`, geprüft gegen den offiziellen Python-Client/OpenAPI.

## Private Daten und Einrichtung

Watchlist, Reihenfolge, selektierter Wert, Zeitraum, Darstellung und Indikatoren: D1 `runtime_state`, `finance:preferences:<authenticated userId>`, mit Compare-and-swap gegen verlorene parallele Änderungen. Maximal 80 Favoriten. Keine erfundene Besucheridentität. Die normalen Routen verlangen einen angemeldeten Appnutzer.

Optionale Schlüssel unter **Einstellungen → Finanzlage · Datenzugänge**:

1. Alpha Vantage: https://www.alphavantage.co/support/#api-key → kostenlosen eigenen Key anfordern → einfügen und speichern.
2. Finnhub: https://finnhub.io/register → Konto → Dashboard/API-Key → einfügen und speichern.

Es wird kein kostenpflichtiger Tarif angelegt. Eigener Key garantiert keine Freigabe jedes Datensatzes. Schlüssel werden mit bestehendem `INTEGRATION_MASTER_KEY` AES-GCM verschlüsselt in `finance_secrets` gespeichert. GET liefert ausschließlich Status, nie einen Schlüssel. Provider-Caches sind an Nutzer und Schlüsselrevision gebunden. Nutzungslimits werden atomar in `finance_usage` reserviert. Schlüssel sind nicht Teil des normalen Einstellungs-Exports. Externe Anbieter sehen abgefragte Wertpapiersymbole.

Der owner-private POST `/api/health/finance` prüft ausschließlich schlüsselfreie öffentliche Feeds: AAPL-Kurse, VWCE.DE-Kurse, AAPL-SEC-Berichte und Tages-Marktübersicht. Der Sites-Servicezugang darf dafür verwendet werden; Watchlists werden nicht geändert. Der explizite Prüfmodus `part: providers` prüft zusätzlich gespeicherte Zugänge mit AAPL und Bayer. Er ist ausschließlich für die owner-private Site bestimmt, nutzt den angemeldeten Nutzer oder genau einen bereits gespeicherten Integrationsinhaber, hat eine zweiminütige Abrufsperre und liefert nur bereinigte Status-/Abdeckungsangaben. Keine Schlüssel oder erfundene Besucheridentität werden ausgegeben. Xetra-Symbole werden nur beim Alpha-Vantage-Abruf von `.DE` auf `.DEX` übersetzt. Leere Anbieterantworten gelten als fehlende Abdeckung, nicht als erfolgreicher Datensatz.

## Validierung

`node --test tests/*.test.mjs` umfasst Finanzmathematik, Datenlücken, SEC-YTD/EPS-Logik, Gewichtsflächen, Anbieter-Prozente und echte SQLite-Persistenz einschließlich Nutzertrennung und paralleler CAS-Änderungen. TypeScript und Produktionsbuild zusätzlich prüfen. Mit echten persönlichen Keys freigeschaltete Premium-Daten können erst nach deren Einrichtung live geprüft werden.

Primärdokumentation:
- https://www.sec.gov/search-filings/edgar-application-programming-interfaces
- https://www.alphavantage.co/documentation/
- https://www.alphavantage.co/premium/
- https://finnhub.io/docs/api
- https://github.com/Finnhub-Stock-API/finnhub-python/blob/master/finnhub/client.py
- https://github.com/Finnhub-Stock-API/finnhub-go/blob/master/api/openapi.yaml
