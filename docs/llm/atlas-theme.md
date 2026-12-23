# Atlas theme — recipes for AI edits

Rules and numbers: [docs/design/reference/README.md](../design/reference/README.md). Components, "which layout when" and a full page
example: [packages/atlas-ui/README.md](../../packages/atlas-ui/README.md). Paths below are relative to `apps/web/`.

## Change the look of every page

| Request | Edit |
| --- | --- |
| Another accent | `--atlas-accent`, `--atlas-accent-strong`, `--atlas-accent-wash*`; the four site themes are in `app/styles/site-theme.css` |
| Darker or lighter blocks | `--atlas-bg`, `--atlas-surface*`; keep text contrast ≥ 4.5 |
| Another heading font | load it in `app/root-document.tsx` (`next/font`, latin and cyrillic), keep `--atlas-font-display` pointing at it |
| Text size | the `--atlas-text-*` scale; body never below 15 px |
| Page width | `--atlas-container`, `--atlas-gutter` |
| Corners | `--atlas-radius-card`, `--atlas-radius-control` |
| Gap between sections | `--atlas-section-gap`, at most 48 px |
| The still picture of a section | its entry in `lib/atlas/scenes.ts` (`<AtlasFrame scene="…">`; link previews read the same entry) |

After a token change look at one page of each kind (reference §4) at 1440 and 390 and run `npm run design:density` on them.

## Change one component everywhere

Edit `packages/atlas-ui/src/<Component>.module.css` (look) or `.tsx` (structure). Keep props compatible. Update its row in the kit's
README and its example in `scripts/components-repo/template/gallery/demos/<Name>.tsx`.

## Build a page

1. `npm run new:feature -- <name>`, then `npm run new:page -- <path> <name>`: it writes the route and its `/ru` mirror.
2. Find the kind of page in the reference (§4) and use its blocks in its order. A page of the same kind reuses the same component.
3. Words in `<name>Copy.ts` with `en` and `ru`. Data from `lib/`, `data/` or the API: never invent numbers or pictures.
4. The page's CSS module holds layout only, on tokens.
5. `npm run design:density -- <base-url> <path>`, `npm run atlas:check`, `npm run typecheck`, screenshots 1440 en and 390 ru.

## A page is too busy, or half empty

1. Write down which question each section answers. Remove what repeats the heading or a neighbour.
2. Move the answer up: heading, one row of filters, table or list.
3. Short sections side by side (`AtlasSplit`); filters beside the result (`AtlasWorkbench`); cards without a hole (`AtlasFillGrid`).
4. Long secondary detail goes into `AtlasDisclosure`, not away.
5. Remove borders until no more than one sits inside another.
6. Run `design:density` before and after.

## Make a page lighter

- `"use client"` only for controls. Strings come as props or from `*Copy.ts`; client code never imports `lib/i18n` (about 64 KB).
- Don't render what CSS hides; don't preload pictures the page does not paint.
- No client code that only makes blocks appear. No endless animation, filter or mask on a large layer.
- Never read request headers in the 404 files (`app/global-not-found.tsx`, `not-found.tsx` of both trees): they are prerendered, and
  headers would make every route dynamic.

## Move an old page to the kit

- Its hero becomes `AtlasHero`, its cards `AtlasCard`, section heads `AtlasSection`, its tables `AtlasTable`.
- Delete frame pictures, `border-image`, pseudo elements that drew ornaments, big paddings and variables nobody reads any more.
- Literal colours become tokens; class, quality and role colours stay on the data.
- Remove a second header with a logo. Delete the page's overrides in `app/styles/atlas-pages.css`.

## Where things are

| Area | Files |
| --- | --- |
| Tokens | `app/styles/atlas-theme.css`, themes in `app/styles/site-theme.css` |
| Kit | `packages/atlas-ui/src`, the app's adapter `components/atlas` |
| Accents of dungeons and raids | `lib/wow/dungeonArtDirection.ts`, `components/wow/raid/raidCardThemes.ts` |
| Top bar | `components/platform/navigation/` |
| 404 | `components/layout/NotFoundPage.tsx` |
| Token check | `scripts/check-atlas-tokens.mjs` (`npm run atlas:check`) |
| Density check | `scripts/design-density.mjs` (`npm run design:density`) |
| Old skins | `app/styles/atlas-pages.css`, `app/styles/wow-skin.css` |
