import { X } from "lucide-react";
import { AtlasEmpty, AtlasHidden, AtlasSection, AtlasSplit } from "@/components/atlas";
import { RankingsPage } from "@/components/wow/shared/rankings/RankingsPage";
import { Below, Meter, MeterValue, rankColumns, rankingsStyles as shared, RankTable, roleIcons, SpecIcon, SpecMark } from "@/components/wow/shared/rankings/RankParts";
import { loadMythicPlusComps } from "@/lib/games/wow/mythicPlusRuns";
import { runsRoles, withSpec, withoutSpec, type CompsResponse, type RunsQuery, type RunsRole } from "@/lib/games/wow/mythicPlusRunsTypes";
import { trail } from "@/lib/routes/registry";
import { formatNumber, formatPercent } from "@/lib/format";
import { Filters, GroupIcons, hrefWith, LoadState, NoMatch, shareOf, specIndex, specLabel, StaleNotice, type Locale, type SpecView } from "./CommunityParts";
import { communityCopy, keyRangeLabel, type CommunityCopy } from "./communityCopy";
import styles from "./community.module.css";

const topRows = 26;

/** /wow/mythic-plus/comps: the most played exact groups, a builder that completes yours, the pairs that team up. */
export async function CompsPage({ locale, query }: { locale: Locale; query: RunsQuery }) {
  const copy = communityCopy[locale];
  const prefix = locale === "ru" ? "/ru" : "";
  const base = `${prefix}/wow/mythic-plus/comps`;
  const result = await loadMythicPlusComps(query);
  const data = result.state === "ready" ? result.data : null;
  const ctx = data ? { data, query, copy, locale, base, prefix, specs: specIndex(data.specs, locale) } : null;

  return (
    <RankingsPage
      locale={locale}
      current="comps"
      breadcrumbs={trail(locale, "mythicPlus", { label: copy.comps.breadcrumb })}
      title={copy.comps.title}
      lede={copy.comps.lede}
      facts={data?.sample.runs ? [
        { key: "runs", value: formatNumber(data.sample.runs, locale), label: copy.runsCount(data.sample.runs, "").trim() },
        { key: "keys", value: keyRangeLabel(data.sample.minLevel, data.sample.maxLevel), label: copy.keyRange },
      ] : undefined}
    >
      {data ? <StaleNotice data={data} copy={copy} /> : null}
      <Filters data={data} query={query} copy={copy} base={base} fields={["dungeon", "minLevel"]} locale={locale} />
      {!ctx ? <LoadState result={result} copy={copy} resetHref={base} /> : (
        <>
          <AtlasSplit weights={[2, 1]}>
            <TopCompositions {...ctx} />
            {hasBuilder(ctx.data) ? <Fill {...ctx} /> : null}
          </AtlasSplit>
          {ctx.data.pairs.length ? <Pairs {...ctx} /> : null}
        </>
      )}
    </RankingsPage>
  );
}

type Ctx = { data: CompsResponse; query: RunsQuery; copy: CommunityCopy; locale: Locale; base: string; prefix: string; specs: Map<number, SpecView> };

function hasBuilder({ fill }: CompsResponse) {
  return fill.selected.length > 0 || runsRoles.some((role) => fill.open[role] > 0 && fill.candidates[role]?.length);
}

function TopCompositions({ data, query, copy, locale, base, prefix, specs }: Ctx) {
  const rows = data.compositions.slice(0, topRows);
  const top = Math.max(1, ...rows.map((row) => row.share));
  return (
    <AtlasSection id="top" title={copy.comps.topTitle} aside={hasBuilder(data) ? <a className={`${shared.link} ${styles.toBuilder}`} href="#fill">{copy.comps.fillTitle}</a> : undefined}>
      {rows.length ? (
        <RankTable
          label={copy.comps.topTitle}
          rows={rows}
          rowKey={(row) => `${row.tank}-${row.healer}-${row.dps.join("-")}`}
          columns={[
            { key: "rank", header: copy.rank, className: rankColumns.rank, cell: (_, index) => index + 1 },
            {
              key: "group", header: copy.comps.group, rowHeader: true, cell: (row) => (
                <span className={styles.groupCell}>
                  <GroupIcons group={row} specs={specs} size={32} />
                  <Below>{copy.comps.keysLine(row.maxLevel, formatNumber(row.medianLevel, locale, 1), formatPercent(row.medianTimeLeft, locale))}</Below>
                </span>
              ),
            },
            { key: "share", header: copy.share, className: rankColumns.wide, cell: (row) => <MeterValue value={row.share} max={top}>{formatPercent(row.share, locale)}</MeterValue> },
            { key: "highest", header: copy.highestKey, numeric: true, className: rankColumns.wide, cell: (row) => <span className={shared.key}>+{row.maxLevel}</span> },
            { key: "median", header: copy.medianKey, numeric: true, className: rankColumns.wide, cell: (row) => `+${formatNumber(row.medianLevel, locale, 1)}` },
            { key: "left", header: copy.timeLeft, numeric: true, className: `${rankColumns.wide} ${rankColumns.roomy}`, cell: (row) => formatPercent(row.medianTimeLeft, locale) },
            {
              key: "runs", header: copy.comps.openRuns, numeric: true, cell: (row) => (
                <>
                  <a className={shared.link} href={hrefWith(`${prefix}/wow/mythic-plus/routes`, { dungeon: query.dungeon, region: query.region, minLevel: query.minLevel, specs: [row.tank, row.healer, ...row.dps] })} aria-label={copy.runsCount(row.runs, formatNumber(row.runs, locale))}>{formatNumber(row.runs, locale)}</a>
                  <Below>{formatPercent(row.share, locale)}</Below>
                </>
              ),
            },
          ]}
        />
      ) : data.sample.runs > 0 ? (
        <AtlasEmpty title={copy.comps.insufficient} action={
          <a className={shared.link} href={hrefWith(`${prefix}/wow/mythic-plus/routes`, query)}>{copy.comps.viewRuns}</a>
        }>{copy.comps.threshold(data.minSample)}</AtlasEmpty>
      ) : <NoMatch copy={copy} resetHref={base} />}
    </AtlasSection>
  );
}

/** Your group so far and, for every open place, the specializations the top runs put there. */
function Fill({ data, query, copy, locale, base, prefix, specs }: Ctx) {
  const chosen = data.fill.selected;
  const slots = runsRoles.flatMap((role) => {
    const have = chosen.filter((id) => specs.get(id)?.role === role);
    return Array.from({ length: role === "dps" ? 3 : 1 }, (_, index) => ({ role, id: have[index] }));
  });
  const open = runsRoles.filter((role) => data.fill.open[role] > 0 && data.fill.candidates[role]?.length);
  return (
    <AtlasSection id="fill" title={copy.comps.fillTitle}>
      <div className={shared.panel}>
        <ol className={styles.slots} aria-label={copy.comps.group}>
          {slots.map((slot, index) => {
            const Icon = roleIcons[slot.role];
            const spec = slot.id ? specs.get(slot.id) : undefined;
            return (
              <li key={`${slot.role}-${index}`}>
                {spec ? (
                  <a className={styles.slot} href={`${hrefWith(base, withoutSpec(query, spec.id))}#fill`} aria-label={copy.remove(specLabel(spec))} title={copy.remove(specLabel(spec))}>
                    <SpecIcon spec={spec} size={44} /><X aria-hidden="true" />
                  </a>
                ) : <span className={styles.slot} data-empty=""><Icon /><AtlasHidden>{copy.emptySlot(copy.roles[slot.role])}</AtlasHidden></span>}
                <span className={styles.slotRole} aria-hidden="true">{copy.roles[slot.role]}</span>
              </li>
            );
          })}
        </ol>
        <p className={shared.note}>
          {!chosen.length ? copy.comps.fillText : data.fill.matched ? (
            <a className={shared.link} href={hrefWith(`${prefix}/wow/mythic-plus/routes`, { dungeon: query.dungeon, region: query.region, minLevel: query.minLevel, specs: query.specs })}>
              {copy.comps.matched(data.fill.matched, formatNumber(data.fill.matched, locale))}
            </a>
          ) : copy.comps.noneMatched}
        </p>
        {open.map((role) => <Candidates key={role} role={role} data={data} query={query} copy={copy} locale={locale} base={base} specs={specs} />)}
      </div>
    </AtlasSection>
  );
}

function Candidates({ role, data, query, copy, locale, base, specs }: Omit<Ctx, "prefix"> & { role: RunsRole }) {
  const Icon = roleIcons[role];
  const list = data.fill.candidates[role];
  const top = Math.max(...list.map((item) => item.share), 1);
  return (
    <section className={styles.candidates} aria-labelledby={`add-${role}`}>
      <h3 id={`add-${role}`} className={shared.panelTitle}><Icon aria-hidden="true" />{copy.comps.suggestions[role]}</h3>
      <ol className={shared.rows}>
        {list.map((item) => {
          const spec = specs.get(item.spec);
          return spec ? (
            <li key={item.spec}>
              <a className={`${shared.row} ${styles.candidate}`} href={`${hrefWith(base, withSpec(query, item.spec))}#fill`} aria-label={`${copy.add(specLabel(spec))}: ${shareOf(item.share, item.runs, locale)}`}>
                <SpecMark spec={spec} />
                <Meter value={item.share} max={top} color={spec.color} />
                <b className={shared.strong}>{shareOf(item.share, item.runs, locale)}</b>
              </a>
            </li>
          ) : null;
        })}
      </ol>
    </section>
  );
}

function Pairs({ data, copy, locale, specs }: Ctx) {
  return (
    <AtlasSection id="pairs" title={copy.comps.pairsTitle} description={copy.comps.pairsText}>
      <ul className={`${shared.panel} ${styles.pairs}`}>
        {data.pairs.map((pair) => (
          <li key={`${pair.a}-${pair.b}`}>
            <SpecMark spec={specs.get(pair.a)} />
            <SpecMark spec={specs.get(pair.b)} />
            <b className={shared.strong}>{copy.comps.liftValue(formatNumber(pair.lift, locale, 1))}</b>
          </li>
        ))}
      </ul>
    </AtlasSection>
  );
}
