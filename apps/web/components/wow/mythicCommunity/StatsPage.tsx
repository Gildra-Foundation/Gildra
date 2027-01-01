import { getDungeonSelectorOptions } from "@/lib/data/wow/mythic/dungeonRoutes";
import { wowSourceName } from "@/lib/wow/sourceLocale";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { AtlasDisclosure, AtlasHidden, AtlasSection, AtlasSplit, AtlasTabs } from "@/components/atlas";
import { RankingsPage } from "@/components/wow/shared/rankings/RankingsPage";
import { Below, Change, Meter, MeterValue, rankColumns, rankingsStyles as shared, RankTable, roleIcons, SpecMark, Sparkline, type RankColumn } from "@/components/wow/shared/rankings/RankParts";
import { leaderboardSearch } from "@/lib/games/wow/mplusLeaderboardView";
import { loadMythicPlusStats } from "@/lib/games/wow/mythicPlusRuns";
import {
  runsRegions, type CohortSpec, type CutoffTier, type DungeonStats, type RegionCutoffs, type RunsQuery, type RunsRegion,
  type RunsRole, type SpecPresence, type StatsResponse, type WorldCutoffs,
} from "@/lib/games/wow/mythicPlusRunsTypes";
import { trail } from "@/lib/routes/registry";
import { formatNumber, formatPercent } from "@/lib/format";
import { CutoffChart, type ChartSeries } from "./CutoffChart";
import { dungeonLabel, Filters, GroupIcons, hrefWith, LoadState, NoMatch, shareOf, specIndex, specLabel, StaleNotice, type Locale, type SpecView } from "./CommunityParts";
import { communityCopy, type CommunityCopy } from "./communityCopy";
import { statsCopy, type StatsCopy } from "./statsCopy";
import styles from "./stats.module.css";

type Scope = RunsRegion | "world";
const scopeTone: Record<Scope, 0 | 1 | 2 | 3 | 4> = { world: 0, eu: 1, us: 2, kr: 3, tw: 4 };
const tierTone: Record<string, 1 | 2 | 3> = { p999: 2, p990: 1, p900: 3 };
const mainTiers = ["p999", "p990", "p900"] as const;
const roleOrder: RunsRole[] = ["dps", "tank", "healer"];
const visibleSpecs = 8;

type Ctx = { copy: CommunityCopy; text: StatsCopy; locale: Locale; prefix: string; base: string; query: RunsQuery; scope: Scope; data: StatsResponse; specs: Map<number, SpecView> };

/** /wow/mythic-plus/stats: the season's rating cutoffs, specializations, groups and dungeons on one page. */
export async function StatsPage({ locale, query }: { locale: Locale; query: RunsQuery }) {
  const copy = communityCopy[locale];
  const text = statsCopy[locale];
  const prefix = locale === "ru" ? "/ru" : "";
  const base = `${prefix}/wow/mythic-plus/stats`;
  const result = await loadMythicPlusStats({ region: query.region, dungeon: query.dungeon });
  const data = result.state === "ready" ? result.data : null;
  const scope: Scope = (query.region as RunsRegion | undefined) ?? (data?.worldCutoffs ? "world" : "eu");
  const players = data ? scopeCutoffs(data, scope)?.players : undefined;
  const ctx = data ? { data, copy, text, locale, prefix, base, query, scope, specs: specIndex(data.specs, locale) } : null;

  return (
    <RankingsPage
      locale={locale}
      current="stats"
      breadcrumbs={trail(locale, "mythicPlus", { label: text.breadcrumb })}
      title={text.title}
      facts={data?.sample.runs ? [
        { key: "highest", value: `+${data.overall.maxLevel}`, label: copy.highestKey.toLowerCase() },
        ...(players ? [{ key: "players", value: compact(players, locale), label: text.rated }] : []),
      ] : undefined}
    >
      {data ? <StaleNotice data={data} copy={copy} /> : null}
      <Filters data={data} query={{ region: query.region, dungeon: query.dungeon }} copy={copy} base={base} fields={["dungeon"]} locale={locale} everywhere={text.world} />
      {result.state === "empty" ? <section className={styles.guides}>
        <div>
          <h2>{text.seasonDungeons}</h2>
          <p role="status">{copy.emptyTitle}</p>
        </div>
        <ul>{getDungeonSelectorOptions().map(dungeon => <li key={dungeon.slug}>
          <Link prefetch={false} href={`${prefix}/wow/mythic-plus/midnight-season-2/${dungeon.slug}`}>
            <span>
              <Image src={dungeon.backdropImage} alt="" width={88} height={64} />
              {wowSourceName(dungeon.name, locale, dungeon.nameRu)}
            </span>
            <span>{Math.floor(dungeon.timerSeconds / 60)} {text.minutes}</span>
          </Link>
        </li>)}</ul>
      </section> : !ctx ? <LoadState result={result} copy={copy} resetHref={base} /> : (
        <>
          <AtlasSplit weights={[2, 1]}>
            <div className={styles.column}>
              <Cutoffs {...ctx} />
              {ctx.data.sample.runs ? <Specs {...ctx} /> : <NoMatch copy={copy} resetHref={base} />}
            </div>
            <div className={styles.column}>
              <Ladder {...ctx} />
              {ctx.data.sample.runs ? <Comps {...ctx} /> : null}
            </div>
          </AtlasSplit>
          {ctx.data.dungeonStats.length ? <Dungeons {...ctx} /> : null}
        </>
      )}
    </RankingsPage>
  );
}

// ---- Data helpers -----------------------------------------------------------

function scopeCutoffs(data: StatsResponse, scope: Scope): WorldCutoffs | RegionCutoffs | undefined {
  return scope === "world" ? data.worldCutoffs : data.cutoffs[scope];
}

/** Change of a daily series against the point a week before its last day (null without that point). */
function weekDelta(points: Array<[string, number]> | undefined): number | null {
  if (!points || points.length < 2) return null;
  const [lastDay, last] = points[points.length - 1];
  const target = Date.parse(`${lastDay}T00:00:00Z`) - 7 * 86_400_000;
  for (let index = points.length - 2; index >= 0; index -= 1) {
    if (Date.parse(`${points[index][0]}T00:00:00Z`) <= target) return Math.round((last - points[index][1]) * 10) / 10;
  }
  return null;
}

const tierDelta = (cutoffs: WorldCutoffs | RegionCutoffs | undefined, key: string) => weekDelta(cutoffs?.history.find((item) => item.key === key)?.points);

function compact(value: number, locale: Locale) {
  return formatNumber(value, locale, { notation: "compact", maximumFractionDigits: value >= 1_000_000 ? 2 : 0 });
}

// ---- Rating cutoffs ---------------------------------------------------------------

function Cutoffs({ data, copy, text, locale, scope, base, query }: Ctx) {
  const scopes = (["world", ...runsRegions] as Scope[]).filter((item) => scopeCutoffs(data, item)?.tiers.length);
  if (!scopes.length) return null;
  const name = (item: Scope) => item === "world" ? text.world : copy.regions[item];
  const short = (item: Scope) => item === "world" ? text.world : copy.regionsShort[item];
  const columns = mainTiers.map((key) => scopeCutoffs(data, scopes[0])!.tiers.find((tier) => tier.key === key)).filter(Boolean) as CutoffTier[];
  const cutoffs = scopeCutoffs(data, scope);
  const series: ChartSeries[] = scope !== "world"
    ? (cutoffs?.history ?? []).filter((item) => tierTone[item.key]).map((item) => ({ key: item.key, label: text.tier(cutoffs!.tiers.find((tier) => tier.key === item.key)?.percent ?? 0), tone: tierTone[item.key], points: item.points }))
    : scopes.map((item) => ({ key: item, label: short(item), tone: scopeTone[item], points: scopeCutoffs(data, item)!.history.find((entry) => entry.key === "p990")?.points ?? [] }));
  const chartLabel = scope !== "world" ? text.trendTiers(name(scope)) : text.trendAll;
  return (
    <AtlasSection id="cutoffs" title={text.cutoffsTitle}>
      <div className={styles.cutoffs}>
        <RankTable
          label={text.cutoffsTitle}
          rows={scopes}
          rowKey={(item) => item}
          columns={[
            { key: "region", header: copy.region, rowHeader: true, cell: (item) => <Link className={styles.region} href={hrefWith(base, { region: item === "world" ? undefined : item, dungeon: query.dungeon })} prefetch={false} scroll={false} data-current={item === scope ? "" : undefined}>{name(item)}</Link> },
            ...columns.map((column): RankColumn<Scope> => ({
              key: column.key, header: text.tier(column.percent), numeric: true, cell: (item) => {
                const block = scopeCutoffs(data, item)!;
                const tier = block.tiers.find((entry) => entry.key === column.key);
                return tier ? <span className={styles.cutoff}><b className={shared.strong}>{formatNumber(tier.score, locale)}</b><Change value={tierDelta(block, column.key)} locale={locale} hint={text.week} /></span> : null;
              },
            })),
          ]}
        />
        <figure className={`${shared.panel} ${styles.chartBox}`}>
          <figcaption className={shared.panelTitle}>{chartLabel}</figcaption>
          <CutoffChart series={series} label={chartLabel} locale={locale} />
        </figure>
      </div>
    </AtlasSection>
  );
}

// ---- Players by rating ------------------------------------------------------------

function Ladder({ data, text, locale, scope }: Ctx) {
  const regions = scope === "world" ? runsRegions.filter((region) => data.cutoffs[region]) : runsRegions.filter((region) => region === scope && data.cutoffs[region]);
  if (!regions.length) return null;
  const blocks = regions.map((region) => data.cutoffs[region]!);
  const population = blocks.reduce((sum, block) => sum + block.players, 0);
  const sum = <T extends { players: number }>(pick: (block: RegionCutoffs) => T | undefined) => {
    const found = blocks.map(pick);
    return found.every(Boolean) ? found.reduce((total, item) => total + item!.players, 0) : null;
  };
  const milestones = blocks[0].milestones.map((item) => ({ score: item.score, players: sum((block) => block.milestones.find((entry) => entry.score === item.score)) }))
    .filter((item): item is { score: number; players: number } => item.players !== null);
  // "All dungeons timed at +N" saturates at the top 0.1%: keep a level only while the count still drops.
  const timed: Array<{ level: number; players: number }> = [];
  for (const item of blocks[0].all_timed) {
    const players = sum((block) => block.all_timed.find((entry) => entry.level === item.level));
    if (players === null) continue;
    if (timed.length && players >= timed[timed.length - 1].players) break;
    timed.push({ level: item.level, players });
  }
  const shown = timed.slice(-3);
  const share = (players: number) => (population ? (players / population) * 100 : 0);
  const row = (key: string, label: string, players: number) => (
    <li key={key} className={`${shared.row} ${styles.ladderRow}`}>
      <span>{label}</span>
      <Meter value={share(players)} max={100} />
      <b className={shared.strong}>{shareOf(share(players), players, locale)}</b>
      <span className={shared.muted}>{compact(players, locale)}</span>
    </li>
  );
  return (
    <AtlasSection id="ladder" title={text.ladderTitle}>
      <div className={shared.panel}>
        <ul className={shared.rows}>{milestones.map((item) => row(`m${item.score}`, text.milestone(formatNumber(item.score, locale)), item.players))}</ul>
        {shown.length ? (
          <>
            <h3 className={`${shared.panelTitle} ${styles.subTitle}`}>{text.allTimedTitle}</h3>
            <ul className={shared.rows}>{shown.map((item) => row(`t${item.level}`, `+${item.level}`, item.players))}</ul>
          </>
        ) : null}
      </div>
    </AtlasSection>
  );
}

// ---- Specializations -----------------------------------------------------------------

type SpecRow = { spec: number; rank: number; presence?: SpecPresence; cohort?: CohortSpec };

function Specs({ data, copy, text, locale, specs, prefix, scope }: Ctx) {
  const region = leaderboardSearch({ region: scope === "world" ? undefined : scope });
  const cohorts = new Map((data.cohorts?.specs ?? []).map((item) => [item.spec, item]));
  const presence = new Map(data.specPresence.map((item) => [item.spec, item]));
  const rowsOf = (role: RunsRole): SpecRow[] => [...specs.values()]
    .filter((spec) => spec.role === role && (presence.has(spec.id) || cohorts.has(spec.id)))
    .map((spec) => ({ spec: spec.id, rank: 0, presence: presence.get(spec.id), cohort: cohorts.get(spec.id) }))
    .sort((a, b) => (b.presence?.runs ?? 0) - (a.presence?.runs ?? 0) || (b.cohort?.p1 ?? 0) - (a.cohort?.p1 ?? 0))
    .map((row, index) => ({ ...row, rank: index + 1 }));
  const table = (rows: SpecRow[], role: RunsRole) => {
    const top = Math.max(1, ...data.specPresence.filter((item) => item.role === role).map((item) => item.presence));
    const topTitle = Math.max(1, ...[...cohorts.values()].filter((item) => item.role === role).map((item) => item.titleShare));
    const columns: RankColumn<SpecRow>[] = [
      { key: "rank", header: copy.rank, className: rankColumns.rank, cell: (row) => row.rank },
      { key: "spec", header: text.spec, rowHeader: true, cell: (row) => { const spec = specs.get(row.spec)!; return <SpecMark spec={spec} href={spec.slug ? `${prefix}/wow/mythic-plus/leaderboard/${spec.slug}${region}` : undefined} />; } },
      { key: "runs", header: text.inTopRuns, cell: (row) => row.presence ? <MeterValue value={row.presence.presence} max={top} color={specs.get(row.spec)?.color}>{shareOf(row.presence.presence, row.presence.runs, locale)}</MeterValue> : "—" },
      { key: "delta", header: text.weekColumn, numeric: true, className: rankColumns.mid, cell: (row) => <Change value={row.presence?.delta} locale={locale} digits={1} hint={text.ppWeek} /> },
    ];
    if (cohorts.size) columns.push(
      { key: "title", header: text.inTitle, className: rankColumns.wide, cell: (row) => row.cohort ? <MeterValue value={row.cohort.titleShare} max={topTitle} color={specs.get(row.spec)?.color}>{shareOf(row.cohort.titleShare, row.cohort.title, locale)}</MeterValue> : "—" },
      { key: "trend", header: <AtlasHidden>{text.trend}</AtlasHidden>, label: text.trend, className: rankColumns.wide, cell: (row) => row.cohort ? <Sparkline values={row.cohort.trend} color={specs.get(row.spec)?.color} width={76} label={`${specLabel(specs.get(row.spec))}: ${row.cohort.trend.map((value) => formatNumber(value, locale)).join(", ")}`} /> : null },
      { key: "top1", header: <abbr className={styles.abbr} title={text.specTop1Hint}>{text.specTop1}</abbr>, label: text.specTop1, numeric: true, cell: (row) => row.cohort ? <b className={shared.strong}>{formatNumber(row.cohort.p1, locale)}</b> : "—" },
    );
    return <RankTable label={`${text.specsTitle}: ${copy.rolesPlural[role]}`} rows={rows} rowKey={(row) => String(row.spec)} columns={columns} />;
  };
  return (
    <AtlasSection id="specs" title={text.specsTitle}>
      <AtlasTabs
        label={text.specsTitle}
        variant="segmented"
        defaultTab="dps"
        tabs={roleOrder.map((role) => {
          const rows = rowsOf(role);
          const Icon = roleIcons[role];
          return {
            id: role,
            label: <span className={styles.tab}><Icon size={16} />{copy.rolesPlural[role]}</span>,
            content: (
              <>
                {table(rows.slice(0, visibleSpecs), role)}
                {rows.length > visibleSpecs ? <AtlasDisclosure className={styles.moreSpecs} summary={text.moreSpecs(rows.length - visibleSpecs)}>{table(rows.slice(visibleSpecs), role)}</AtlasDisclosure> : null}
              </>
            ),
          };
        })}
      />
    </AtlasSection>
  );
}

// ---- Compositions ---------------------------------------------------------------

function Comps({ data, text, locale, specs, query, prefix }: Ctx) {
  const diversity = data.diversity;
  if (!diversity) return null;
  const top = Math.max(1, ...diversity.top.map((item) => item.share));
  return (
    <AtlasSection id="comps" title={text.compsTitle}
      aside={<a className={shared.link} href={hrefWith(`${prefix}/wow/mythic-plus/comps`, { region: query.region, dungeon: query.dungeon })}>{text.allComps}<ArrowRight aria-hidden="true" /></a>}>
      <div className={shared.panel}>
        <ol className={shared.rows}>
          {diversity.top.map((group) => (
            <li key={`${group.tank}-${group.healer}-${group.dps.join("-")}`} className={`${shared.row} ${styles.comp}`}>
              <GroupIcons group={group} specs={specs} />
              <Meter value={group.share} max={top} />
              <b className={shared.strong}>{formatPercent(group.share, locale)}</b>
            </li>
          ))}
        </ol>
        <dl className={styles.facts}>
          <div><dt>{text.top10}</dt><dd>{formatPercent(diversity.top10Share, locale)}</dd></div>
          <div><dt>{text.comps}</dt><dd>{formatNumber(diversity.comps, locale)}</dd></div>
        </dl>
      </div>
    </AtlasSection>
  );
}

// ---- Dungeons --------------------------------------------------------------------

function Dungeons({ data, copy, text, locale, specs, query, prefix }: Ctx) {
  const max = Math.max(0, ...data.dungeonStats.map((row) => row.maxLevel));
  // Most pushed first: highest key, then the share of runs within one level of the sample's top, then the best margin.
  const upper = (row: DungeonStats) => (row.levels ?? []).filter((level) => level.level >= max - 1).reduce((sum, level) => sum + level.runs, 0) / Math.max(1, row.runs);
  const rows = [...data.dungeonStats].sort((a, b) => b.maxLevel - a.maxLevel || upper(b) - upper(a) || (b.bestTimeLeft ?? 0) - (a.bestTimeLeft ?? 0));
  const levels = [...new Set(data.dungeonStats.flatMap((row) => (row.levels ?? []).map((level) => level.level)))].sort((a, b) => a - b);
  /** 1…5 colour steps of the key-level ramp: the highest level is always the brightest. */
  const step = (level: number) => Math.max(1, 5 - (levels.length - 1 - levels.indexOf(level)));
  const mix = (row: DungeonStats) => row.levels?.length ? (
    <span className={styles.stack} role="img" aria-label={row.levels.map((level) => `+${level.level} ${formatPercent((level.runs / row.runs) * 100, locale)}`).join(", ")}>
      {row.levels.map((level) => <span key={level.level} data-step={step(level.level)} style={{ inlineSize: `${(level.runs / row.runs) * 100}%` }} title={`+${level.level}: ${formatPercent((level.runs / row.runs) * 100, locale)}`} />)}
    </span>
  ) : null;
  const standout = (row: DungeonStats) => {
    const spec = row.standout ? specs.get(row.standout.spec) : undefined;
    return spec && row.standout ? text.standoutHint(specLabel(spec), formatPercent(row.standout.presence, locale), formatPercent(row.standout.overall, locale)) : "";
  };
  return (
    <AtlasSection id="dungeons" title={text.dungeonsTitle} description={rows.some(row => row.standout) ? text.standoutBasis : undefined}
      aside={levels.length > 1 ? <ul className={styles.legend} aria-label={text.levelMix}>{levels.map((level) => <li key={level} data-step={step(level)}>+{level}</li>)}</ul> : undefined}>
      <RankTable
        label={text.dungeonsTitle}
        rows={rows}
        rowKey={(row) => row.slug}
        columns={[
          { key: "rank", header: copy.rank, className: rankColumns.rank, cell: (_, index) => index + 1 },
          {
            key: "dungeon", header: copy.dungeon, rowHeader: true, cell: (row) => {
              const name = dungeonLabel(row.slug, data.dungeons.find((item) => item.slug === row.slug)?.name ?? row.slug, locale);
              return (
                <>
                  <a className={styles.dungeon} href={hrefWith(`${prefix}/wow/mythic-plus/routes`, { dungeon: row.slug, region: query.region })} lang={name.lang} data-current={row.slug === query.dungeon ? "" : undefined}>{name.name}</a>
                  {row.bestTimeLeft !== undefined ? <Below>{text.bestMargin}: {formatPercent(row.bestTimeLeft, locale)}</Below> : null}
                  {row.levels?.length || standout(row) ? (
                    <AtlasDisclosure className={styles.dungeonDetails} summary={text.dungeonDetails}>
                      {standout(row) ? <span>{standout(row)}</span> : null}
                      {row.levels?.length ? <span>
                        {text.levelMix}
                        {mix(row)}
                        {row.levels.map(level => `+${level.level} · ${formatPercent(level.runs / row.runs * 100, locale)}`).join(", ")}
                      </span> : null}
                    </AtlasDisclosure>
                  ) : null}
                </>
              );
            },
          },
          { key: "key", header: copy.highestKey, numeric: true, cell: (row) => <span className={shared.key}>+{row.maxLevel}{row.runsAtMax ? <Below>{text.atHighest(row.runsAtMax, formatNumber(row.runsAtMax, locale))}</Below> : null}</span> },
          { key: "runs", header: text.runsAtHighest, numeric: true, className: `${rankColumns.wide} ${rankColumns.roomy}`, cell: (row) => row.runsAtMax ? formatNumber(row.runsAtMax, locale) : "—" },
          { key: "margin", header: text.bestMargin, numeric: true, className: rankColumns.wide, cell: (row) => row.bestTimeLeft !== undefined ? formatPercent(row.bestTimeLeft, locale) : "—" },
          {
            key: "levels", header: text.levelMix, className: `${rankColumns.wide} ${rankColumns.fill}`, cell: (row) => mix(row),
          },
          {
            key: "standout", header: text.standout, className: `${rankColumns.wide} ${styles.standout}`, cell: (row) => {
              const spec = row.standout ? specs.get(row.standout.spec) : undefined;
              return spec && row.standout ? <span title={standout(row)}><SpecMark spec={spec} below={<> · {formatPercent(row.standout.presence, locale)} / {formatPercent(row.standout.overall, locale)}</>} /></span> : null;
            },
          },
        ]}
      />
    </AtlasSection>
  );
}
