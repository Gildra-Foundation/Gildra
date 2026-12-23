# @gildra/atlas-ui — the atlas kit

The building blocks of every page of wowarcana.com: page frame, heading, sections, layouts, tables, controls, states, icons.
Mostly server components, styled only through the tokens in [`atlas-theme.css`](../../apps/web/app/styles/atlas-theme.css).
Design rules and numbers: [docs/design/reference/README.md](../../docs/design/reference/README.md).

- In the app, import from `@/components/atlas`: it adds the site's `AtlasFrame` (scenes, legal line) to the kit. Client
  components and icons have their own paths: `@gildra/atlas-ui/AtlasTabs`, `@gildra/atlas-ui/icons/game`.
- The kit is a workspace package of source TypeScript and CSS modules (`transpilePackages`). It never imports from the app
  (ESLint). Keep modules free of import-time side effects: a page then ships only the client parts it renders.
- [`scripts/components-repo/export.mjs`](../../scripts/components-repo/README.md) generates the standalone package from this
  folder, without paid third-party parts and game art. Edit here, never in the generated copy.

<!-- export:start -->
## Rules

1. **Tokens only.** CSS uses `var(--atlas-*)`: no hex colours, font names or raw `px` font sizes.
2. **Flat.** One surface colour, one thin line, one accent. A thin painted frame belongs only to the key block of a page (docs/design/reference §3.1); no glow, gradient text, texture or multi-layer
   shadow. An entity (a dungeon, a raid) differs by its data, one picture and its accent.
3. **One border level inside another at most.** A table in a section needs no panel around it.
4. **No holes.** A block fills its width. Unknown number of cards → `AtlasFillGrid`; two short sections → `AtlasSplit`;
   controls and a result → `AtlasWorkbench`.
5. **The answer first.** The list, table or map starts within 420 px at 1440 and 560 px at 390, from the top of the page.
6. **Words live apart from markup**, English and Russian side by side. No text about where the data comes from, how the page
   works, or what the heading already says.
7. **Readable.** Body 15 px, secondary 13 px, table rows 40–52 px, lines of 75 characters at most, numbers to the right with
   tabular figures, touch targets of 44 px or more.
8. **Real HTML.** One `h1` (`AtlasHero`), `h2` and `h3` in order, lists as `ul`/`ol`, tables as `table`, links as `<a href>`.
   Folded content stays in the HTML (`AtlasDisclosure`, `AtlasTabs`).

## Which layout when

| You have | Use | Not |
| --- | --- | --- |
| Values to compare across rows | `AtlasTable` | cards with the same three numbers in each |
| Cards of equal weight, any number of them | `AtlasFillGrid` | `AtlasGrid`: its last row can stay half empty |
| A number of cards you control | `AtlasGrid` with `fit` | |
| Two or three short sections | `AtlasSplit` | sections one under another with an empty right half |
| Filters or a form that change a result | `AtlasWorkbench`: controls in `rail`, the answer in `children` | a full-width form above the result |
| 2–4 views of the same thing | `AtlasTabs`, or `AtlasSegmented` when it is a filter | separate pages, a dropdown |
| Dated entries | `AtlasTimeline` | a card for each date |
| Ordered steps (the bosses of a raid) | `AtlasFillGrid` of `AtlasTile` with `index` | drawn paths, numbered cards |
| Facts about one thing (zone, timer, reward) | `AtlasMetaList` | a row of tiles |
| Two to four headline numbers a player compares | `stats` of `AtlasHero` | a counter section |
| Long secondary detail | `AtlasDisclosure` | deleting it, or showing it open |
| Neighbour pages (a boss and its spells, a class and its talents) | `AtlasRelatedLinks` | a "next steps" section of tiles, a "back to" strip |

## A new page in 15 minutes

1. Say in one sentence what the player came for. That is the first block: a table, a list or a tool.
2. Heading: `AtlasHero` with breadcrumbs and the title. A lede only if the title does not say enough.
3. The answer: pick the layout above. Filters go next to what they filter.
4. Up to three more sections. Each answers its own question; short ones share a row.
5. Close with `AtlasRelatedLinks`. Write the words in English and Russian, then look at 1440 and 390.

```tsx
import { AtlasEmpty, AtlasFrame, AtlasHero, AtlasMetaList, AtlasRelatedLinks, AtlasSection, AtlasSplit, AtlasTable } from "@/components/atlas";
import { LootIcon, TimerIcon } from "@gildra/atlas-ui/icons/game";
import { MetaIcon } from "@gildra/atlas-ui/icons/sections";
import { keysCopy } from "./keysCopy";

type Props = {
  locale: "en" | "ru";
  dungeons: { slug: string; name: string; timer: string; bosses: number }[];
  rewards: { level: number; itemLevel: number }[];
};

/** Server component: the data arrives as props, nothing waits for a click. */
export function KeysPage({ locale, dungeons, rewards }: Props) {
  const t = keysCopy[locale];
  const at = (path: string) => (locale === "ru" ? `/ru${path}` : path);
  return (
    <AtlasFrame lang={locale} scene="dungeons">
      <AtlasHero title={t.title} breadcrumbs={[{ label: "Mythic+", href: at("/wow/mythic-plus") }, { label: t.title }]} />

      {/* The answer: what the player came for. */}
      <AtlasSection id="timers" title={t.timers}>
        <AtlasTable
          label={t.timers}
          rows={dungeons}
          rowKey={(dungeon) => dungeon.slug}
          columns={[
            { key: "name", header: t.dungeon, rowHeader: true, cell: (d) => <a href={at(`/wow/mythic-plus/${d.slug}`)}>{d.name}</a> },
            { key: "bosses", header: t.bosses, numeric: true, cell: (d) => d.bosses },
            { key: "timer", header: t.timer, numeric: true, cell: (d) => d.timer },
          ]}
        />
      </AtlasSection>

      {/* Two short sections share a row; on a phone they stack. */}
      <AtlasSplit weights={[3, 2]}>
        <AtlasSection id="rewards" title={t.rewards}>
          {rewards.length ? (
            <AtlasTable
              label={t.rewards}
              rows={rewards}
              rowKey={(row) => String(row.level)}
              columns={[
                { key: "level", header: t.level, rowHeader: true, cell: (row) => `+${row.level}` },
                { key: "itemLevel", header: t.itemLevel, numeric: true, cell: (row) => row.itemLevel },
              ]}
            />
          ) : <AtlasEmpty title={t.noRewards} />}
        </AtlasSection>
        <AtlasSection id="rules" title={t.rules}>
          <AtlasMetaList columns={1} items={[
            { icon: <TimerIcon size={18} />, label: t.late, value: t.lateValue },
            { icon: <LootIcon size={18} />, label: t.chest, value: t.chestValue },
          ]} />
        </AtlasSection>
      </AtlasSplit>

      <AtlasRelatedLinks label={t.related} links={[{ href: at("/wow/mythic-plus/meta"), label: t.meta, icon: <MetaIcon size={18} /> }]} />
    </AtlasFrame>
  );
}
```

## Components

### Page

| Component | Use for | Key props |
| --- | --- | --- |
| `AtlasFrameShell` (`AtlasFrame` in the app) | Page wrapper: one content column of 1320 px, an optional still picture behind the heading, the footer | `art`, `artPosition`, `as`, `lang`, `footer` |
| `AtlasFrameFooter` | The footer alone, for a page outside the frame | `locale`, `legal`, `links`, `brand` |
| `AtlasHero` | Breadcrumbs, the page's `h1`, one line, actions, up to four numbers. `emblem` only for a real picture (a spec icon). `align="center"` only for short service pages (404, sign-in) | `title`, `breadcrumbs`, `lede`, `emblem`, `stats`, `actions`, `aside` |
| `AtlasBreadcrumbs` | The trail (built into the hero), with its JSON-LD | `items` |
| `AtlasSection` | Titled block, `h2` or `h3`; `aside` holds the filter or link of this block | `id`, `title`, `titleHidden` (the block names itself, e.g. a map), `description`, `aside`, `level` |
| `AtlasAnchorNav` | Links to the sections of a long page, the current one marked | `items`, `label` |
| `AtlasRelatedLinks` | One compact row of links to neighbour pages | `label`, `links: {href, label, icon}[]` |

### Layout

| Component | Use for | Key props |
| --- | --- | --- |
| `AtlasInstanceCard`, `AtlasInstanceLinks` | The one card of a dungeon, a raid or a lair on every hub: picture, name, one line of facts, its bosses as links with numbers and paintings | `layout` (`tile`, `row`), `frame`, `accent`, `meta`, `text`, `corner`; links: `ordered`, `columns`, `art`, `image`, `aside` |
| `AtlasPictureFrame`, `AtlasFrameRail` | One picture or map in a painted frame the app describes (`AtlasFrameKit`); never a frame inside a frame | `frame` (`atlasPictureFrame`, `atlasRailFrame`), `sizes` |
| `AtlasPlate` | The key block of a page on its thin painted plate; `variant="rim"` draws only the rails over a map | `art`, `scale`, `variant` |
| `AtlasFillGrid` | Cards without a half-empty last row: 13 cards become 3 · 3 · 3 · 2 · 2 | `min`, `max`, `gap`, `as`, `label` |
| `AtlasSplit` | Short sections side by side from 1100 px, stacked below | `weights` |
| `AtlasWorkbench` | A tool: controls in a sticky rail, the answer beside it; under 1100 px the rail stands above | `rail`, `side`, `width`, `sticky` |
| `AtlasGrid` | A plain grid for a number of cards you control | `min`, `fit`, `gap`, `as` |
| `AtlasPanel` | A surface for a form or a summary. Never a panel in a panel | `tone`, `padding`, `as` |
| `AtlasStepStrip` | Numbered steps in one line that stays under the header: the bosses of a raid. The chosen one stays in sight | `items`, `current`, `end`, `onSelect` |

### Content

| Component | Use for | Key props |
| --- | --- | --- |
| `AtlasTable` | The data table: sticky header, row headers, numbers to the right. `layout="cards"` turns rows into labelled blocks on a phone (short tables), `layout="rows"` keeps a long list dense; a column with `sort` gets a sort button in its header, and a phone keeps these buttons above the rows | `columns`, `rows`, `rowKey`, `label`, `layout`, `bare`, `rowProps` |
| `AtlasCard` | A link with a picture: raid, dungeon, boss. `layout="feature"` for one wide entry | `href`, `title`, `image`, `eyebrow`, `description`, `meta`, `accent` |
| `AtlasTile` | A link with an icon, no picture. `index` gives an ordered step its number | `href`, `icon`, `title`, `text`, `index` |
| `AtlasTimeline` | Dated entries: a column as wide as its longest date, the text beside it | `entries: {id, title, children}[]` |
| `AtlasMetaList` | Facts as label and value | `items`, `columns` |
| `AtlasStats` | Two to four numbers in a row (built into the hero) | `items`, `label` |
| `AtlasMoney` | A price in gold, silver and copper, read out in words | `value` (copper), `locale`, `coins` |
| `AtlasChart` | Bars in plain HTML; rows can link | `data`, `label`, `max`, `unit` |
| `AtlasMeter`, `AtlasMeterValue`, `AtlasChange`, `AtlasSparkline` | A bar beside a number, a change with its arrow, the line of a series in one cell | `value`, `max`, `color`; `values` |
| `AtlasCompare` | Two builds, items or players side by side; the better number is bright | `sides`, `rows` |
| `AtlasItemCard` | What a tooltip of the game says about an item | `name`, `color`, `level`, `kind`, `stats`, `effects` |
| `AtlasStars` | Stars of a run or a rating | `value`, `max`, `label` |
| `AtlasCountdown` | Time left to a reset or a start | `to`, `done` |
| `AtlasBadge` | A one- or two-word label | `tone`, `icon` |
| `AtlasDisclosure` | Folded detail that stays in the HTML | `summary`, `open` |
| `AtlasEmblem` | A holder for an identity picture | `size` |

### Game tools

| Component | Use for | Key props |
| --- | --- | --- |
| `AtlasTierList` | A tier list to read, or to sort by dragging, by two presses or by keyboard | `tiers`, `items`, `order`, `onOrderChange` |
| `AtlasNodeTree` | A talent tree: ranks, links, points; keeps the build possible | `nodes`, `ranks`, `onRanksChange`, `points` |
| `AtlasActionBar` | Abilities with their keys and cooldowns | `slots`, `onUse`, `columns` |
| `AtlasViewport` | A map or floor plan to zoom and drag, with marks on it | `src`, `width`, `height`, `children`, `activePoint` |
| `AtlasPhaseTrack` | A fight by the second: phases on top, one line for every ability | `duration`, `phases`, `lanes` |
| `AtlasCopyField` | A talent string, a macro or code to take away | `value`, `label`, `lines` |

### Controls

| Component | Use for | Key props |
| --- | --- | --- |
| `AtlasButton`, `AtlasLinkButton` | Actions; one `primary` in a block | `variant`, `size`, `icon`, `iconAfter`, `external` |
| `AtlasTabs` | Client: 2–6 views; every panel stays in the HTML | `tabs`, `label`, `defaultTab`, `variant` |
| `AtlasSegmented` | Client: one of 2–4 choices, as a filter | `options`, `value`, `onValueChange`, `aria-label` |
| `AtlasField` with `AtlasInput`, `AtlasSelect`, `AtlasCheckbox`, `AtlasRange` | Native form controls with label, hint and error; work in plain GET forms | `label`, `hint`, `error`, `htmlFor` |
| `AtlasValyroSelect` | Client: a styled list with icons and groups; otherwise use `AtlasSelect` | `options`, `value`, `onValueChange` |
| `AtlasSwitch` | Client: a setting that applies at once | `checked`, `onCheckedChange`, `label` |
| `AtlasPagination`, `AtlasPageLinks` | Previous and next; numbered pages. Plain links | `prev`, `next`, `status`; `page`, `pageCount`, `href` |
| `AtlasShareButton` | Client: the system share sheet or a copied link | `title`, `locale` |
| `AtlasDialog` | Client: a modal, a bottom sheet on phones | `open`, `onClose`, `label`, `variant` |
| `AtlasTooltip` | Client: a short explanation. Never the only place of an important fact: a phone has no hover | `content`, `placement`, `focusable` |
| `notify` (`/toast`) | A short confirmation | `notify(message, { tone, locale })` |

### States and helpers

| Name | Use for |
| --- | --- |
| `AtlasEmpty`, `AtlasError`, `AtlasSkeleton` | Nothing found, a failure with an action, loading in the shape of the coming content |
| `AtlasHidden` | Words for the screen reader only; `as` renders a heading or a caption. No copies of this CSS |
| `AtlasNotice` | One line the player must know before acting |
| `AtlasSwap`, `settle` | Content replaced in place (a filtered list, a panel): it brightens and rises 8 px in 200 ms |
| `AtlasGlide`, `useGlide` | The mark of a switch (tabs, segments, versions) slides to the new choice; the mark is the `::before` of the chosen option |
| `AtlasMotionToggle`, `lessMotion`, `subscribeSiteMotion` | The reader's "less motion" setting |
| `AtlasValyroScope`, `atlasRootAttributes`, `atlasBridgeClassName` | Theme scope: once around the app; attributes and class on `<html>` |
| `formatAtlasDate`, `formatSeason`, `pluralRu` | Dates, season names, Russian plurals |

## Icons

| Import | What |
| --- | --- |
| `/icons/game` | Roles and mechanics: `TankIcon`, `HealerIcon`, `DamageIcon`, `InterruptIcon`, `DispelIcon`, `DodgeIcon`, `BossIcon`, `TimerIcon`, `LootIcon` … |
| `/icons/sections` | Places of the site and gear slots: `RaidsIcon`, `MythicPlusIcon`, `AuctionIcon`, `HeadSlotIcon` … |
| `lucide-react` | Interface signs: arrow, close, search, chevron |

Own icons are drawn with `createAtlasIcon` on a 24 × 24 grid with a 1.75 px line in the text's colour. Use them at 16–20 px,
next to a word; without `title` they are hidden from screen readers. An icon has a meaning or it is not there: no icons as
decoration, no emoji.

## Type

| Role | Token | Size |
| --- | --- | --- |
| Page title | `--atlas-text-hero` | 26–36 px |
| Section | `--atlas-text-h2` | 20–24 px |
| Subsection | `--atlas-text-h3` | 18 px |
| Card title, lead | `--atlas-text-title`, `--atlas-text-lead` | 16 px |
| Body, table | `--atlas-text-body` | 15 px |
| Secondary text | `--atlas-text-small` | 13 px |
| Unit or caption next to larger text | `--atlas-text-meta`, `--atlas-text-label` | 12, 11 px |

Headings use `--atlas-font-display`, everything else `--atlas-font-ui`. Prose is at most `--atlas-measure` (68 characters) wide.

A heading names a block: a section, a card, a class, a boss, a pull, an enemy. It is set in the display font, 16–24 px. The names
inside a list (abilities, buffs, talents, steps) are rows, not headings to the eye: `--atlas-font-ui`, 600, `--atlas-text-body`,
even when the element is an `h3` or `h4`. Weights are 400, 500, 600 and 700 only. `npm run atlas:check` guards both rules.

Controls have two heights: `--atlas-control-height` (44 px) for the ones that stand alone or in a filter bar, and
`--atlas-control-compact` (36 px) for `size="sm"`, chips and the tools inside a panel. Under `pointer: coarse` the compact ones
grow to 44 px. A list of choices is always `AtlasSelect`, never a bare `<select>`.

On a phone a row of choices (tabs, chips, anchors) stays one row and scrolls: `AtlasGlide` opens it at the chosen option. The tools
of `AtlasHero` stand under the title; a lone share icon stays beside it.
<!-- export:end -->

## In this repository

- Game pictures (specs, classes, spells, items) come only from `apps/web/lib/games/wow/assets.ts`; ESLint rejects hard-coded paths.
- `AtlasTierBoard` and `AtlasArticleCard` wrap ValyroUI Pro parts. Their licence forbids publishing the
  source, so the export leaves them out. Load `AtlasTierBoard` lazily.
- Third-party components are added with `npm run valyro:add -- <name>` ([docs/llm/valyro-cli.md](../../docs/llm/valyro-cli.md)).
- Change the look of everything in the token block of `atlas-theme.css`, one component in its `*.module.css`, one page in its
  own module (layout only).
- Checks: `npm run atlas:check`, `npm run design:density -- <base-url> <path…>`.
