import Link from "next/link";
import { AtlasNotice, AtlasSection } from "@/components/atlas";
import { RankingsPage } from "@/components/wow/shared/rankings/RankingsPage";
import { rankingsStyles as shared, roleIcons, SpecIcon } from "@/components/wow/shared/rankings/RankParts";
import { loadMythicPlusLeaderboard } from "@/lib/games/wow/mplusLeaderboard";
import { loadMythicPlusStats } from "@/lib/games/wow/mythicPlusRuns";
import { leaderboardRoles, leaderboardSearch, leaderboardSpec, parseLeaderboardQuery, realmName, type LeaderboardPage } from "@/lib/games/wow/mplusLeaderboardView";
import { trail } from "@/lib/routes/registry";
import { JsonLd } from "@/lib/seo/jsonld";
import { leaderboardLd } from "@/lib/seo/itemLists";
import { formatNumber } from "@/lib/format";
import { leaderboardCopy, type LeaderboardCopy } from "./leaderboardCopy";
import { LeaderboardFilters, LeaderboardPager, LeaderboardState, LeaderboardTable, PlayerName, SpecDirectory, className, formatScore, specName, type Locale } from "./LeaderboardParts";
import styles from "./leaderboard.module.css";

type Params = Record<string, string | string[] | undefined>;

/** /wow/mythic-plus/leaderboard: the best three of every role, the ranked list with filters, every specialization's board. */
export async function MythicLeaderboardPage({ locale, searchParams }: { locale: Locale; searchParams: Promise<Params> }) {
  const copy = leaderboardCopy[locale];
  const prefix = locale === "ru" ? "/ru" : "";
  const action = `${prefix}/wow/mythic-plus/leaderboard`;
  const query = parseLeaderboardQuery(await searchParams);
  const [result, stats] = await Promise.all([loadMythicPlusLeaderboard(query), loadMythicPlusStats({ region: query.region })]);
  const page = result.state === "ready" ? result.page : null;
  const crumbs = trail(locale, "mythicPlusLeaderboard");
  const tiers = stats.state === "ready" ? stats.data.cutoffs[query.region]?.tiers ?? [] : [];
  const cutoff = (key: string, label: string) => {
    const tier = tiers.find((item) => item.key === key);
    return tier ? [{ key, value: formatNumber(tier.score, locale), label }] : [];
  };
  const filters = <LeaderboardFilters page={page} query={query} action={action} locale={locale} copy={copy} />;

  return (
    <RankingsPage
      locale={locale}
      current="leaderboard"
      breadcrumbs={crumbs}
      eyebrow={page ? copy.eyebrow(page.season.name, copy.regions[page.region]) : copy.regions[query.region]}
      title={copy.title}
      facts={[...cutoff("p999", copy.top01), ...cutoff("p990", copy.top1)]}
      before={page?.entries.length ? <JsonLd data={leaderboardLd(crumbs[crumbs.length - 1].label, page.entries, locale)} /> : undefined}
    >
      {page?.status === "stale" ? <AtlasNotice tone="caution">{copy.stale}</AtlasNotice> : null}
      {page?.leaders ? <Leaders page={page} locale={locale} copy={copy} action={action} /> : null}
      <AtlasSection id="list" title={page ? copy.listTitle : undefined}>
        <div className={styles.list} data-empty={!page || undefined}>
          {filters}
          {page ? (
            <>
              <LeaderboardTable page={page} locale={locale} copy={copy} prefix={prefix} />
              <LeaderboardPager page={page} query={query} action={action} copy={copy} />
            </>
          ) : <div data-answer role="status"><LeaderboardState state={result.state === "error" ? "error" : "empty"} copy={copy} /></div>}
        </div>
      </AtlasSection>
      <AtlasSection id="specs" title={copy.specsTitle}>
        <SpecDirectory region={query.region} locale={locale} copy={copy} prefix={prefix} />
      </AtlasSection>
    </RankingsPage>
  );
}

/** The best three tanks, healers and damage dealers side by side; a phone keeps the first of each role. */
function Leaders({ page, locale, copy, action }: { page: LeaderboardPage; locale: Locale; copy: LeaderboardCopy; action: string }) {
  return (
    <AtlasSection id="leaders" title={copy.leadersTitle}>
      <div className={styles.leaders}>
        {leaderboardRoles.map((role) => {
          const Icon = roleIcons[role];
          return (
            <section key={role} className={`${shared.panel} ${styles.role}`} aria-labelledby={`leaders-${role}`}>
              <h3 id={`leaders-${role}`} className={shared.panelTitle}>
                <Icon aria-hidden="true" />
                <Link className={styles.roleLink} href={`${action}${leaderboardSearch({ region: page.region, role })}#list`} prefetch={false}>{copy.roles[role]}</Link>
              </h3>
              <ol className={shared.rows}>
                {(page.leaders?.[role] ?? []).map((entry) => {
                  const spec = leaderboardSpec(entry.specId);
                  return spec ? (
                    <li key={`${entry.realm.slug}:${entry.name}`} className={`${shared.row} ${styles.leader}`}>
                      <SpecIcon spec={spec} size={32} label={`${specName(spec, locale)}, ${className(spec, locale)}`} />
                      <span className={styles.who}><PlayerName entry={entry} locale={locale} region={page.region} /><span className={shared.muted}>{realmName(entry.realm, locale)}</span></span>
                      <b className={shared.strong}>{formatScore(entry.score, locale)}</b>
                    </li>
                  ) : null;
                })}
              </ol>
            </section>
          );
        })}
      </div>
    </AtlasSection>
  );
}
