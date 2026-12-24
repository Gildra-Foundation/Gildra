# Gildra — project guidance for Claude Code

Gildra is a WoW gaming-intelligence product: **gaming product first → decision
tool second → analytics dashboard third**. Production: https://wowarcana.com

This file and `AGENTS.md` are already in context — never `cat` them again. Token
economy (model/effort, quiet builds, reading map, brief template):
[docs/llm/session-economy.md](docs/llm/session-economy.md).

**Before writing frontend code read [docs/llm/frontend.md](docs/llm/frontend.md)**: where each part of the
site lives, the one shared way to do each common job, and the limits `npm run verify` enforces.

## Stack & map

- Next.js 16 App Router + React 19 + TypeScript, Go 1.26 API/River worker,
  PostgreSQL, ClickHouse and Redis.
- **Monorepo (npm workspaces):** the site is `apps/web/` (`@gildra/web`) —
  every web path below (`app/`, `components/`, `lib/`, `scripts/` …) is
  relative to it; shared code is in `packages/` (`@gildra/atlas-ui` kit,
  `@gildra/game-data`); services keep their own builds (`backend/`,
  `scraper/`). Run npm scripts from the repo root (they pass through to the
  web workspace); ESLint config is the root `eslint.config.mjs`.
- **Pages are configs of blocks.** Page definitions live in
  `lib/games/<slug>/pages/*.ts` (`definePage` → `{ en, ru }`); route files
  `app/(site)/**/page.tsx` and their `app/ru/**` mirrors are three-line wrappers
  (two root layouts, so the server sends the right `<html lang>`; shared
  document in `app/root-document.tsx`, unmatched URLs → `app/global-not-found.tsx`).
  Blocks live in `components/blocks/<game|shared>/<name>/` and are mapped in
  `lib/blocks/registry.ts`. The page wrapper (Icons, `.app/.main`, Reveal)
  comes only from `components/layout/PageShell.tsx`; the one top bar (book
  contents, EN/RU, GILDRA) is global (`components/platform/navigation/`) and
  the legal line is `AtlasFrame`'s footer — pages render no header/footer. The full contract, plus
  "add a block / page / game" recipes, is in
  [components/blocks/README.md](apps/web/components/blocks/README.md) — read it before UI work.
- Games: `lib/games/registry.ts` is the single source of game identity, URL
  prefix (WoW = site root, others `/<slug>/`), nav tasks, footer and legal
  text. Never add `app/[game]`.
  **WoW-only MVP:** `MVP_VISIBLE_GAMES` in the registry decides which games the
  public site shows; `lib/mvp.ts` (`hiddenForMvp()`) makes routes of hidden games
  and the fixture pages (/patches, /compare, /profile/*, /diablo, /genshin/**)
  answer 404. The account chip of the platform header is
  `components/auth/AccountChip.tsx` (real `/api/auth/status`, never a made-up name).
- Block pages so far: `/tier-lists` (one `wow.tierWorkspace` block
  around `components/TierSection.tsx`), `/specs/[slug]`, `/privacy`, and all of
  `/league-of-legends/**` (+ `/ru` mirrors). The WoW hub `/wow` is the atlas
  page `components/wow/home/WowHome.tsx` (links only; the full tier
  filters/table/detail experience lives only on `/tier-lists`). `/database`,
  `/library` and the 404 (`components/layout/NotFoundPage.tsx`) are app
  pages. UI strings via `lib/i18n.ts` (`t`, `tNav`) in server code — client
  components take strings as props or from a local `*Copy.ts`; game terms stay
  English; links through `p(lang, href)` / `gameHref`; anchors through
  `lib/anchors.ts`.
- Styling: inner pages (everything except the landing scene and the contents
  book) use the **atlas theme**: tokens in `app/styles/atlas-theme.css`, the
  kit `@gildra/atlas-ui` (`packages/atlas-ui/`, README there; the app adapter is `components/atlas/`), rules in
  `design.md`, recipes in `docs/llm/atlas-theme.md`; `npm run atlas:check`
  guards token-only stylesheets. `app/globals.css` is only an ordered `@import`
  index; legacy tokens in `app/styles/tokens.css`, shared rules in
  `app/styles/*.css`, each legacy block's CSS next to the block. Class names are never renamed; block-level
  compaction uses `@container` (containers: `.section`, `.cards-row`); new UI
  uses Tailwind CSS and shadcn/ui on the same tokens without changing the
  visual language. **Valyro first:** a component Valyro has (MCP `valyro`,
  `npm run valyro -- search …`) is installed with `npm run valyro:add -- <name>`
  and used through an atlas adapter, not hand-written; snapshots, adaptations
  and updates: [docs/llm/valyro-cli.md](docs/llm/valyro-cli.md).
- Data: block `load` functions read server-side data through `lib/`
  (`lib/data/*` — game data, the live season, M+ routes and raid guides —
  and `lib/platform/*`); components receive it as props. `data/site.ts` is
  only the tier workspace's labelled sample. Game icons/artwork resolve **only** through
  `lib/games/wow/assets.ts` (files in `public/assets/**`, hero/raid artwork
  `public/bg.jpg`). Never invent data, links or game assets.

## Hard design rules

- **Design contract (21 Dec 2026): dense tool pages with one thin painted frame on the key block** (22 Dec 2026: frames are the site's signature, never remove them all; owner exception: the home page, the professions hub, the Forever hub and the profile section switcher keep the classic painted look — `components/classic`, do not flatten them) — [docs/design/reference/README.md](docs/design/reference/README.md) is the first
  read for any UI task: density and first-screen numbers, one template per kind of page, phone rules, where a frame goes (§3.1). No frames on rows,
  tables, filters or buttons, no frame inside a frame, no empty space. Check with `npm run design:density -- <base-url> <path…>` and `npm run design:widths -- <base-url> <path…>` (tablets, laptops), exit 0.
- **Kit:** components, "which layout when" and a full page example are in [packages/atlas-ui/README.md](packages/atlas-ui/README.md).
- **Brand kit:** logo, colours, type, icons and voice in one place — [docs/brand/BRANDKIT.md](docs/brand/BRANDKIT.md).
- **Clean UI:** no junk text (data provenance, explanations, service words, repeats) — follow
  the skill `gildra-clean-ui` on every UI change.
- At most one still picture behind or beside the heading, a solid body under it. No full-page fixed layer.
- Honest UI only: no `href="#"`; unfinished things are not shown.
- Full rules live in [design.md](design.md) — **read it before UI/design work only**
  (not for backend, deploy or data tasks) and follow the `gildra-design-director` skill workflow
  ([.claude/skills/gildra-design-director/SKILL.md](.claude/skills/gildra-design-director/SKILL.md)).

## Working on UI

1. Check current render and `git diff` first; never redesign blind.
2. Design tasks require baseline and final screenshots
   of the touched pages at 1440 en and 390 ru
   (`npm run design:density -- <base-url> <path…> --out <dir>` takes both), plus a critique → fix pass.
3. Audit-only requests use the `design-review` agent
   ([.claude/agents/design-review.md](.claude/agents/design-review.md)).
4. Figma is used only when the user provides a concrete frame/node link (or an
   explicit Figma task) and the plugin is authorized. Context7 is for current
   Next.js/React/Playwright docs — not for product decisions.

## Checks & permissions

- Project checks: `npm run verify` (all static checks and unit tests, short output), then `npm run build` before a release,
  and `go vet ./... && go test ./...` in `backend/`. Dev: `npm run dev`; prod-like: `npm run start`;
  screenshots: `npm run design:capture -- --deterministic`, pixel gate:
  `npm run design:compare <baseline> <run>` (0 px + no overflow on `/`, `/ru`,
  `/tier-lists`), block gallery: `/dev/blocks` (`--blocks` captures every block).
- Commit, push and deploy happen **only with the user's explicit permission**
  (successful CI on `master` deploys to OVHcloud).
- More context: [README.md](README.md).

<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
