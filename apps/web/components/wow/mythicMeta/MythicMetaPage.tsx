import { unstable_cache } from "next/cache";
import { AtlasEmpty, AtlasError, AtlasHidden } from "@/components/atlas";
import { RankingsPage } from "@/components/wow/shared/rankings/RankingsPage";
import { Change, MeterValue, rankColumns, rankingsStyles as shared, RankTable, roleIcons, SpecMark, Sparkline, type RankColumn } from "@/components/wow/shared/rankings/RankParts";
import { loadMythicPlusMeta } from "@/lib/games/wow/mythicPlusMeta";
import { metaRoles, mythicPlusMetaView, type MetaRole, type MetaSpec } from "@/lib/games/wow/mythicPlusMetaView";
import { talentSpecThemes } from "@/lib/talentSpecThemes";
import { loadSpecBoards, type SpecBoard } from "@/lib/games/wow/classMeta";
import { trail } from "@/lib/routes/registry";
import { wowSourceName, wowSourceNameLang } from "@/lib/wow/sourceLocale";
import { mythicMetaCopy, type MythicMetaCopy } from "./mythicMetaCopy";
import { RoleView } from "./RoleView";
import styles from "./mythicMeta.module.css";

type Locale = "en" | "ru";

const themes = new Map(talentSpecThemes.map((theme) => [theme.slug, theme]));
const themeFor = (spec: MetaSpec) => themes.get(spec.key.split(":").reverse().join("-") as (typeof talentSpecThemes)[number]["slug"]);
const percent = (value: number, locale: Locale, digits = 1) => `${value.toLocaleString(locale, { maximumFractionDigits: digits })}%`;

type TopHeroes = Record<string, SpecBoard["heroes"][number]>;

// The weekly page only needs the first hero per spec. Share the public
// summary across languages without caching the page or individual players.
const topHeroes = unstable_cache(async (slugs: string[]): Promise<TopHeroes> => {
  const wanted = new Set(slugs);
  const boards = await loadSpecBoards(talentSpecThemes.filter(theme => wanted.has(theme.slug)));
  const heroes: TopHeroes = {};
  for (const [slug, board] of Object.entries(boards)) {
    if (board.heroes.length) heroes[slug] = board.heroes[0];
  }
  return heroes;
}, ["mythic-meta-top-heroes-v1"], {
  revalidate: 60,
  tags: ["mythic-plus-leaderboard", "mythic-plus-meta"],
});

/** Weekly share of the top keys, one ranking per role. Hero choices are a separate leaderboard sample. */
export async function MythicMetaPage({ locale }: { locale: Locale }) {
  const copy = mythicMetaCopy[locale];
  const result = await loadMythicPlusMeta();
  const view = result.state === "ready" ? mythicPlusMetaView(result.meta.data) : null;
  const page = { locale, current: "meta", breadcrumbs: trail(locale, "mythicPlus", { label: copy.breadcrumb }), title: copy.title, lede: copy.lede } as const;

  if (!view) {
    return (
      <RankingsPage {...page}>
        {result.state === "error"
          ? <AtlasError title={copy.errorTitle}>{copy.error}</AtlasError>
          : <AtlasEmpty title={copy.emptyTitle}>{copy.empty}</AtlasEmpty>}
      </RankingsPage>
    );
  }

  const slugs = metaRoles.flatMap((role) => view.roles[role]).flatMap((spec) => themeFor(spec)?.slug ?? []);
  const heroes = await topHeroes(slugs.sort());
  const affixes = view.period?.affixes ?? [];
  const tables = { copy, locale, heroes };

  return (
    <RankingsPage
      {...page}
      eyebrow={`${copy.season(view.season.number, view.season.label)} · ${copy.week(view.week.week)}`}
      facts={[
        { key: "average", value: `+${view.week.averageKey.toLocaleString(locale, { maximumFractionDigits: 1 })}`, label: copy.averageKey },
        ...(view.period ? [{ key: "characters", value: view.period.unique_characters.toLocaleString(locale), label: copy.characters }] : []),
      ]}
      note={affixes.length ? (
        <p className={shared.note}>
          <b>{copy.affixes}:</b>{" "}
          {affixes.map((affix, index) => <span key={affix}>{index ? " · " : ""}<span lang={wowSourceNameLang(affix, locale)}>{wowSourceName(affix, locale)}</span></span>)}
        </p>
      ) : undefined}
    >
      <RoleView label={copy.rolesLabel} options={[{ value: "all", label: copy.allRoles }, ...metaRoles.map((role) => ({ value: role, label: copy.roles[role] }))]}>
        <div className={styles.stack}>
          {(["tank", "healer"] as const).map((role) => <Role key={role} role={role} parts={[view.roles[role]]} {...tables} />)}
        </div>
        <Role role="dps" parts={halves(view.roles.dps)} {...tables} />
      </RoleView>
    </RankingsPage>
  );
}

const halves = (specs: MetaSpec[]) => {
  const middle = Math.ceil(specs.length / 2);
  return [specs.slice(0, middle), specs.slice(middle)].filter((part) => part.length);
};

function Role({ role, parts, copy, locale, heroes }: { role: MetaRole; parts: MetaSpec[][]; copy: MythicMetaCopy; locale: Locale; heroes: TopHeroes }) {
  const Icon = roleIcons[role];
  const prefix = locale === "ru" ? "/ru" : "";
  // Bars compare the specs of one role: the leader's bar is full.
  const top = Math.max(...parts.flat().map((spec) => spec.presence), 1);
  const names = (spec: MetaSpec) => {
    const theme = themeFor(spec);
    return theme && locale === "ru" ? { specName: theme.specNameRu, className: theme.classNameRu } : { specName: spec.specName, className: spec.className };
  };
  const columns: RankColumn<MetaSpec>[] = [
    { key: "rank", header: copy.rank, className: rankColumns.rank, cell: (spec) => spec.rank },
    {
      key: "spec", header: copy.spec, rowHeader: true, cell: (spec) => {
        const theme = themeFor(spec);
        return <SpecMark spec={{ ...spec, ...names(spec) }} href={theme ? `${prefix}/wow/classes/${spec.classSlug}/${theme.slug}` : undefined} />;
      },
    },
    { key: "share", header: copy.presence, className: styles.shareCol, cell: (spec) => <MeterValue value={spec.presence} max={top} color={spec.color}>{percent(spec.presence, locale)}</MeterValue> },
    { key: "change", header: copy.change, numeric: true, className: styles.changeCol, cell: (spec) => spec.delta === null ? copy.newEntry : <Change value={spec.delta} locale={locale} digits={1} hint={copy.changeHint} /> },
    { key: "trend", header: copy.trend, className: rankColumns.wide, cell: (spec) => <Sparkline zero values={spec.trend} color={spec.color} label={`${names(spec).specName}: ${spec.trend.map((value, index) => `${copy.week(index + 1)} ${value === null ? "—" : percent(value, locale)}`).join(", ")}`} /> },
    ...(Object.keys(heroes).length ? [{
      key: "hero", header: copy.hero, className: `${rankColumns.wide} ${styles.heroCol}`, cell: (spec: MetaSpec) => {
        const theme = themeFor(spec);
        const hero = theme ? heroes[theme.slug] : undefined;
        if (!theme || !hero) return null;
        const path = theme.heroPaths.find((item) => item.id === hero.id);
        return <a className={styles.heroLink} href={`${prefix}/talents/${theme.slug}?hero=${hero.id}`}><span>{(locale === "ru" ? path?.nameRu : path?.name) ?? hero.name}</span><b>{percent(hero.share * 100, locale, 0)}</b></a>;
      },
    }] : []),
    {
      key: "links", header: <AtlasHidden>{copy.links}</AtlasHidden>, label: copy.links, className: rankColumns.extra, cell: (spec) => {
        const theme = themeFor(spec);
        return theme ? (
          <span className={styles.links}>
            <a className={shared.link} href={`${prefix}/talents/${theme.slug}`}>{copy.talents}</a>
            <a className={shared.link} href={`${prefix}/wow/mythic-plus/leaderboard/${theme.slug}`}>{copy.leaderboard}</a>
          </span>
        ) : null;
      },
    },
  ];
  return (
    <section className={styles.role} data-for={role} aria-labelledby={role}>
      <h2 id={role} className={styles.title}><Icon aria-hidden="true" />{copy.roles[role]}</h2>
      <div className={parts.length > 1 ? styles.halves : undefined}>
        {parts.map((part) => <RankTable key={part[0].key} label={`${copy.roles[role]}: ${part[0].rank}–${part[part.length - 1].rank}`} rows={part} rowKey={(spec) => spec.key} columns={columns} />)}
      </div>
    </section>
  );
}
