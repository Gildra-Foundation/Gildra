import Link from "next/link";
import { publishedTreeVersions } from "@/lib/talentRaidbotsSnapshot";
import { canImportTalentString } from "@/lib/wowTalentLoadout";
import type { CSSProperties } from "react";
import { ExternalLink, Search, X } from "lucide-react";
import { AtlasButton, AtlasEmpty, AtlasError, AtlasHidden, AtlasInput, AtlasPagination, AtlasSelect } from "@/components/atlas";
import { TalentsIcon } from "@gildra/atlas-ui/icons/sections";
import {
  classesForRole, heroName, leaderboardClasses, leaderboardRegions, leaderboardRoleOf, leaderboardRoles, leaderboardSearch, leaderboardSpec,
  raiderIoUrl, realmName, talentsUrl,
  type LeaderboardEntry, type LeaderboardPage, type LeaderboardQuery, type LeaderboardRegion, type LeaderboardSpec,
} from "@/lib/games/wow/mplusLeaderboardView";
import { Below, FilterRow, LinkSegment, rankColumns, rankingsStyles as shared, RankTable, SpecIcon, SpecMark, type SpecFace } from "@/components/wow/shared/rankings/RankParts";
import { RankingsForm } from "@/components/wow/shared/rankings/RankingsForm";
import { playerProfilePath } from "@/lib/wow/playerProfileView";
import { formatNumber } from "@/lib/format";
import type { LeaderboardCopy } from "./leaderboardCopy";
import styles from "./leaderboard.module.css";

export type Locale = "en" | "ru";

/** A rating always shows its tenth: 3 210.0. */
export const formatScore = (value: number, locale: Locale) => formatNumber(value, locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const nameKeys = { en: { spec: "specName", cls: "className" }, ru: { spec: "specNameRu", cls: "classNameRu" } } as const;
export const specName = (spec: LeaderboardSpec, locale: Locale) => spec.theme[nameKeys[locale].spec];
export const className = (spec: LeaderboardSpec, locale: Locale) => spec.theme[nameKeys[locale].cls];
const specFace = (spec: LeaderboardSpec, locale: Locale): SpecFace => ({ icon: spec.icon, color: spec.color, specName: specName(spec, locale), className: className(spec, locale) });

/** The character's name in the class colour, a link to the profile page. */
export function PlayerName({ entry, locale, region }: { entry: Pick<LeaderboardEntry, "name" | "realm" | "specId">; locale: Locale; region: LeaderboardRegion }) {
  return (
    <Link
      className={styles.playerName}
      style={{ "--class-color": leaderboardSpec(entry.specId)?.color } as CSSProperties}
      href={playerProfilePath(region, entry.realm.slug, entry.name, locale === "ru" ? "/ru" : "")}
      prefetch={false}
      rel="nofollow"
    >
      {entry.name}
    </Link>
  );
}

/** `fixedSpec`: the specialization page, where every row is the same spec. */
export async function LeaderboardTable({ page, locale, copy, prefix, fixedSpec = false }: { page: LeaderboardPage; locale: Locale; copy: LeaderboardCopy; prefix: string; fixedSpec?: boolean }) {
  const versions = await publishedTreeVersions();
  if (!page.entries.length) return <AtlasEmpty title={copy.noMatches} />;
  const dash = <span aria-hidden="true">—</span>;
  return (
    <RankTable
      label={copy.tableLabel}
      rows={page.entries}
      rowKey={(entry) => `${entry.realm.slug}:${entry.name}`}
      columns={[
        { key: "rank", header: copy.rank, className: rankColumns.rank, cell: (entry) => entry.rank },
        {
          key: "character", header: copy.character, rowHeader: true, cell: (entry) => {
            const spec = leaderboardSpec(entry.specId);
            return (
              <span className={styles.character}>
                {spec && !fixedSpec ? <span className={styles.phoneIcon}><SpecIcon spec={spec} size={32} label={`${specName(spec, locale)}, ${className(spec, locale)}`} /></span> : null}
                <span>
                  <PlayerName entry={entry} locale={locale} region={page.region} />
                  <Below>{realmName(entry.realm, locale)}</Below>
                </span>
              </span>
            );
          },
        },
        { key: "realm", header: copy.realm, className: rankColumns.wide, cell: (entry) => <span className={shared.muted}>{realmName(entry.realm, locale)}</span> },
        ...(fixedSpec ? [] : [{
          key: "spec", header: copy.specialization, className: rankColumns.wide, cell: (entry: LeaderboardEntry) => {
            const spec = leaderboardSpec(entry.specId);
            return spec ? <SpecMark spec={specFace(spec, locale)} href={`${prefix}/wow/mythic-plus/leaderboard/${spec.theme.slug}${leaderboardSearch({ region: page.region })}`} /> : dash;
          },
        }]),
        { key: "hero", header: copy.heroColumn, className: fixedSpec ? rankColumns.wide : rankColumns.extra, cell: (entry) => heroName(leaderboardSpec(entry.specId), entry.heroId, locale, entry.heroName) || dash },
        { key: "key", header: copy.key, label: copy.keyLabel, numeric: true, className: rankColumns.wide, cell: (entry) => entry.key ? <span className={shared.key}>+{entry.key}</span> : dash },
        { key: "ilvl", header: copy.itemLevel, label: copy.itemLevelLabel, numeric: true, className: rankColumns.extra, cell: (entry) => entry.itemLevel ?? dash },
        { key: "score", header: copy.rating, label: copy.ratingLabel, numeric: true, cell: (entry) => <><b className={shared.strong}>{formatScore(entry.score, locale)}</b>{entry.key ? <Below>{copy.key} +{entry.key}</Below> : null}</> },
        {
          key: "links", header: <AtlasHidden>{copy.links}</AtlasHidden>, label: copy.links, className: rankColumns.extra, cell: (entry) => {
            const spec = leaderboardSpec(entry.specId);
            return (
              <span className={styles.links}>
                {spec && entry.loadout && canImportTalentString(entry.loadout, entry.specId, versions.get(entry.specId)) ? <a className={shared.link} href={talentsUrl(spec, entry.loadout, entry.heroId, prefix)} aria-label={copy.openTalents(entry.name)}><TalentsIcon aria-hidden="true" />{copy.talents}</a> : null}
                <a className={shared.link} href={raiderIoUrl(page.region, entry)} target="_blank" rel="noreferrer" aria-label={copy.openRaiderIo(entry.name)}>Raider.IO<ExternalLink aria-hidden="true" /></a>
              </span>
            );
          },
        },
      ]}
    />
  );
}

/** Region and filters in one row above the table. */
export function LeaderboardFilters({ page, query, action, locale, copy, fixedSpec = false }: {
  page: LeaderboardPage | null; query: LeaderboardQuery; action: string; locale: Locale; copy: LeaderboardCopy;
  /** The spec page fixes the specialization: only realm and name are offered. */
  fixedSpec?: boolean;
}) {
  const regionHref = (region: LeaderboardRegion) => `${action}${leaderboardSearch({ ...query, ...(fixedSpec ? { specId: undefined } : {}), region, realm: undefined, page: undefined })}`;
  const regions = <LinkSegment label={copy.regionsLabel} items={leaderboardRegions.map((region) => ({ key: region, label: region.toUpperCase(), title: copy.regions[region], href: regionHref(region), current: region === query.region }))} />;
  if (!page) return <FilterRow>{regions}</FilterRow>;
  const classes = classesForRole(query.role);
  const specs = classes
    .filter((item) => !query.classId || item.classId === query.classId)
    .flatMap((item) => item.specs)
    .filter((spec) => !query.role || leaderboardRoleOf(spec.theme) === query.role);
  const realms = [...page.realms].sort((a, b) => realmName(a, locale).localeCompare(realmName(b, locale), locale));
  const active = Boolean(query.role || query.classId || (!fixedSpec && query.specId) || query.realm || query.q);
  return (
    <FilterRow>
      {regions}
      <RankingsForm key={JSON.stringify(query)} action={action} label={copy.filtersLabel} hash="#list" clears={{ role: "spec", class: "spec" }}>
        {query.region !== "eu" ? <input type="hidden" name="region" value={query.region} /> : null}
        {!fixedSpec ? (
          <>
            <AtlasSelect aria-label={copy.role} name="role" defaultValue={query.role ?? ""}>
              <option value="">{copy.anyRole}</option>
              {leaderboardRoles.map((role) => <option key={role} value={role}>{copy.roles[role]}</option>)}
            </AtlasSelect>
            <AtlasSelect aria-label={copy.class} name="class" defaultValue={query.classId ? String(query.classId) : ""}>
              <option value="">{copy.anyClass}</option>
              {classes.map((item) => <option key={item.classId} value={item.classId}>{locale === "ru" ? item.classNameRu : item.className}</option>)}
            </AtlasSelect>
            <AtlasSelect aria-label={copy.spec} name="spec" defaultValue={query.specId ? String(query.specId) : ""}>
              <option value="">{copy.anySpec}</option>
              {specs.map((spec) => <option key={spec.theme.specId} value={spec.theme.specId}>{specName(spec, locale)} · {className(spec, locale)}</option>)}
            </AtlasSelect>
          </>
        ) : null}
        <AtlasSelect aria-label={copy.realm} name="realm" defaultValue={query.realm ?? ""}>
          <option value="">{copy.anyRealm}</option>
          {realms.map((realm) => <option key={realm.slug} value={realm.slug}>{realmName(realm, locale)}</option>)}
        </AtlasSelect>
        <AtlasInput aria-label={copy.search} name="q" type="search" defaultValue={query.q ?? ""} placeholder={copy.searchPlaceholder} icon={<Search aria-hidden="true" />} maxLength={40} autoComplete="off" />
        <AtlasButton type="submit">{copy.apply}</AtlasButton>
        {active ? <a className={shared.link} href={`${action}${leaderboardSearch({ region: query.region })}#list`}><X aria-hidden="true" />{copy.reset}</a> : null}
      </RankingsForm>
    </FilterRow>
  );
}

/** Paging as plain links (works without JavaScript). */
export function LeaderboardPager({ page, query, action, copy }: { page: LeaderboardPage; query: LeaderboardQuery; action: string; copy: LeaderboardCopy }) {
  if (page.pages <= 1) return null;
  const at = (number: number) => `${action}${leaderboardSearch({ ...query, page: number })}#list`;
  return (
    <AtlasPagination
      label={copy.pagination}
      prev={page.page > 1 ? { href: at(page.page - 1), label: copy.prev } : undefined}
      next={page.page < page.pages ? { href: at(page.page + 1), label: copy.next } : undefined}
      status={copy.pageOf(page.page, page.pages)}
    />
  );
}

export function LeaderboardState({ state, copy }: { state: "empty" | "error"; copy: LeaderboardCopy }) {
  return state === "error"
    ? <AtlasError title={copy.errorTitle}>{copy.error}</AtlasError>
    : <AtlasEmpty title={copy.emptyTitle}>{copy.empty}</AtlasEmpty>;
}

/** Every class with links to its specializations' leaderboards. */
export function SpecDirectory({ region, locale, copy, prefix, current }: { region: LeaderboardRegion; locale: Locale; copy: LeaderboardCopy; prefix: string; current?: number }) {
  const suffix = leaderboardSearch({ region });
  return (
    <ul className={styles.directory} aria-label={copy.specsTitle}>
      {leaderboardClasses.map((item) => (
        <li key={item.classId} style={{ "--class-color": item.color } as CSSProperties}>
          <span className={styles.directoryName}>{locale === "ru" ? item.classNameRu : item.className}</span>
          <span className={styles.directorySpecs}>
            {item.specs.map((spec) => (
              <Link key={spec.theme.specId} href={`${prefix}/wow/mythic-plus/leaderboard/${spec.theme.slug}${suffix}`} prefetch={false} aria-current={spec.theme.specId === current ? "page" : undefined}>
                <SpecIcon spec={spec} size={24} />{specName(spec, locale)}
              </Link>
            ))}
          </span>
        </li>
      ))}
    </ul>
  );
}
