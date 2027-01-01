import { ArrowUpRight, Clapperboard, X } from "lucide-react";
import { AtlasSection, AtlasWorkbench } from "@/components/atlas";
import { RankingsPage } from "@/components/wow/shared/rankings/RankingsPage";
import { Below, rankColumns, rankingsStyles as shared, RankTable, roleIcons, SpecIcon, SpecMark } from "@/components/wow/shared/rankings/RankParts";
import { runHref } from "@/lib/games/wow/mythicPlusRunTypes";
import { loadMythicPlusRuns } from "@/lib/games/wow/mythicPlusRuns";
import { clock, runClock, runsRoles, runsSearch, withSpec, withoutSpec, type RunLink, type RunsQuery, type RunsResponse, type RunsRole } from "@/lib/games/wow/mythicPlusRunsTypes";
import { trail } from "@/lib/routes/registry";
import { formatNumber, formatPercent } from "@/lib/format";
import { dungeonLabel, Filters, GroupIcons, hrefWith, LoadState, NoMatch, specIndex, specLabel, StaleNotice, type Locale, type SpecView } from "./CommunityParts";
import { communityCopy, type CommunityCopy } from "./communityCopy";
import { RunPosition } from "./RunPosition";
import styles from "./community.module.css";

const pageSize = 30;
const roleSize: Record<RunsRole, number> = { tank: 1, healer: 1, dps: 3 };

/** /wow/mythic-plus/routes: top timed runs of groups like yours, each linked to its run page. */
export async function RoutesPage({ locale, query }: { locale: Locale; query: RunsQuery }) {
  const copy = communityCopy[locale];
  const prefix = locale === "ru" ? "/ru" : "";
  const base = `${prefix}/wow/mythic-plus/routes`;
  const result = await loadMythicPlusRuns(query);
  const data = result.state === "ready" ? result.data : null;
  const ctx = data ? { data, query, copy, base, prefix, locale, specs: specIndex(data.specs, locale) } : null;

  return (
    <RankingsPage
      locale={locale}
      current="routes"
      breadcrumbs={trail(locale, "mythicPlus", { label: copy.routes.breadcrumb })}
      title={copy.routes.title}
      lede={copy.routes.lede}
      facts={data?.sample.runs ? [
        { key: "runs", value: formatNumber(data.sample.runs, locale), label: copy.runsCount(data.sample.runs, "").trim() },
        { key: "highest", value: `+${data.sample.maxLevel}`, label: copy.highestKey.toLowerCase() },
      ] : undefined}
    >
      {data ? <StaleNotice data={data} copy={copy} /> : null}
      <Filters data={data} query={query} copy={copy} base={base} fields={["dungeon", "minLevel", "sort"]} locale={locale} />
      {!ctx ? <LoadState result={result} copy={copy} resetHref={base} /> : (
        <AtlasWorkbench rail={<SpecPicker {...ctx} />} width={330}><Results {...ctx} /></AtlasWorkbench>
      )}
    </RankingsPage>
  );
}

type Ctx = { data: RunsResponse; query: RunsQuery; copy: CommunityCopy; base: string; prefix: string; locale: Locale; specs: Map<number, SpecView> };

/** Your specs: chosen ones (links that remove them) and every spec of a role that still has room (links that add it). */
function SpecPicker({ query, copy, base, specs }: Ctx) {
  const chosen = [...(query.specs ?? [])].flatMap((id) => specs.get(id) ?? []).sort((a, b) => runsRoles.indexOf(a.role) - runsRoles.indexOf(b.role));
  const open = runsRoles.filter((role) => chosen.filter((spec) => spec.role === role).length < roleSize[role]);
  return (
    <section className={shared.panel} aria-labelledby="routes-specs">
      <h2 id="routes-specs" className={shared.panelTitle}>{copy.routes.specsLabel}</h2>
      {chosen.length ? (
        <ul className={styles.chosen}>
          {chosen.map((spec, index) => (
            <li key={`${spec.id}-${index}`}>
              <a href={hrefWith(base, withoutSpec(query, spec.id))} aria-label={copy.remove(specLabel(spec))}><SpecMark spec={spec} /><X aria-hidden="true" /></a>
            </li>
          ))}
        </ul>
      ) : null}
      <div className={styles.pickerRoles}>
        {open.map((role) => {
          const Icon = roleIcons[role];
          const list = [...specs.values()].filter((spec) => spec.role === role).sort((a, b) => a.className.localeCompare(b.className) || a.specName.localeCompare(b.specName));
          return (
            <div key={role} className={styles.pickerRole}>
              <h3 id={`pick-${role}`} className={styles.pickerTitle}><Icon size={16} />{copy.rolesPlural[role]}</h3>
              <ul className={styles.picks} aria-labelledby={`pick-${role}`}>
                {list.map((spec) => (
                  <li key={spec.id}>
                    <a href={hrefWith(base, withSpec(query, spec.id))} aria-label={copy.add(specLabel(spec))} title={specLabel(spec)}><SpecIcon spec={spec} size={36} /></a>
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </div>
    </section>
  );
}

function Results({ data, query, copy, locale, base, prefix, specs }: Ctx) {
  const names = new Map(data.dungeons.map((dungeon) => [dungeon.slug, dungeonLabel(dungeon.slug, dungeon.name, locale)]));
  const day = new Intl.DateTimeFormat(copy.dateLocale, { day: "numeric", month: "short", timeZone: "UTC" });
  const date = (run: RunLink) => <time dateTime={run.completedAt}>{day.format(new Date(run.completedAt))}</time>;
  const region = (run: RunLink) => copy.regionsShort[run.region] ?? run.region.toUpperCase();
  const limit = query.limit ?? pageSize;
  if (!data.runs.length) return <NoMatch copy={copy} resetHref={base} message={query.specs?.length ? copy.noMatchSpecs : copy.noMatch} />;
  return (
    <AtlasSection id="runs" className={styles.results} title={copy.routes.resultsTitle}
      aside={query.dungeon ? <a className={shared.link} href={`https://keystone.guru/routes/retail/${query.dungeon}`} rel="noreferrer" target="_blank">{copy.routes.guru}<ArrowUpRight aria-hidden="true" /></a> : undefined}>
      <RunPosition />
      <RankTable
        label={copy.routes.resultsTitle}
        rows={data.runs.map((run) => ({ ...run, ...runClock(run) }))}
        rowKey={(run) => String(run.id)}
        columns={[
          { key: "key", header: copy.routes.key, className: styles.keyCol, cell: (run) => <span className={shared.key}>+{run.level}<span className={styles.stars} role="img" aria-label={copy.routes.upgrades(run.chests)}>{"★".repeat(run.chests)}</span></span> },
          {
            key: "dungeon", header: copy.dungeon, rowHeader: true, cell: (run) => {
              const name = names.get(run.dungeon) ?? { name: run.dungeon, lang: "en" };
              return (
                <>
                  <span className={styles.runName}>
                    <a id={`run-${run.id}`} className={styles.runLink} href={runHref(prefix, run.id) + runsSearch(query)} lang={name.lang}>{name.name}</a>
                    {run.video ? <Clapperboard className={styles.video} role="img" aria-label={copy.routes.video} /> : null}
                  </span>
                  <Below><GroupIcons group={run.group} specs={specs} size={22} /></Below>
                </>
              );
            },
          },
          { key: "time", header: copy.routes.clear, numeric: true, className: styles.nowrap, cell: (run) => <><b className={shared.strong}>{clock(run.clearMs)}</b> <span className={`${shared.muted} ${styles.timer}`}>/ {clock(run.timerMs)}</span><Below>{region(run)} · {date(run)}</Below></> },
          { key: "left", header: copy.timeLeft, numeric: true, className: rankColumns.wide, cell: (run) => formatPercent(run.timeLeft, locale) },
          { key: "group", header: copy.comps.group, className: rankColumns.wide, cell: (run) => <GroupIcons group={run.group} specs={specs} /> },
          { key: "region", header: copy.region, className: `${rankColumns.wide} ${rankColumns.roomy}`, cell: region },
          { key: "date", header: copy.routes.date, numeric: true, className: rankColumns.wide, cell: date },
        ]}
      />
      {data.runs.length < data.sample.runs && limit < 100
        ? <a className={`${shared.link} ${styles.more}`} href={`${hrefWith(base, { ...query, limit: Math.min(100, limit + pageSize) })}#run-${data.runs[data.runs.length - 1].id}`}>{copy.routes.more}</a>
        : null}
    </AtlasSection>
  );
}
