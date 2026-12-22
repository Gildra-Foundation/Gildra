import { AtlasButton, AtlasEmpty, AtlasError, AtlasNotice, AtlasSelect } from "@/components/atlas";
import { FilterRow, LinkSegment, rankingsStyles as shared, SpecGroup } from "@/components/wow/shared/rankings/RankParts";
import { RankingsForm } from "@/components/wow/shared/rankings/RankingsForm";
import { classColors } from "@/lib/atlas/dataPalette";
import { specIcon } from "@/lib/games/wow/assets";
import { talentSpecThemes } from "@/lib/talentSpecThemes";
import { dungeonRoutes, dungeonSlugs, type DungeonSlug } from "@/lib/data/wow/mythic/dungeonRoutes";
import { wowSourceName, wowSourceNameLang } from "@/lib/wow/sourceLocale";
import { runsRegions, runsSearch, runsSorts, type RunsEnvelope, type RunsGroup, type RunsLoad, type RunsQuery, type RunsRole, type RunsSpec } from "@/lib/games/wow/mythicPlusRunsTypes";
import type { CommunityCopy } from "./communityCopy";
import { X } from "lucide-react";

export type Locale = "en" | "ru";

const themes = new Map(talentSpecThemes.map((theme) => [theme.specId, theme]));

/** Display data of a spec id: names in the page language, class colour, local icon. */
export type SpecView = { id: number; role: RunsRole; specName: string; className: string; color: string; icon: string | null; lang: Locale; /** Slug of our specialization pages. */ slug?: string };
export function specView(spec: RunsSpec, locale: Locale = "en"): SpecView {
  const theme = themes.get(spec.id);
  const ru = locale === "ru" && theme;
  return {
    id: spec.id,
    role: spec.role,
    specName: ru ? theme.specNameRu : theme?.specName ?? spec.spec_name,
    className: ru ? theme.classNameRu : theme?.className ?? spec.class_name,
    color: classColors[spec.class_slug as keyof typeof classColors] ?? "var(--atlas-text-muted)",
    icon: specIcon(theme?.specName ?? spec.spec_name, spec.class_slug, spec.spec_slug),
    lang: ru ? "ru" : "en",
    slug: theme?.slug,
  };
}
export function specIndex(specs: RunsSpec[], locale: Locale = "en") {
  return new Map(specs.map((spec) => [spec.id, specView(spec, locale)]));
}
export const specLabel = (spec: SpecView | undefined) => (!spec ? "" : spec.lang === "ru" ? `${spec.className}, ${spec.specName.toLocaleLowerCase("ru")}` : `${spec.specName} ${spec.className}`);

/** A dungeon's name in the page language (the confirmed Russian name, else the English original) and its lang. */
export function dungeonLabel(slug: string, name: string, locale: Locale) {
  const route = (dungeonRoutes as Record<string, { name: string; nameRu: string } | undefined>)[slug];
  const source = route?.name ?? name;
  return { name: wowSourceName(source, locale, route?.nameRu), lang: wowSourceNameLang(source, locale, route?.nameRu) };
}
export const isSeasonDungeon = (slug: string): slug is DungeonSlug => (dungeonSlugs as readonly string[]).includes(slug);

export const number = (value: number, locale: Locale, digits = 0) =>
  value.toLocaleString(locale, { maximumFractionDigits: digits, minimumFractionDigits: 0 });
export const percent = (value: number, locale: Locale) => `${number(value, locale, 1)}%`;
/** A share of runs: a spec seen in a handful of runs reads "<0.1%", never "0%". */
export const shareOf = (value: number, runs: number, locale: Locale) => (runs > 0 && value < 0.1 ? `<${number(0.1, locale, 1)}%` : percent(value, locale));

/** The five icons of a group in role order: tank, healer, three damage dealers. */
export function GroupIcons({ group, specs, size }: { group: RunsGroup; specs: Map<number, SpecView>; size?: number }) {
  return <SpecGroup size={size} specs={[group.tank, group.healer, ...group.dps].map((id) => {
    const spec = specs.get(id);
    return spec ? { ...spec, label: specLabel(spec) } : undefined;
  })} />;
}

export const hrefWith = (base: string, query: RunsQuery) => `${base}${runsSearch(query)}`;

/** Region, dungeon, key level and order in one row; the state lives in the URL and works without script. */
export function Filters({ locale, data, query, copy, base, fields, everywhere }: {
  locale: Locale;
  data: RunsEnvelope | null;
  query: RunsQuery;
  copy: CommunityCopy;
  base: string;
  fields: Array<"dungeon" | "minLevel" | "sort">;
  /** Name of the choice without a region ("World" where the numbers are worldwide). */
  everywhere?: string;
}) {
  const levels = new Set<number>();
  if (data) for (let level = data.levelRange.min + 1; level <= data.levelRange.max; level += 1) levels.add(level);
  if (query.minLevel) levels.add(query.minLevel);
  const active = Boolean(query.dungeon || query.region || query.minLevel || query.specs?.length || query.sort);
  return (
    <FilterRow>
      <LinkSegment
        label={copy.region}
        items={[
          { key: "all", label: everywhere ?? copy.regionsShort.all, title: everywhere ?? copy.regions.all, href: hrefWith(base, { ...query, region: undefined, limit: undefined }), current: !query.region },
          ...runsRegions.map((region) => ({ key: region, label: copy.regionsShort[region], title: copy.regions[region], href: hrefWith(base, { ...query, region, limit: undefined }), current: query.region === region })),
        ]}
      />
      <RankingsForm key={runsSearch(query)} action={base} label={copy.filters}>
        {query.region ? <input type="hidden" name="region" value={query.region} /> : null}
        {query.specs?.length ? <input type="hidden" name="specs" value={query.specs.join(",")} /> : null}
        {fields.includes("dungeon") ? (
          <AtlasSelect aria-label={copy.dungeon} name="dungeon" defaultValue={query.dungeon ?? ""}>
            <option value="">{copy.allDungeons}</option>
            {(data?.dungeons ?? []).map((dungeon) => {
              const label = dungeonLabel(dungeon.slug, dungeon.name, locale);
              return <option key={dungeon.slug} value={dungeon.slug} lang={label.lang}>{label.name}</option>;
            })}
          </AtlasSelect>
        ) : null}
        {fields.includes("minLevel") ? (
          <AtlasSelect aria-label={copy.minLevel} name="minLevel" defaultValue={query.minLevel ? String(query.minLevel) : ""}>
            <option value="">{copy.anyLevel}</option>
            {[...levels].sort((a, b) => a - b).map((level) => <option key={level} value={level}>{copy.fromLevel(level)}</option>)}
          </AtlasSelect>
        ) : null}
        {fields.includes("sort") ? (
          <AtlasSelect aria-label={copy.routes.sort} name="sort" defaultValue={query.sort ?? ""}>
            {runsSorts.map((sort) => <option key={sort} value={sort === "level" ? "" : sort}>{copy.routes.sorts[sort]}</option>)}
          </AtlasSelect>
        ) : null}
        <noscript><AtlasButton type="submit">{copy.apply}</AtlasButton></noscript>
        {active ? <a className={shared.link} href={base}><X aria-hidden="true" />{copy.reset}</a> : null}
      </RankingsForm>
    </FilterRow>
  );
}

/** Empty / error / invalid states of a page. */
export function LoadState({ result, copy, resetHref }: { result: RunsLoad<unknown>; copy: CommunityCopy; resetHref: string }) {
  if (result.state === "error") return <AtlasError title={copy.errorTitle}>{copy.error}</AtlasError>;
  if (result.state === "invalid") return <AtlasEmpty title={copy.invalidTitle} action={<a className={shared.link} href={resetHref}>{copy.reset}</a>}>{copy.invalid}</AtlasEmpty>;
  return <AtlasEmpty title={copy.emptyTitle}>{copy.empty}</AtlasEmpty>;
}

export function NoMatch({ copy, resetHref }: { copy: CommunityCopy; resetHref: string }) {
  return <AtlasEmpty title={copy.noMatchTitle} action={<a className={shared.link} href={resetHref}>{copy.reset}</a>}>{copy.noMatch}</AtlasEmpty>;
}

export function StaleNotice({ data, copy }: { data: RunsEnvelope; copy: CommunityCopy }) {
  return data.status === "stale" ? <AtlasNotice tone="caution">{copy.stale}</AtlasNotice> : null;
}
