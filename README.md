# OrtBlick

A private research dashboard for local conditions, global situational awareness, and financial markets. Explore an interactive globe, regional warning areas, and clearly identified data sources.

> **Application language:** The user interface is currently available in **German only**. This README is provided in English.

## Features

- **Locations:** Favorite places, official alerts, weather, environmental measurements, water levels, electricity prices, and routes.
- **Global situation:** A dark 3D globe and map with regional travel advisories, conflicts, natural hazards, health alerts, news, elections, and public infrastructure.
- **Observation layers:** Public webcams and favorites, satellites and orbits, air and maritime traffic, and weather overlays. Coverage and freshness depend on the source, API credentials, and provider permissions.
- **Political context:** Country and regional profiles, parliaments, and elections with regional hatching and result views.
- **Financial markets:** Stock and ETF watchlists, quarterly financials, price charts, technical indicators, analyst and fund views, and a market heatmap.
- **Settings:** Database-backed personal selections, map preferences, and encrypted API credentials.

## Technology

| Component | Technology |
| --- | --- |
| Frontend | React 19, TypeScript, Tailwind CSS, Lucide |
| Application | Vinext with an App Router structure and Vite |
| Runtime | Cloudflare Workers |
| Database | Cloudflare D1 / SQLite, Drizzle migrations |
| Map | MapLibre GL and local GeoJSON data |
| Satellites | satellite.js / SGP4 |
| Authentication | ChatGPT Sites; local development sign-in for previews |

## Local setup

Requirements: Node.js 24 and pnpm **11.25.0**, as specified in the package configuration. The project uses `pnpm-lock.yaml`; do not generate a separate npm lockfile.

```bash
npm install --global pnpm@11.25.0
pnpm install --frozen-lockfile
pnpm dev
```

The portable development environment uses `http://localhost:5173` by default. Initialize D1 using the SQL migrations in `drizzle/`. The production database is not included. The existing Vite configuration defines the local D1 binding `DB`.

For local encrypted credential storage, copy `.dev.vars.example` to `.dev.vars` and set your own randomly generated `INTEGRATION_MASTER_KEY`. Then enter provider API keys in the local application's settings.

```bash
# Generate a personal 256-bit key. Run locally and keep the result private:
node -e "console.log(require('node:crypto').randomBytes(32).toString('base64url'))"
```

## Validation and build

After installing dependencies:

```bash
pnpm exec tsc --noEmit
node --test tests/*.test.mjs
pnpm build
```

The source export was checked for completeness and unintended secrets. The financial and rendering checks that run without additional packages passed. A full dependency installation, production build, and browser test were not repeated for this otherwise unchanged source export.

## Hosting and access control

**A GitHub repository is not a standalone deployment.** The exported application still targets Cloudflare Workers, D1, and Sites authentication. Hosting it elsewhere requires adapting the runtime, database, and authentication.

The existing `.openai/hosting.json` is retained to preserve the association with the original application. Configure this association explicitly for an independent installation. The export does not modify the existing Site or configure automatic deployment through GitHub Actions.

Some maintenance and background routes rely on the private access controls enforced by Sites. Do not expose them publicly during a migration without equivalent protection. Local preview authentication is not a substitute for production authentication.

## Data coverage and limitations

A valid API key does not guarantee data coverage. Some international company fundamentals, analyst data, and air or maritime traffic datasets require additional permissions or paid provider plans. Missing or outdated data must not be interpreted as an all-clear.

The financial market heatmap shows a provider-defined sample of active US stocks, not the entire global market. The application does not execute securities orders. Data updates require no language-model calls and are checked while the application is in use, subject to source-specific refresh intervals.

## Documentation

The supporting documents retain their existing languages.

- [Global situation and data sources](WORLD_DATA.md)
- [Financial data, indicators, and API setup](FINANCE_DATA.md)
- [Existing private background updater](BACKGROUND_UPDATES.md), the former ChatGPT scheduled task was disabled.
- [Export scope and provenance](EXPORT.md)
- [Original project README](docs/README_SOURCE.md)

Third-party licenses and source attributions are retained. No new open-source license was assigned to this export.
