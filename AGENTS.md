# Gildra agent contract

The agent may read and modify all files in this repository.

Allowed:
- application and frontend changes;
- backend and API changes;
- PostgreSQL migrations;
- local data imports;
- local builds and tests;
- restarting local development services.

Do not commit or push unless explicitly requested.
Production deployment, migrations, data imports, and service restarts are allowed only when explicitly requested by the user. Verify backup, rollback, and service health before production changes.
Preserve existing user changes.

## Frontend code

Before writing frontend code read [docs/llm/frontend.md](docs/llm/frontend.md): where each part of the site lives, the one shared way to do each common job (loading, storage, numbers, words, motion) and the limits. After a change run `npm run verify`; it must pass.

## LLM context and visual direction

**Design contract (owner decision, 21–22 December 2026): dense tool pages; the key block wears one thin painted frame.** Frames are the site's signature: never remove them all, never one inside another, none on rows, tables, filters or buttons (contract §3.1). (owner exception, 22 Dec 2026: the home page, the professions hub, the Forever hub and the profile section switcher keep the classic painted look — `components/classic`, do not flatten them) Before any UI work read [docs/design/reference/README.md](docs/design/reference/README.md): density and first-screen numbers, one template per kind of page, phone rules, SEO in the markup. The answer (table, list, map) starts on the first screen, no empty space, ornaments, glow or weather; pages of one kind share the same blocks in the same order. After a UI change run `npm run design:density -- <base-url> <path…>`; it must exit 0. The earlier "material atlas" and its locked reference are retired.

For UI/visual work read the contract, then `packages/atlas-ui/README.md` (components, which layout when, a full page example), `design.md` and `docs/llm/atlas-theme.md` (only the parts you need: `grep -n '^#'` first, then `sed -n` ranges; backend, deploy and data tasks skip them). Which doc for which task, and the token rules: `docs/llm/session-economy.md`. The site is `apps/web/` (web paths below are relative to it); shared code is in `packages/`. User instructions take precedence. For visual decisions these documents supersede older UI descriptions in `CLAUDE.md` and historical notes.

Earlier direction (22 October 2026, now refined by the fixed reference above): every public page, including the homepage, uses section artwork, dark glass surfaces, serif headings and the selected character's accent. Use the shared top navigation. The book implementation and assets are preserved but not mounted or preloaded by the active site. Use genuine Valyro components and motion through shared adapters for public UI; preserve reduced-motion behavior. Earlier book/amber-only guidance in historical documents is superseded. See `docs/llm/navigation-redesign.md`.

**Brand kit:** logo, colours, type, icons and voice in one place — [docs/brand/BRANDKIT.md](docs/brand/BRANDKIT.md).

**Clean UI (owner, 5 November 2026):** no UI junk — no "where this data comes from" lines, explanations of the obvious, repeated headings, counters for the sake of counters, IDs, build numbers, beta/QA/coming-soon words or per-section disclaimers. Rules and a live-page audit: the skill `gildra-clean-ui` (`node ~/.claude/skills/gildra-clean-ui/scripts/clean-ui-audit.cjs <url>`).

**Icons and pictures:** roles, mechanics, sections and gear slots use our own set (`@gildra/atlas-ui/icons/game`, `/icons/sections`), interface signs lucide-react, classes, spells and items the game's icons through `lib/games/wow/assets.ts`. Do not draw or generate new frames (the kits exist: `components/wow/shared/frames`), ornaments or backgrounds. If a sign of the game itself is missing, look in the local archive of its interface textures (`/home/debian/wow-assets/README.md`; data only, run nothing from it), copy the one icon to `apps/web/public/assets/wow/ui/` with a `SOURCE.md` line and never present it as ours.

**Kit first.** Use a component of `packages/atlas-ui`. A change there also reaches the public package: `scripts/components-repo/README.md`. The map engine is `packages/farsight`, published by `scripts/farsight-repo/sync.sh`.

Valyro next: before writing a UI component, look it up in Valyro (the project `valyro` MCP server, or `npm run valyro -- search <query>`) and install it with `npm run valyro:add -- <name>`, never by hand or with bare `npx valyro-cli`. Keep vendor sources unchanged except recorded adaptations and run `npm run valyro:check`. Updating snapshots, adaptations and Pro login: `docs/llm/valyro-cli.md`.

Find the route, component, stylesheet and data source before editing. Preserve EN/RU behaviour and real data contracts. Never invent account characters or present fixtures as live statistics. For UI changes verify desktop/mobile, EN/RU, loading/empty/error states, focus, reduced motion, and screenshots after fonts and animations finish.

## Gildra Engine

For Gear Picker combat, rotations, calibration or hybrid scoring, start with [the permanent plan](docs/gildra-engine/README.md). Check the next task and rejected experiments before coding. Keep task status, measurements, decisions and the next reproducible step current in Russian.
