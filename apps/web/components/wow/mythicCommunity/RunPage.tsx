import { ResilientImage } from "@/components/media/ResilientImage";
import { Sparkles } from "lucide-react";
import { Suspense, type CSSProperties, type ReactNode } from "react";
import { ArrowUpRight, Clapperboard } from "lucide-react";
import { AtlasEmpty, AtlasError, AtlasHidden, AtlasSection, AtlasSplit } from "@/components/atlas";
import { TalentsIcon } from "@gildra/atlas-ui/icons/sections";
import { RankingsPage } from "@/components/wow/shared/rankings/RankingsPage";
import { rankColumns, rankingsStyles as shared, RankTable, roleIcons, SpecIcon, type RankColumn } from "@/components/wow/shared/rankings/RankParts";
import { dungeonCardScene } from "@/lib/wow/dungeonArtDirection";
import { wowSourceName, wowSourceNameLang } from "@/lib/wow/sourceLocale";
import { heroName, leaderboardSpec, talentsUrl } from "@/lib/games/wow/mplusLeaderboardView";
import { clock, runClock } from "@/lib/games/wow/mythicPlusRunsTypes";
import { runHref, upgradeMarks, type RunDetail, type RunSummary, type RunLoad, type RunPlayer } from "@/lib/games/wow/mythicPlusRunTypes";
import { loadRunReplay, loadSimilarRoute, type ReplayView } from "@/lib/games/wow/mythicPlusRunLog";
import type { ReplayStat } from "@/lib/games/wow/mythicPlusReplayModel";
import { playerProfilePath } from "@/lib/wow/playerProfileView";
import type { DungeonSlug } from "@/lib/data/wow/mythic/dungeonRoutes";
import { trail } from "@/lib/routes/registry";
import { formatNumber } from "@/lib/format";
import { RunReplay, type ReplayEnemyLabel } from "./RunReplay";
import { GroupIcons, specIndex, dungeonLabel, isSeasonDungeon, type Locale } from "./CommunityParts";
import { communityCopy, type CommunityCopy } from "./communityCopy";
import { routeViewerCopy } from "./routeViewerCopy";
import styles from "./run.module.css";

const duration = (ms: number) => `PT${Math.round(ms / 1000)}S`;

/** /wow/mythic-plus/routes/<id>: one top run — its numbers, the group and the bosses, the route on the map. */
export function RunPage({ locale, load, id, search }: { locale: Locale; load: RunLoad; id: number; search: string }) {
  const copy = communityCopy[locale];
  const prefix = locale === "ru" ? "/ru" : "";
  if (load.state !== "ready") return <Unavailable search={search} run={load.state === "summary" ? load.run : undefined} id={id} locale={locale} copy={copy} finder={`${prefix}/wow/mythic-plus/routes`} />;

  const { run } = load;
  const slug = run.dungeon.slug;
  const season = isSeasonDungeon(slug) ? slug : null;
  const dungeon = dungeonLabel(slug, run.dungeon.name, locale);
  const region = run.players[0]?.region;
  const date = run.completedAt ? new Intl.DateTimeFormat(copy.dateLocale, { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(run.completedAt)) : "";
  const { clearMs, timerMs, delta } = runClock(run);
  const body = { run, season, copy, locale, prefix };

  return (
    <RankingsPage
      locale={locale}
      current="routes"
      art={season ? dungeonCardScene(season) : undefined}
      breadcrumbs={trail(locale, "mythicPlusRoutes", { label: copy.run.title(dungeon.name, run.level) }).map(item =>
        item.href === `${prefix}/wow/mythic-plus/routes` ? { ...item, href: `${item.href}${search}#run-${id}` } : item)}
      eyebrow={[region ? copy.regions[region] ?? region.toUpperCase() : "", date].filter(Boolean).join(" · ")}
      title={<><span lang={dungeon.lang}>{dungeon.name}</span> +{run.level}</>}
      note={run.affixes.length ? (
        <ul className={styles.affixes} aria-label={copy.run.affixes}>
          {run.affixes.map((affix) => (
            <li key={affix.slug || affix.name} lang={wowSourceNameLang(affix.name, locale)}>
              <ResilientImage src={/^[a-z0-9_]+$/.test(affix.icon ?? "") ? `https://render.worldofwarcraft.com/eu/icons/56/${affix.icon}.jpg` : undefined}
                width={20} height={20} alt="" loading="lazy" fallback={<Sparkles size={20} aria-hidden="true" />} />
              {wowSourceName(affix.name, locale)}
            </li>
          ))}
        </ul>
      ) : undefined}
      facts={[
        { key: "time", value: <time dateTime={duration(clearMs)}>{clock(clearMs)}</time>, label: `${copy.run.timer} ${clock(timerMs)}` },
        { key: "left", value: <span className={styles.delta} data-tone={delta >= 0 ? "positive" : "negative"}>{delta >= 0 ? "" : "+"}{clock(Math.abs(delta))}</span>, label: delta >= 0 ? copy.run.timed(run.chests) : copy.run.over },
        ...(run.deaths !== null ? [{ key: "deaths", value: formatNumber(run.deaths, locale), label: copy.run.deaths }] : []),
        ...(run.score ? [{ key: "score", value: formatNumber(run.score, locale, 1), label: copy.run.score }] : []),
      ]}
    >
      {/* The log lookup may take a few seconds the first time: the page streams the clock and the group meanwhile. */}
      <Suspense fallback={<RunBody {...body} />}>
        <LoggedRunBody {...body} />
      </Suspense>
    </RankingsPage>
  );
}

type BodyProps = { run: RunDetail; season: DungeonSlug | null; copy: CommunityCopy; locale: Locale; prefix: string };

async function LoggedRunBody(props: BodyProps) {
  const view = await loadRunReplay(props.run);
  const fallback = view ? null : await loadSimilarRoute(props.run);
  return <RunBody {...props} view={view} fallback={fallback} />;
}

/** Route, clock, group and bosses. `view` undefined = log not resolved yet, null = the run has no log. */
function RunBody({ run, season, copy, locale, prefix, view, fallback }: BodyProps & { view?: ReplayView | null; fallback?: { run: RunDetail; view: ReplayView } | null }) {
  const viewer = routeViewerCopy[locale];
  const links = [
    view?.replay.reportUrl ? <a key="log" className={shared.link} href={view.replay.reportUrl} rel="noreferrer nofollow" target="_blank">{copy.run.log}<ArrowUpRight aria-hidden="true" /></a> : null,
    season ? <a key="guru" className={shared.link} href={`https://keystone.guru/routes/retail/${season}`} rel="noreferrer" target="_blank">{copy.run.guru}<ArrowUpRight aria-hidden="true" /></a> : null,
    ...run.videos.map((video) => <a key={video.url} className={shared.link} href={video.url} rel="noreferrer" target="_blank"><Clapperboard aria-hidden="true" />{copy.run.videos}: {video.player || video.kind}</a>),
  ].filter(Boolean);
  const timer = view ? null : <RunClock run={run} copy={copy} />;
  const group = <Group run={run} copy={copy} locale={locale} prefix={prefix} stats={view?.replay.stats ?? []} links={links} />;
  return (
    <>
      {/* Keep the selected run above the streamed map, which may be from another run. */}
      {run.encounters.length ? (
        <AtlasSplit weights={[5, 2]}>
          {group}
          <Bosses run={run} copy={copy} locale={locale} />
        </AtlasSplit>
      ) : group}
      {view === null && !fallback ? (
        <AtlasSplit weights={[5, 2]} className={styles.timing}>
          {timer}
          <AtlasSection id="route" title={copy.replay.title}>
            <AtlasEmpty title={copy.replay.noLogTitle} action={season ? <a className={shared.link} href={`${prefix}/wow/mythic-plus/midnight-season-2/${season}`}>{copy.run.dungeonRoute}</a> : undefined} />
          </AtlasSection>
        </AtlasSplit>
      ) : timer}
      {view ? <RouteSection run={run} view={view} season={season} copy={copy} locale={locale} />
        : fallback ? (
          <RouteSection run={fallback.run} view={fallback.view} season={season} copy={copy} locale={locale}
            note={<>{viewer.similar}: +{fallback.run.level} · {clock(runClock(fallback.run).clearMs)} <a className={shared.link} href={runHref(prefix, fallback.run.id)}>{viewer.open}</a></>} />
        ) : view === undefined && season ? (
          <AtlasSection id="route" title={copy.replay.title}><div className={styles.pending} aria-hidden="true" /></AtlasSection>
        ) : null}
    </>
  );
}

function RouteSection({ run, view, season, copy, locale, note }: { run: RunDetail; view: ReplayView; season: DungeonSlug | null; copy: CommunityCopy; locale: Locale; note?: ReactNode }) {
  const colors = Object.fromEntries(run.players.map((player) => [player.name, leaderboardSpec(player.specId)?.color]));
  const enemies: Record<number, ReplayEnemyLabel> = Object.fromEntries(Object.entries(view.enemies).map(([id, info]) => {
    const ru = locale === "ru" && info.ru;
    return [id, { name: ru ? info.ru! : info.en, ...(ru ? {} : locale === "ru" ? { lang: "en" } : {}), ...(info.portrait ? { portrait: info.portrait } : {}) }];
  }));
  const replay = { ...view.replay, fights: view.replay.fights.map((fight) => ({ ...fight, name: wowSourceName(fight.name, locale) })), pulls: view.replay.pulls.map((pull) => (pull.boss ? { ...pull, boss: wowSourceName(pull.boss, locale) } : pull)),
    deaths: view.replay.deaths.map((death) => (death.ability ? { ...death, ability: { ...death.ability, name: wowSourceName(death.ability.name, locale), lang: wowSourceNameLang(death.ability.name, locale) } } : death)) };
  return (
    <AtlasSection id="route" title={copy.replay.title} aside={note ? <span className={shared.note}>{note}</span> : undefined}>
      <RunReplay locale={locale} replay={replay} map={season && view.map ? view.map : undefined} enemies={enemies} colors={colors} timerMs={run.timerMs} clearMs={run.clearMs} />
    </AtlasSection>
  );
}

/** Clear time against the timer of a run without a log: one bar with the +3/+2/+1 marks and the boss fights on it. */
function RunClock({ run, copy }: { run: RunDetail; copy: CommunityCopy }) {
  const { clearMs, timerMs } = runClock(run);
  const scale = Math.max(run.timerMs, run.clearMs);
  const at = (ms: number) => `${Math.min(100, (ms / scale) * 100)}%`;
  const marks = [...upgradeMarks].map((mark) => ({ label: `+${mark.chests}`, ms: run.timerMs * mark.share })).concat({ label: "+1", ms: run.timerMs });
  return (
    <AtlasSection id="clock" title={copy.run.timerTitle}>
      <div className={shared.panel}>
        <div className={styles.bar} role="img" aria-label={`${copy.run.clear} ${clock(clearMs)} / ${copy.run.timer} ${clock(timerMs)}`}>
          <span className={styles.track}>
            <span className={styles.fill} data-over={run.clearMs > run.timerMs ? "" : undefined} style={{ inlineSize: at(run.clearMs) }} />
            {run.encounters.map((boss, index) => (
              <span key={`${boss.name}-${index}`} className={styles.fight} style={{ insetInlineStart: at(boss.startMs), inlineSize: `calc(${at(boss.endMs)} - ${at(boss.startMs)})` }} />
            ))}
          </span>
          {marks.map((mark) => (
            <span key={mark.label} className={styles.mark} style={{ insetInlineStart: at(mark.ms) }} data-reached={run.clearMs <= mark.ms ? "" : undefined}><span>{mark.label}</span></span>
          ))}
          {run.encounters.map((boss, index) => (
            <span key={`pin-${boss.name}-${index}`} className={styles.pin} style={{ insetInlineStart: at((boss.startMs + boss.endMs) / 2) }}>{index + 1}</span>
          ))}
        </div>
        <div className={styles.axis} aria-hidden="true"><span>0:00</span><span>{clock(Math.max(timerMs, clearMs))}</span></div>
      </div>
    </AtlasSection>
  );
}

function Bosses({ run, copy, locale }: { run: RunDetail; copy: CommunityCopy; locale: Locale }) {
  return (
    <AtlasSection id="bosses" title={copy.run.bosses}>
      <div className={shared.panel}><ol className={shared.rows}>
        {run.encounters.map((boss, index) => (
          <li key={`${boss.name}-${index}`} className={`${shared.row} ${styles.boss}`}>
            <span className={shared.muted} aria-hidden="true">{index + 1}</span>
            <span className={shared.strong} lang={wowSourceNameLang(boss.name, locale)}>{wowSourceName(boss.name, locale)}</span>
            <span className={shared.muted}><time dateTime={duration(boss.startMs)}>{clock(boss.startMs)}</time>–<time dateTime={duration(boss.endMs)}>{clock(boss.endMs)}</time></span>
            <b className={shared.strong}>{clock(boss.endMs - boss.startMs)}</b>
          </li>
        ))}
      </ol></div>
    </AtlasSection>
  );
}

function Group({ run, copy, locale, prefix, stats, links }: { run: RunDetail; copy: CommunityCopy; locale: Locale; prefix: string; stats: ReplayStat[]; links: ReactNode[] }) {
  const byPlayer = new Map(stats.map((stat) => [stat.player, stat]));
  const output = (player: RunPlayer) => (player.role === "healer" ? byPlayer.get(player.name)?.hps : byPlayer.get(player.name)?.dps);
  const interrupts = (player: RunPlayer) => byPlayer.get(player.name)?.interrupts;
  const deaths = (player: RunPlayer) => byPlayer.get(player.name)?.deaths ?? (run.deaths !== null ? player.deaths : undefined);
  const has = (value: (player: RunPlayer) => number | undefined) => run.players.some((player) => value(player) !== undefined);
  const columns: Array<RankColumn<RunPlayer>> = [
    { key: "player", header: copy.run.player, rowHeader: true, cell: (player) => <Player player={player} copy={copy} locale={locale} prefix={prefix} /> },
    { key: "hero", header: copy.run.heroTree, className: rankColumns.wide, cell: (player) => heroName(leaderboardSpec(player.specId), player.heroId, locale) },
    ...(has((player) => player.itemLevel) ? [{ key: "ilvl", header: copy.run.itemLevel, numeric: true, className: has(output) ? rankColumns.mid : undefined, cell: (player: RunPlayer) => (player.itemLevel ? formatNumber(player.itemLevel, locale, 1) : null) }] : []),
    ...(has(output) ? [{ key: "output", header: `${copy.run.dps} / ${copy.run.hps}`, numeric: true, cell: (player: RunPlayer) => { const value = output(player); return value === undefined ? null : <b className={shared.strong}>{compact(value, locale)}</b>; } }] : []),
    ...(has(interrupts) ? [{ key: "interrupts", header: copy.run.interrupts, numeric: true, className: rankColumns.wide, cell: (player: RunPlayer) => { const value = interrupts(player); return value === undefined ? null : formatNumber(value, locale); } }] : []),
    ...(has(deaths) ? [{ key: "deaths", header: copy.run.deaths, numeric: true, className: rankColumns.mid, cell: (player: RunPlayer) => { const value = deaths(player); return value === undefined ? null : formatNumber(value, locale); } }] : []),
    ...(run.players.some((player) => player.loadout) ? [{ key: "talents", header: copy.run.talents, numeric: true, cell: (player: RunPlayer) => {
      const spec = leaderboardSpec(player.specId);
      return spec && player.loadout ? <a className={`${shared.link} ${styles.talents}`} href={talentsUrl(spec, player.loadout, player.heroId, prefix)} aria-label={copy.run.talentsOf(player.name)}><TalentsIcon size={18} /></a> : null;
    } }] : []),
  ];
  return (
    <AtlasSection id="group" title={copy.run.groupTitle}>
      <RankTable label={copy.run.groupTitle} rows={run.players} rowKey={(player) => `${player.name}-${player.realm}`} columns={columns} />
      {links.length ? <p className={styles.links}>{links}</p> : null}
    </AtlasSection>
  );
}

function Player({ player, copy, locale, prefix }: { player: RunPlayer; copy: CommunityCopy; locale: Locale; prefix: string }) {
  const spec = leaderboardSpec(player.specId);
  const Icon = roleIcons[player.role];
  const specText = spec ? (locale === "ru" ? `${spec.theme.specNameRu} · ${spec.theme.classNameRu}` : `${spec.theme.specName} ${spec.theme.className}`) : "";
  return (
    <span className={styles.player} style={{ "--class-color": spec?.color } as CSSProperties}>
      <span className={styles.role} title={copy.roles[player.role]}><Icon size={18} /><AtlasHidden>{copy.roles[player.role]}</AtlasHidden></span>
      {spec ? <SpecIcon spec={spec} size={32} /> : null}
      <span className={styles.who}>
        <span className={styles.nameLine}>
          {player.realmSlug && player.region ? <a className={styles.name} href={playerProfilePath(player.region, player.realmSlug, player.name, prefix === "/ru" ? "/ru" : "")} rel="nofollow">{player.name}</a> : <b className={styles.name}>{player.name}</b>}
          <span className={styles.realm}>{player.realm}</span>
        </span>
        <span className={shared.muted}>{specText}</span>
      </span>
    </span>
  );
}

const compact = (value: number, locale: Locale) => formatNumber(value, locale, { notation: "compact", maximumFractionDigits: 1 });

function Unavailable({ locale, copy, finder, id, search, run }: {
  locale: Locale; copy: CommunityCopy; finder: string; id: number; search: string; run?: RunSummary;
}) {
  const title = run ? copy.run.title(dungeonLabel(run.dungeon.slug, run.dungeon.name, locale).name, run.level) : copy.run.unavailableTitle;
  const timing = run && runClock(run);
  const saved = run && "savedAt" in run ? new Intl.DateTimeFormat(copy.dateLocale, {
    day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "UTC",
  }).format(run.savedAt) : "";
  const actions = <div className={styles.links}>
    <a className={shared.link} href={`${finder}/${id}${search}`}>{copy.retry}</a>
    <a className={shared.link} href={`${finder}${search}#run-${id}`}>{copy.run.toFinder}</a>
  </div>;
  return (
    <RankingsPage locale={locale} current="routes" breadcrumbs={trail(locale, "mythicPlusRoutes", { label: title })} title={title}
      facts={timing && run ? [
        { key: "time", value: clock(timing.clearMs), label: `${copy.run.timer} ${clock(timing.timerMs)}` },
        ...(run.region ? [{ key: "region", value: copy.regions[run.region] ?? run.region.toUpperCase(), label: copy.region }] : []),
      ] : undefined}>
      {run ? <AtlasSection title={saved ? copy.run.result : copy.run.groupTitle} id="summary">
        {"group" in run ? <GroupIcons group={run.group} specs={specIndex(run.specs, locale)} /> : null}
        <p role="status">{saved ? copy.run.savedSummary(saved) : copy.run.summary}</p>
        {actions}
      </AtlasSection> : <AtlasError title={copy.run.unavailable} actions={actions} />}
    </RankingsPage>
  );
}
