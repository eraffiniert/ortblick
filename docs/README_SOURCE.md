# OrtBlick
Private location dashboard, built with React, TypeScript, Vinext and Cloudflare D1. The Sites platform enforces owner-private access. The app separately requires an authenticated ChatGPT user for preferences and interactive data routes. Preview authentication is enabled only by `import.meta.env.DEV` and is excluded from production.

## Features
- Permanent home/work anchors, additional named locations, session GPS tracking with permission and accuracy/timestamp.
- Server-persisted preferences with optimistic revision checks, JSON export/import validation.
- Weather/UV (with independent Bright Sky/DWD fallback where available), official regional NINA alerts and geometry context, UBA measurements, CAMS pollen forecasts, PEGELONLINE gauges, Energy-Charts spot prices with direct SMARD fallback and BfS ODL measurements.
- Reference water analyses for Cologne (2025 means, 2026 edition), explicit manual provider checks.
- OSRM car routes, highway warning/construction/closure feeds filtered around the route; alternate routes and sampled weather. External directions for public transport, cycling and walking.
- Source freshness, stale/error handling, read acknowledgement without clearing warnings, responsive light/dark layout.

## Live data and limitations
Never treat missing data as an all-clear. A successful HTTP fetch does not establish that the measurement itself is current. Weather, gauge and radiation values older than two hours are labeled stale. UBA measurement time is displayed explicitly. Water references are curated historical values, never live safety confirmations. Current home begins as an explicitly labeled Cologne city-centre starting point, not a confirmed personal address.

Warnings are taken from the district-level NINA dashboard, with geometry used to distinguish a point inside the affected area from a regional notice. Empty responses cover only the connected source. No guarantee of all hazards. Original alert text is rendered as plain text. Users should retain NINA/Cell Broadcast.

OSRM travel time excludes current traffic. Highway messages within one kilometre of the computed route may refer to the opposite direction. No inferred delay is added to OSRM duration. Route warning coverage currently covers the origin and destination warning regions only; intermediate regions are not fully monitored. Weather samples cover start/middle/end, not every part of the route. No traffic-adjusted ETA, full local-road feed, public-transport realtime feed, push notification or unattended background refresh is claimed. Configured departure time is used for a basic weather comparison.

GPS is not stored as a named place, but coordinates needed for data retrieval may be present in private server caches. Map loads are explicit. Location searches go to Nominatim only on submit. Required attribution is shown in the Sources page.

## Data providers
- https://open-meteo.com/en/docs (weather, CC BY 4.0)
- https://open-meteo.com/en/docs/air-quality-api (CAMS pollen forecast)
- https://warnung.bund.de (BBK/NINA, issuing authorities)
- https://luftdaten.umweltbundesamt.de (UBA API)
- https://pegelonline.wsv.de/webservice/dokuRestapi (WSV, DL-DE BY 2.0)
- https://api.energy-charts.info (Fraunhofer ISE, provider-specific license_info; SMARD CC BY 4.0)
- https://www.imis.bfs.de/ogc/opendata/ows (BfS)
- https://nominatim.openstreetmap.org (OpenStreetMap ODbL; explicit search, serialized requests)
- https://project-osrm.org and https://verkehr.autobahn.de
- RheinEnergie original analyses are linked in lib/water-reference.json.

## Development
Dependencies use the Sites installation helper. Generate migrations after schema changes with `npm run db:generate`. Follow the Sites workflow for build, local D1 migrations, preview, exact-source packaging and private deployment.

Run `node --experimental-strip-types --test tests/core.test.mjs` and `node node_modules/typescript/bin/tsc --noEmit`.

`/api/health` tests only public Cologne data and database availability behind the platform's private access boundary, without reading user preferences. Sources refresh while the dashboard is open, at a 2-minute check cycle with provider-specific server cache TTLs. No background automation is configured.
