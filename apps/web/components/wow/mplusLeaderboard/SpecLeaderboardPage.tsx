import Image from "next/image";
import { publishedTreeVersions } from "@/lib/talentRaidbotsSnapshot";
import { canImportTalentString } from "@/lib/wowTalentLoadout";
import type { CSSProperties } from "react";
import { AtlasNotice, AtlasSection } from "@/components/atlas";
import { TalentsIcon } from "@gildra/atlas-ui/icons/sections";
import { RelatedLinks } from "@/components/wow/shared/RelatedLinks";
import { relatedCopy, specLinkTargets } from "@/components/wow/shared/relatedLinksCopy";
import { RankingsPage } from "@/components/wow/shared/rankings/RankingsPage";
import { Meter, rankingsStyles as shared, SpecIcon } from "@/components/wow/shared/rankings/RankParts";
import { loadMythicPlusLeaderboard } from "@/lib/games/wow/mplusLeaderboard";
import {
  heroName, itemIconUrl, leaderboardClasses, leaderboardSearch, parseLeaderboardQuery, realmName, talentsUrl,
  type LeaderboardItem, type LeaderboardSpec, type LeaderboardSpecSummary,
} from "@/lib/games/wow/mplusLeaderboardView";
import { trail } from "@/lib/routes/registry";
import { itemQualityColors } from "@/lib/atlas/dataPalette";
import { JsonLd } from "@/lib/seo/jsonld";
import { leaderboardLd } from "@/lib/seo/itemLists";
import { formatPercent } from "@/lib/format";
import { CopyLoadoutButton } from "./LeaderboardClient";
import { leaderboardCopy, type LeaderboardCopy } from "./leaderboardCopy";
import { LeaderboardFilters, LeaderboardPager, LeaderboardState, LeaderboardTable, className, formatScore, specName, type Locale } from "./LeaderboardParts";
import styles from "./leaderboard.module.css";

type Params = Record<string, string | string[] | undefined>;

/** /wow/mythic-plus/leaderboard/<spec>: the best players of one specialization and what they play. */
export async function SpecLeaderboardPage({ locale, spec, searchParams }: { locale: Locale; spec: LeaderboardSpec; searchParams: Promise<Params> }) {
  const copy = leaderboardCopy[locale];
  const prefix = locale === "ru" ? "/ru" : "";
  const board = `${prefix}/wow/mythic-plus/leaderboard`;
  const action = `${board}/${spec.theme.slug}`;
  const query = parseLeaderboardQuery(await searchParams, spec.theme.specId);
  const result = await loadMythicPlusLeaderboard(query);
  const page = result.state === "ready" ? result.page : null;
  const title = copy.specTitle(specName(spec, locale), className(spec, locale));
  const crumbs = trail(locale, "mythicPlusLeaderboard", { label: title });
  const siblings = (leaderboardClasses.find((item) => item.classId === spec.theme.classId)?.specs ?? []).filter((item) => item.theme.specId !== spec.theme.specId);
  const related = [
    ...siblings.map((item) => ({ href: `${board}/${item.theme.slug}${leaderboardSearch({ region: query.region })}`, label: specName(item, locale), icon: <SpecIcon spec={item} size={24} /> })),
    ...specLinkTargets(locale, { slug: spec.theme.slug, classSlug: spec.classSlug }, ["leaderboard"]),
    { href: `${prefix}/wow/mythic-plus/comps?specs=${spec.theme.specId}`, label: copy.toComps },
    { href: `${prefix}/wow/mythic-plus/routes?specs=${spec.theme.specId}`, label: copy.toRuns },
  ];

  return (
    <RankingsPage
      locale={locale}
      current="leaderboard"
      breadcrumbs={crumbs}
      eyebrow={page ? copy.eyebrow(page.season.name, copy.regions[page.region]) : copy.regions[query.region]}
      emblem={<Image src={spec.icon} alt="" width={62} height={62} sizes="62px" />}
      title={title}
      lede={copy.specLede}
      before={page?.entries.length ? <JsonLd data={leaderboardLd(crumbs[crumbs.length - 1].label, page.entries, locale)} /> : undefined}
    >
      {page?.status === "stale" ? <AtlasNotice tone="caution">{copy.stale}</AtlasNotice> : null}
      {page?.summary ? <Build summary={page.summary} spec={spec} locale={locale} copy={copy} prefix={prefix} /> : null}
      <AtlasSection id="list" title={page ? copy.listTitle : undefined}>
        <div className={styles.list}>
          <LeaderboardFilters page={page} query={query} action={action} locale={locale} copy={copy} fixedSpec />
          {page ? (
            <>
              <LeaderboardTable page={page} locale={locale} copy={copy} prefix={prefix} fixedSpec />
              <LeaderboardPager page={page} query={{ ...query, specId: undefined }} action={action} copy={copy} />
            </>
          ) : <LeaderboardState state={result.state === "error" ? "error" : "empty"} copy={copy} />}
        </div>
      </AtlasSection>
      <RelatedLinks label={relatedCopy[locale].label} links={related} />
    </RankingsPage>
  );
}

async function Build({ summary, spec, locale, copy, prefix }: { summary: LeaderboardSpecSummary; spec: LeaderboardSpec; locale: Locale; copy: LeaderboardCopy; prefix: string }) {
  const heroes = summary.heroes.filter((hero) => hero.count > 0);
  if (!heroes.length && !summary.trinkets.length && !summary.weapons.length) return null;
  const version = heroes.length ? (await publishedTreeVersions()).get(spec.theme.specId) : undefined;
  return (
    <AtlasSection id="build" title={copy.buildTitle}>
      <div className={styles.build}>
        {heroes.length ? (
          <section className={shared.panel} aria-labelledby="build-hero">
            <h3 id="build-hero" className={shared.panelTitle}><TalentsIcon aria-hidden="true" />{copy.heroTitle}</h3>
            <ul className={shared.rows}>
              {heroes.map((hero) => (
                <li key={hero.id} className={`${shared.row} ${styles.hero}`}>
                  <span className={styles.shareLine}><b className={shared.strong}>{heroName(spec, hero.id, locale, hero.name)}</b><b className={shared.strong}>{formatPercent(hero.share * 100, locale, 0)}</b></span>
                  <Meter value={hero.share} max={1} color={spec.color} />
                  {hero.top ? (
                    <>
                      <span className={shared.muted}>{copy.topBuild}: {hero.top.name}, {realmName(hero.top.realm, locale)}, {formatScore(hero.top.score, locale)}</span>
                      <span className={styles.heroActions}>
                        {canImportTalentString(hero.top.loadout, spec.theme.specId, version)
                          ? <a className={shared.link} href={talentsUrl(spec, hero.top.loadout, hero.id, prefix)}><TalentsIcon aria-hidden="true" />{copy.openBuild}</a>
                          : <span className={shared.muted}>{copy.incompatibleBuild}</span>}
                        <CopyLoadoutButton loadout={hero.top.loadout} labels={{ label: copy.copy, copied: copy.copied, failed: copy.copyFailed }} />
                      </span>
                    </>
                  ) : null}
                </li>
              ))}
            </ul>
          </section>
        ) : null}
        <Items id="build-trinkets" title={copy.trinketsTitle} items={summary.trinkets} locale={locale} />
        <Items id="build-weapons" title={copy.weaponsTitle} items={summary.weapons} locale={locale} />
      </div>
    </AtlasSection>
  );
}

const qualities = Object.values(itemQualityColors);
const qualityStyle = (name?: string) => {
  const quality = qualities.find((entry) => entry.name === name);
  return quality ? { "--class-color": quality.frame, "--quality-color": quality.text } as CSSProperties : undefined;
};

function Items({ id, title, items, locale }: { id: string; title: string; items: LeaderboardItem[]; locale: Locale }) {
  if (!items.length) return null;
  return (
    <section className={shared.panel} aria-labelledby={id}>
      <h3 id={id} className={shared.panelTitle}>{title}</h3>
      <ul className={shared.rows}>
        {items.map((item) => (
          <li key={item.id} className={`${shared.row} ${styles.item}`} style={qualityStyle(item.quality)}>
            {/* eslint-disable-next-line @next/next/no-img-element -- a 56 px game icon from Blizzard's render CDN */}
            {item.icon ? <img src={itemIconUrl(item.icon)} alt="" width={32} height={32} loading="lazy" decoding="async" /> : <span />}
            <a className={styles.itemName} href={`https://www.wowhead.com/${locale === "ru" ? "ru/" : ""}item=${item.id}`} target="_blank" rel="noreferrer">
              {(locale === "ru" && item.nameRu) || item.name}
            </a>
            <b className={shared.strong}>{formatPercent(item.share * 100, locale, 0)}</b>
          </li>
        ))}
      </ul>
    </section>
  );
}
