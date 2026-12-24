# Frontend: where things are, one way for each job

Read this before writing code in `apps/web` or `packages/atlas-ui`. Paths are from `apps/web`.
After a change: `npm run verify` (types, lint, unit tests, module shape, tokens, routes; about two minutes).
One check: `npm run verify -- lint`. It prints one line per check and only the errors of what failed.

## Layers

`app/` (routes, three-line wrappers) → `components/` (screens and parts) → `lib/` (data and logic, no React screens) → `packages/atlas-ui` (the kit).
Imports go only to the right. A feature of `components/wow/<feature>` never imports another feature: shared parts live in
`components/wow/shared`, shared data in `lib/data` or `lib/wow`. ESLint and `npm run modules:check` refuse the rest.

| To change | Open |
| --- | --- |
| A page's address, title, preview | `app/(site)/<path>/page.tsx`; its Russian twin comes from `npm run routes:mirror`; previews: `lib/og/routes.tsx` |
| Top bar, menus, language switch | `components/platform/navigation`, `components/platform/locale` |
| Search window and results | `components/platform/search`, `lib/search` |
| Library: lists, records | `components/library`, `components/database`; reading: `lib/library`, `lib/api/client.ts` |
| Mythic+ dungeon, hub, meta, stats | `components/wow/mythic`, `mythicMeta`, `mythicCommunity`, `mplusLeaderboard`; data: `lib/data/wow/mythic` |
| Raids | `components/wow/raid`; data: `lib/data/wow/raid` |
| Classes, specs, talents, tier lists | `components/wow/classes`, `components/talents`, `components/blocks/wow/tierWorkspace` |
| WoW Forever | `components/wow/forever`, `lib/forever` (`docs/forever/DESIGN.md`) |
| World map | `components/wow/worldMap` (`engine/` draws, `ui/` is the chrome around it) |
| Auction, gear optimizer, character | `components/wow/auction`, `components/wow/audit`; the calculation itself: `lib/wow/auctionGear*`, `lib/wow/gearFarm`, `lib/wow/gear` (`docs/gildra-engine/`) |
| Transmog, 3D models | `components/wow/transmog`, `lib/wow/transmog`, `lib/wow/zamModelViewer.ts` |
| Signed-in home, account | `components/arcana`, `lib/arcana` |
| Articles and their editor | `components/articles`, `lib/articles` |
| Frames, painted pages | `components/wow/shared/frames`, `components/classic` |

## One way for each job

| Job | Use | Not |
| --- | --- | --- |
| Load JSON in the browser and show it | `useRequest(url)` — `lib/client/useRequest.ts` | `useEffect` + `fetch` + three states |
| A list with "show more" and Back | `usePagedList` — `lib/client/usePagedList.ts` | pages and scroll kept by hand |
| Send or load once | `requestJson(url, { body })`, `cachedJson(url)` — `lib/client/request.ts`; a failure is a `RequestError` with `code` and `status` | bare `fetch` in a component |
| Read our API on the server | `internalApiJson` — `lib/api/internal.ts`, `lib/api/client.ts` (deadline, cache, last good answer) | `fetch(process.env…)` |
| Remember something in the browser | `useStored(key, parse)`, `readStored`, `writeStored` — `lib/client/stored.ts` | `localStorage`, a `try`/`catch` of your own |
| A media query in React | `useMediaQuery` — `lib/client/useMediaQuery.ts`; for layout use CSS | `matchMedia` in an effect |
| Respect "less motion" | `lessMotion()` — `@gildra/atlas-ui/motionPreference` | reading the media query only |
| Rise on scroll | `arrivalMotion` — `components/motion/arrivalMotion.ts` | a new observer and animation set |
| Numbers, shares | `formatNumber`, `formatPercent` — `lib/format.ts` | `toLocaleString`, a local `percent()` |
| Dates, clocks, coins, Russian plurals | `@gildra/atlas-ui/format` | a local `plural()` |
| Words | `<feature>Copy.ts` with `{ en, ru }`, read `copy[lang].key` | `lang === "ru" ? "…" : "…"` |
| Links | `p(lang, href)` — `lib/i18n-paths.ts` | `"/ru" + href` |
| Table, card, tabs, dialog, empty state… | the kit: `packages/atlas-ui/README.md`, live at https://components.wowarcana.com | new markup and CSS |
| A painted map, tiles, zoom | `Farsight` — `packages/farsight` (public copy: `scripts/farsight-repo`) | a second map engine; game names inside it |
| A 3D model | `ModelStage` — `lib/wow/modelStage.ts` | a second camera, wheel and touch code |
| Class, spec, spell, item pictures | `lib/games/wow/assets.ts` | a path to the file |

## Shape of a file

- One file does one thing and is named after it; at most 500 lines of code (tables of game data are not counted).
- Logic that needs no React goes to a `.ts` beside the component, with a test in `tests/atlas/<name>.test.ts`.
- `export` only what another file imports. Unused exports, dead files and import cycles fail `npm run modules:check`.
- `scripts/module-debt.json` lists what is still wrong. It only shrinks: after paying some off run
  `node scripts/check-modules.mjs --update` in `apps/web`.
- A comment says why, never what. An `eslint-disable` carries its reason.
- State that follows from props or other state is computed, not kept in `useState` and synced by an effect.
- A server component is the default; `"use client"` goes on the smallest part that listens or remembers.
- What a server component draws is sent twice, as HTML and as data. A part repeated in every row or on every page (an icon with
  its stand-in, the footer, a picture with its srcset) is a small client component that gets short props: `CatalogGlyph`,
  `PictureIcons`, `FooterNavigation`, `AtlasFrameArt`. Give it one language's words, not `{ en, ru }`.
