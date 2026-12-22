import type { ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { AtlasFillGrid, AtlasFrame, AtlasHero, AtlasSection, AtlasSplit, formatAtlasDate } from "@/components/atlas";
import { classColors } from "@/lib/atlas/dataPalette";
import { liveSeason } from "@/lib/data/season";
import { dungeonRoutes, dungeonSlugs } from "@/lib/data/wow/mythic/dungeonRoutes";
import { midnightSpecializations } from "@/lib/data/wow/specializations";
import type { Lang } from "@/lib/i18n";
import { JsonLd } from "@/lib/seo/jsonld";
import { mapPagePath } from "@/lib/wow/worldMap/bundle";
import { worldMapBundle } from "@/lib/wow/worldMap/data.server";
import { HomeDungeons } from "./HomeDungeons";
import { homeTools, homeVersions } from "./homeFeatures";
import { homeIcons } from "./homeIcons";
import { HomeSearch } from "./HomeSearch";
import { homeStructuredData } from "./homeStructuredData";
import { HomeWeeklyMeta } from "./HomeWeeklyMeta";
import { wowHomeCopy } from "./wowHomeCopy";
import styles from "./wowHome.module.css";

type Words = { en: string; ru: string };
type HomeRaid = { slug: string; names: Words; bosses: { slug: string; names: Words; anchor?: string }[] };
type HomeRelease = Words & { date: string; href?: string };

/** The site's front page: what it is, one search field, every tool, then the season — week's specs, dungeons, raid, classes. */
export function WowHome({ lang, raids, news = [] }: { lang: Lang; raids: HomeRaid[]; news?: HomeRelease[] }) {
  const locale = lang === "ru" ? "ru" : "en";
  const t = wowHomeCopy[locale];
  const href = (path: string) => `${locale === "ru" ? "/ru" : ""}${path}`;
  const season = liveSeason();
  // The manifest is the authority for season membership; never substitute archive raids.
  const currentRaids = season?.raids.flatMap(entry => raids.find(raid => raid.slug === entry.slug) ?? []) ?? [];
  const seasonalDungeons = season?.slug === "midnight-season-2" ? dungeonSlugs : [];
  const maps = worldMapBundle(locale).maps;
  const azeroth = maps.find(map => map.slug === "azeroth" && map.type === "world");
  const continents = azeroth ? maps.filter(map => map.parent === azeroth.id && map.type === "continent" && map.page) : [];
  const classes = [...new Map(midnightSpecializations.map(spec => [spec.classSlug, spec])).values()].sort((a, b) => a.classId - b.classId);
  const className = (spec: (typeof classes)[number]) => locale === "ru" ? spec.classNameRu : spec.className;
  const raidHref = (raid: HomeRaid, boss?: HomeRaid["bosses"][number]) => href(`/wow/raids/${raid.slug}${boss ? boss.anchor ? `#${boss.anchor}` : `#boss=${boss.slug}` : ""}`);
  const tools = homeTools(locale);
  const pages = [
    ...tools.map(tool => ({ slug: tool.href, name: tool.label[locale], href: href(tool.href) })),
    ...seasonalDungeons.map(slug => ({ slug, name: locale === "ru" ? dungeonRoutes[slug].nameRu : dungeonRoutes[slug].name, href: href(`/wow/mythic-plus/${season!.slug}/${slug}`) })),
    ...currentRaids.flatMap(raid => [{ slug: raid.slug, name: raid.names[locale], href: raidHref(raid) }, ...raid.bosses.map(boss => ({ slug: boss.slug, name: boss.names[locale], href: raidHref(raid, boss) }))]),
    ...classes.map(spec => ({ slug: spec.classSlug, name: className(spec), href: href(`/wow/classes/${spec.classSlug}`), iconUrl: spec.classIconUrl })),
  ];

  return <AtlasFrame lang={locale} art="/assets/wow/home/hero/azeroth-wide-1672.webp" artPosition="70% 40%" className={styles.page} dataAttributes={{ "data-wow-atlas": true }}>
    <JsonLd data={homeStructuredData(locale)} />
    <AtlasHero className={styles.hero} title={t.title} lede={t.lede} actions={<HomeSearch locale={locale} pages={pages} />} />

    <AtlasSplit weights={[2.35, 1]} className={styles.split}>
      <AtlasSection id="tools" title={t.toolsTitle}>
        <AtlasFillGrid as="ul" min={150} max={3} gap="sm" className={styles.tools}>
          {[...tools.map(tool => ({ path: tool.href, name: tool.label[locale], note: tool.note[locale] })), { path: "/wow/characters", name: t.characters, note: t.charactersNote }]
            .map(tool => <Tool key={tool.path} href={href(tool.path)} icon={toolIcon(tool.path)} name={tool.name} note={tool.note} />)}
        </AtlasFillGrid>
      </AtlasSection>
      <HomeWeeklyMeta locale={locale} />
    </AtlasSplit>

    {season && seasonalDungeons.length ? <AtlasSection id="mythic" title={t.dungeonsTitle}>
      <HomeDungeons locale={locale} season={season.slug} slugs={seasonalDungeons} alt={t.dungeonAlt} />
    </AtlasSection> : null}

    <AtlasSplit className={styles.split}>
      {currentRaids.map(raid => <AtlasSection key={raid.slug} id="raids" title={<>{t.raid}: <Link href={raidHref(raid)} prefetch={false}>{raid.names[locale]}</Link></>}>
        <ol className={styles.rows}>{raid.bosses.map((boss, index) => <li key={boss.slug}><Link href={raidHref(raid, boss)} prefetch={false}><span className={styles.order}>{index + 1}</span>{boss.names[locale]}</Link></li>)}</ol>
      </AtlasSection>)}
      <AtlasSection id="hero" title={t.classesTitle}>
        <AtlasFillGrid as="ul" min={148} gap="sm" className={styles.classes}>{classes.map(spec => <Link key={spec.classSlug} className={styles.class} href={href(`/wow/classes/${spec.classSlug}`)} prefetch={false}>
          <Image src={spec.classIconUrl} alt="" width={28} height={28} quality={50} loading="lazy" decoding="async" />
          <span style={{ color: classColors[spec.classSlug as keyof typeof classColors] }}>{className(spec)}</span>
        </Link>)}</AtlasFillGrid>
      </AtlasSection>
    </AtlasSplit>

    <AtlasSplit className={styles.split}>
      {news.length ? <AtlasSection id="news" title={<Link href={href("/wow/whats-new")} prefetch={false}>{t.newsTitle}</Link>}>
        <ul className={styles.news}>{news.map(entry => <li key={entry.en}>
          <time dateTime={entry.date}>{formatAtlasDate(entry.date, locale)}</time>
          <p>{entry.href ? <Link href={href(entry.href)} prefetch={false}>{entry[locale]}</Link> : entry[locale]}</p>
        </li>)}</ul>
      </AtlasSection> : null}
      <div className={styles.world}>
        <AtlasSection id="world" title={t.continentsTitle}>
          <ul className={styles.chips}>{continents.map(map => <li key={map.id}><Link href={href(mapPagePath(map))} prefetch={false}>{map.name}</Link></li>)}</ul>
        </AtlasSection>
        <AtlasSection id="versions" title={t.versionsTitle}>
          <ul className={styles.rows}>{homeVersions.filter(portal => portal.id !== "retail").map(portal => <li key={portal.id}><Link href={href(portal.href)} prefetch={false}>
            <Image src={portal.emblem} alt="" width={28} height={28} unoptimized loading="lazy" />{portal.label[locale]}
          </Link></li>)}</ul>
        </AtlasSection>
      </div>
    </AtlasSplit>
  </AtlasFrame>;
}

const toolIcon = (path: string) => { const Icon = homeIcons[path]; return Icon ? <Icon size={22} /> : null; };

function Tool({ href, icon, name, note }: { href: string; icon: ReactNode; name: string; note: string }) {
  return <Link href={href} prefetch={false} className={styles.tool}>{icon}<span><strong>{name}</strong><small>{note}</small></span></Link>;
}
