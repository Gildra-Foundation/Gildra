<div align="center">
  <h1>Gildra</h1>
  <p>Gildra powers <strong>WowArcana</strong>, a World of Warcraft guide and toolkit for planning dungeon runs, comparing specializations and finding gear.</p>
  <p>
    <a href="https://wowarcana.com/">Midnight</a> ·
    <a href="https://wowarcana.com/wow/forever">Forever</a> ·
    <a href="#architecture">Architecture</a> ·
    <a href="#run-locally">Local setup</a>
  </p>
</div>

[![WowArcana Midnight homepage with weekly picks by role and shortcuts to dungeons, characters, raids and the auction house](docs/portfolio/home.jpg)](https://wowarcana.com/)

## Plan your next run

Heading to [Scholomance in Forever](https://wowarcana.com/wow/forever/dungeons/scholomance)?
Check who has the Skeleton Key before your party sets out. Open the entrance
on the world map, pick your role for preparation tips, then follow the route
and check which bosses drop the items you need.

[![Scholomance guide showing the key requirement, entrance coordinates, role filters and tabs for the map, route and loot](docs/portfolio/scholomance.jpg)](https://wowarcana.com/wow/forever/dungeons/scholomance)

## Explore the tools

| [Mythic+ meta](https://wowarcana.com/wow/mythic-plus/meta) | [Gear finder](https://wowarcana.com/wow/forever/auction) |
| --- | --- |
| ![Tank specializations with weekly presence, changes and trend lines](docs/portfolio/meta.jpg) | ![Forever gear search with a sample Fury warrior, gold budget and equipment slots](docs/portfolio/auction.jpg) |
| Compare tanks, healers or damage dealers across the week's top 2,000 keys. The percentages show how often each specialization appears in its role. | Import a WoWSims character or try a sample build. Choose the slots you want to improve, then search dungeon and raid drops or set a gold budget for the auction house. |

### Explore Azeroth across expansions

Open [Kalimdor](https://wowarcana.com/wow/map/12-kalimdor), search for a place
or event, and use the expansion timeline to compare versions of the map.
The site supports English and Russian, including localized names for places,
items and quests.

[![Kalimdor with a searchable zone list, map markers and the expansion timeline](docs/portfolio/12-kalimdor.jpg)](https://wowarcana.com/wow/map/12-kalimdor)

## How the catalog works

A quest reward connects two records. The quest page can show the item's
tooltip, and the item page can point back to the quest as a source.
The same relationship model links talents to prerequisites and spells to effects.

Importers retain source documents and build history. Publication checks
keep the last verified data available when a new import fails validation.
See the [data model](docs/catalog-data-model.md) and [import pipeline](docs/catalog-import.md).

## Architecture

```mermaid
flowchart LR
    Visitor[Browser] --> Edge[Cloudflare]
    Edge --> Proxy[nginx]

    Proxy --> Web[Next.js web]
    Proxy --> API[Go API + River workers]

    Sources[Battle.net · DB2/Wago · tier sources] --> Ingestion[Go importers + Python scrapers]
    Ingestion --> Postgres[(PostgreSQL)]

    Web --> API
    API --> Postgres
    API --> ClickHouse[(ClickHouse)]
    API --> Redis[(Redis)]

    CI[GitHub Actions] --> Registry[GHCR images + attestations]
    Registry --> Proxy
```

The web app, Go API and background workers run in separate processes. OpenAPI is the
shared contract between generated Go server types and the TypeScript client.
See [the architecture notes](docs/architecture.md) for storage and runtime
details.

## Repository map

| Path | Responsibility |
| --- | --- |
| `apps/web/` | Public Next.js site (`app/`, `components/`, `lib/`, `scripts/`, `tests/`) and API client — npm workspace `@gildra/web` |
| `packages/` | Shared npm workspaces: `@gildra/atlas-ui` (atlas kit), `@gildra/game-data` (game data) |
| `backend/` | Go API, workers, importers, GraphQL, and database migrations |
| `scraper/` | Source profiles, parsers, publication services, and tests |
| `infra/` | nginx, PostgreSQL initialization, and scheduled refresh units |
| `.github/workflows/` | Continuous integration and controlled deployment |
| `docs/` | Architecture, catalog model, imports, sources, and deployment |

Run `npm ci` from the repository root to install all npm workspaces.
Web scripts also run from the root (`npm run build` → `npm run build -w @gildra/web`).
Services (`backend/`, `scraper/`) keep their own build contexts.

## Run locally

### Prerequisites

- Node.js 22.23.2 or compatible Node.js 22 release
- npm
- Go 1.26.6 for backend development
- Docker Desktop or Docker Engine with the Compose plugin for the full stack

### Full stack with Docker

Copy the environment template and replace every `change-me-*` value before
starting the stack.

```powershell
Copy-Item .env.example .env
docker compose -f compose.yml -f compose.local.yml config
docker compose -f compose.yml -f compose.local.yml up --build
```

The local nginx gateway is available at <http://localhost:8088>. PostgreSQL,
Redis, and application services remain on the internal Compose network;
ClickHouse is exposed only on loopback by `compose.local.yml` for diagnostics.

Stop the stack without deleting its named volumes.

```powershell
docker compose -f compose.yml -f compose.local.yml down
```

### Frontend-only preview

Use the frontend alone to work on the homepage and tier lists.
Catalog routes still require the Go API.

```powershell
npm ci
npm run generate:api
npm run dev
```

## Verification

Run these checks from the repository root in PowerShell.

```powershell
# Web
npm ci
npm run generate:api
npm run typecheck
npm run build

# Go API and migrations
Set-Location backend
go generate ./...
go tool goose -dir migrations/postgres validate
go tool goose -dir migrations/clickhouse validate
go vet ./...
go test -race ./...

# Requires a running Docker daemon for Testcontainers
go test -tags=integration -count=1 -timeout=10m ./integration
```

Scraper verification uses the same container that runs in production.

```powershell
Set-Location ..
docker build -t gildra-scraper-check ./scraper
docker run --rm -e SCRAPE_DO_TOKEN=TESTTOKEN gildra-scraper-check /app/config/production.json --preflight
docker run --rm --entrypoint python -v "${PWD}:/workspace:ro" -w /workspace gildra-scraper-check -m unittest discover -s scraper/tests -p 'test_*.py' -v
```

## Catalog documentation

- [Catalog API](docs/catalog-api.md)
- [Data model and relationship graph](docs/catalog-data-model.md)
- [Import and verification pipeline](docs/catalog-import.md)
- [All The Things source policy](docs/catalog-source-all-the-things.md)
- [OVHcloud deployment](docs/deploy-ovh.md)

## Data and trademark notice

This repository does not include production databases, credentials, private
API responses, or scraped page archives. Importers require separately supplied
credentials and reviewed source access.

World of Warcraft, Warcraft, Battle.net, Blizzard Entertainment, and related
marks and game assets are property of their respective owners. Gildra is an
independent fan project and is not affiliated with or endorsed by
Blizzard Entertainment. See [NOTICE](NOTICE) for the asset and trademark
boundary.

## License

Gildra as a whole and new original contributions are licensed under the
[GNU Affero General Public License, version 3 only](LICENSE) (AGPL-3.0-only).
If you modify the program and users interact with it remotely over a network,
prominently offer them free access to the Corresponding Source of your version
(section 13). For distribution of copies, see sections 4–6.

Earlier MIT grants remain in effect for the material they cover. See [NOTICE](NOTICE)
for the preserved MIT terms and the exclusions for third-party software, game
data, artwork and trademarks.
