import { memo, type CSSProperties, type MouseEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { p, type Lang } from "@/lib/i18n-paths";
import { groupsFor, type NavigationLink, type NavigationRealm } from "./navigationMap";
import type { NavigationPickGroup, NavigationPicks } from "./navigationPicks";
import { pageGlyphs } from "./SiteGlyphs";
import { pickGlyphs } from "./pickGlyphs";
import styles from "./atlasToolbar.module.css";

export type Navigate = (event: MouseEvent<HTMLAnchorElement>) => void;

/** The world map's own picture: four tiles of its first zoom, 480 × 320 of 512 (per language). */
function MapArt({ base, lang }: { base: string; lang: Lang }) {
  const root = lang === "ru" ? base.replace("/maps/tiles/", "/maps/tiles/ru/") : base;
  return <span className={styles.mapArt}>
    {[0, 1].map(y => [0, 1].map(x =>
      // eslint-disable-next-line @next/next/no-img-element -- map tiles: an exact pixel grid, no optimizer
      <img key={`${x}-${y}`} src={`${root}/${x}_${y}.webp`} alt="" width={256} height={256} loading="lazy" decoding="async" style={{ left: `${x * 53.34}%`, top: `${y * 80}%` }} />))}
  </span>;
}

/** Few pictures become doors that fill the menu; a longer list is rows, four to a column. */
const isDoors = (group: NavigationPickGroup) => group.kind === "art" && group.picks.length <= 6;
const columnsOf = (group: NavigationPickGroup) => {
  const count = group.picks.length;
  return isDoors(group) ? (count > 5 ? Math.ceil(count / 2) : count) : Math.min(4, Math.ceil(count / 4));
};

/** One page of a menu: its sign, its name and a line about it. */
function PageRow({ link, lang, barePath, onNavigate }: { link: NavigationLink; lang: Lang; barePath: string; onNavigate: Navigate }) {
  const Icon = pageGlyphs[link.icon];
  return <Link href={p(lang, link.href)} prefetch={false} className={styles.page} onClick={onNavigate}
    aria-current={barePath === link.href ? "page" : undefined}>
    <span className={styles.pageIcon}><Icon size={18} /></span>
    <span className={styles.pageText}>
      <strong>{link.label[lang]}</strong>
      {link.note && <small>{link.note[lang]}</small>}
    </span>
  </Link>;
}

/** The menu's lead: one of the realm's pages as a picture card. */
function FeatureCard({ link, realm, lang, barePath, onNavigate }: { link: NavigationLink; realm: NavigationRealm; lang: Lang; barePath: string; onNavigate: Navigate }) {
  const Icon = pageGlyphs[link.icon];
  return <Link href={p(lang, link.href)} prefetch={false} className={styles.feature} onClick={onNavigate}
    aria-current={barePath === link.href ? "page" : undefined}>
    <span className={styles.featureArt} aria-hidden="true">
      {realm.art ? (realm.art.startsWith("/maps/tiles/")
        ? <MapArt base={realm.art} lang={lang} />
        : realm.id === "forever-dungeons" ? <Image src={realm.art} alt="" fill unoptimized />
        : <Image src={realm.art} alt="" fill sizes="(min-width: 1180px) 264px, 72px" quality={50} />) : null}
      <span className={styles.featureIcon}><Icon size={18} /></span>
    </span>
    <span className={styles.featureText}>
      <strong>{link.label[lang]}</strong>
      {link.note && <small>{link.note[lang]}</small>}
    </span>
    <ArrowRight className={styles.featureArrow} size={16} aria-hidden="true" />
  </Link>;
}

/**
 * Signs and pictures of the menus are drawn only once the reader reaches for
 * the bar (hover, press, focus): closed, the menus are in the page as plain
 * links, without their SVG icons (tens of kilobytes of markup on every page).
 *
 * The body of a realm menu: the lead picture card, the realm's other pages under
 * short headings, then its quick picks (dungeon and raid paintings, classes,
 * professions, modes or collections). The same markup is the dropdown on wide
 * screens and the unfolded section in the phone sheet.
 */
export const RealmMenu = memo(function RealmMenu({ realm, picks, lang, barePath, onNavigate, art }: {
  realm: NavigationRealm; picks: NavigationPicks; lang: Lang; barePath: string; onNavigate: Navigate;
  /** Paint the pictures (only once the reader reaches for a menu, not on page load). */
  art: boolean;
}) {
  const group = picks[realm.id];
  const groups = groupsFor(realm, lang);
  // Keep the link destinations in the server HTML, but avoid parsing the
  // hidden card layout and hydrating dozens of Next links ahead of the hero.
  // Opening, focusing or hovering the menu warms the interactive version.
  if (!art) {
    return <>
      {groups.map(pages => pages.links.map(link =>
        <a key={link.href} href={p(lang, link.href)}>{link.label[lang]}</a>))}
      {group?.picks.map(pick => <a key={pick.href} href={p(lang, pick.href)}>{pick.label}</a>)}
    </>;
  }
  const featureHref = realm.feature ?? realm.hub;
  const feature = groups.flatMap(pages => pages.links).find(link => link.href === featureHref);
  const rest = groups.map(pages => ({ ...pages, links: pages.links.filter(link => link !== feature) })).filter(pages => pages.links.length > 0);
  // One or two pages stand under the picture card: a column of their own was mostly empty.
  const isShort = (pages: (typeof rest)[number]) => !pages.title && pages.links.length <= 2;
  const lone = rest.filter(isShort).flatMap(pages => pages.links);
  const columns = rest.filter(pages => !isShort(pages));
  const doors = group && isDoors(group);
  return <div className={styles.menu}>
    <div className={styles.lead}>
      {feature && <FeatureCard link={feature} realm={realm} lang={lang} barePath={barePath} onNavigate={onNavigate} />}
      {lone.map(link => <PageRow key={link.href} link={link} lang={lang} barePath={barePath} onNavigate={onNavigate} />)}
    </div>
    <div className={styles.columns}>
      {columns.map((pages, index) => <div key={index} className={styles.group}>
        {pages.title && <p className={styles.caption}>{pages.title[lang]}</p>}
        <ul className={styles.pages}>
          {pages.links.map(link => <li key={link.href}><PageRow link={link} lang={lang} barePath={barePath} onNavigate={onNavigate} /></li>)}
        </ul>
      </div>)}
      {group && <div className={styles.group} data-picks={doors ? "doors" : group.kind} data-many={group.picks.length > 16 || undefined}>
        {/* A heading that only repeats the tab's name is left out (Classes → classes). */}
        {group.title !== realm.label[lang] && <p className={styles.caption}>{group.title}</p>}
        <ul className={styles.picks} data-kind={doors ? "doors" : group.kind} style={{ "--columns": columnsOf(group) } as CSSProperties}>
          {group.picks.map(pick => {
            const Glyph = pick.glyph ? pickGlyphs[pick.glyph] : null;
            return <li key={pick.href}>
              <Link href={p(lang, pick.href)} prefetch={false} className={styles.pick} onClick={onNavigate}
                style={pick.tint ? { "--pick-tint": pick.tint } as CSSProperties : undefined}
                aria-current={barePath === pick.href ? "page" : undefined}>
                <span className={styles.pickArt}>
                  {Glyph ? <Glyph size={20} />
                    : pick.image ? <Image src={pick.image} alt="" fill sizes={doors ? "(min-width: 1180px) 340px, 50vw" : group.kind === "art" ? "56px" : "32px"} quality={50} unoptimized={pick.remote} style={pick.focus ? { objectPosition: pick.focus } : undefined} /> : null}
                </span>
                <span className={styles.pickLabel}>{pick.label}</span>
              </Link>
            </li>;
          })}
        </ul>
      </div>}
    </div>
  </div>;
});
