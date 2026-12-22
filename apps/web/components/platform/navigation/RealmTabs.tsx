"use client";
import { memo, startTransition, useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type FocusEvent, type KeyboardEvent, type MouseEvent, type PointerEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import { ChevronDown } from "lucide-react";
import { useGlide } from "@gildra/atlas-ui/AtlasGlide";
import { settle } from "@gildra/atlas-ui/motion";
import { ATLAS_DURATION_FAST } from "@gildra/atlas-ui/motionTokens";
import { p, type Lang } from "@/lib/i18n-paths";
import { barePathOf, currentRealm, groupsFor, linksFor, realmsFor, type NavigationRealm } from "./navigationMap";
import type { NavigationPicks } from "./navigationPicks";
import { pageGlyphs, pickGlyphs } from "./SiteGlyphs";
import { warmWhenIdle, WIDE } from "./barMode";
import { useChosen } from "./useChosen";
import styles from "./atlasToolbar.module.css";

/**
 * Hover intent of the tab menus: a pointer passing over the bar does not flash
 * a menu, one crossing a neighbouring tab on its way down into the open menu
 * does not switch it, and one slipping out of the menu has a moment to come back.
 */
const OPEN_DELAY = 100;
const SWITCH_DELAY = 120;
const CLOSE_DELAY = 250;

/** A click that opens the page here, not in another tab. */
const plainClick = (event: MouseEvent) => event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;

/** A realm with one page and no quick links is a plain tab (a menu would only repeat it). */
const isSingle = (realm: NavigationRealm, lang: Lang, picks: NavigationPicks) => linksFor(realm, lang).length === 1 && !picks[realm.id];

/**
 * The body of a realm menu: the realm's pages (icon, name, what is there), then
 * its quick links (dungeons, raids, classes, professions, modes, collections).
 *
 * Until the reader reaches for the bar (hover, press, focus) a closed menu is in
 * the page as plain links, without icons and pictures.
 */
const RealmMenu = memo(function RealmMenu({ realm, picks, lang, barePath, drawn, onNavigate }: {
  realm: NavigationRealm; picks: NavigationPicks; lang: Lang; barePath: string; drawn: boolean; onNavigate: () => void;
}) {
  const quick = picks[realm.id];
  const items = quick?.order ? quick.order[lang].map((index) => quick.picks[index]) : quick?.picks;
  const groups = groupsFor(realm, lang);
  if (!drawn) {
    return <>
      {groups.map(group => group.links.map(link => <a key={link.href} href={p(lang, link.href)}>{link.label[lang]}</a>))}
      {items?.map(pick => <a key={pick.href} href={p(lang, pick.href)}>{pick.label[lang]}</a>)}
    </>;
  }
  // A section of one page: the page heads its own quick links instead of standing in a column alone.
  const lead = Boolean(quick) && linksFor(realm, lang).length === 1;
  return <div className={styles.menu} data-lead={lead || undefined}>
    {groups.map((group, index) => <div key={index} className={styles.group}>
      {lead ? null : <p className={styles.caption}>{(group.title ?? realm.label)[lang]}</p>}
      <ul className={styles.pages}>
        {group.links.map(link => {
          const Icon = pageGlyphs[link.icon];
          return <li key={link.href}>
            <Link href={p(lang, link.href)} prefetch={false} className={styles.page} onClick={onNavigate} aria-current={barePath === link.href ? "page" : undefined}>
              <Icon size={20} className={styles.pageIcon} />
              <span className={styles.pageText}><strong>{link.label[lang]}</strong>{link.note && <small>{link.note[lang]}</small>}</span>
            </Link>
          </li>;
        })}
      </ul>
    </div>)}
    {quick && items && <div className={styles.group} data-picks={quick.kind}>
      {lead ? null : <p className={styles.caption}>{quick.title[lang]}</p>}
      <ul className={styles.picks}>
        {items.map(pick => {
          const Glyph = pick.glyph ? pickGlyphs[pick.glyph] : null;
          return <li key={pick.href}>
            <Link href={p(lang, pick.href)} prefetch={false} className={styles.pick} onClick={onNavigate} aria-current={barePath === pick.href ? "page" : undefined}>
              {Glyph ? <Glyph size={20} className={styles.pageIcon} />
                : pick.image ? <Image className={styles.pickIcon} src={pick.image} alt="" width={26} height={26} quality={50} unoptimized={pick.remote} /> : null}
              <span>{pick.label[lang]}</span>
            </Link>
          </li>;
        })}
      </ul>
    </div>}
  </div>;
});

type OpenMenu = {
  /** The page the menu was opened on: any navigation closes it. */
  path: string;
  realm: string;
  /** Opened by hover intent, or pinned by a press (click, Enter, arrow). */
  by: "hover" | "press";
};

/** The focusable items of an open menu, in reading order. */
const menuItems = (panel: Element | null | undefined) => [...(panel?.querySelectorAll<HTMLElement>("a[href]") ?? [])];
/** The tab row's own stops: each section's button or plain link. */
const rowStops = (list: HTMLElement | null) => [...(list?.querySelectorAll<HTMLElement>(":scope > li > a, :scope > li > button") ?? [])];

/**
 * The sections of wide screens, a row of tabs: a section with several pages is
 * one button that opens its menu on hover intent or press; a section of one page
 * is a plain link. Every menu is in the server HTML (hidden until opened), so all
 * its links are crawlable. Below 1180 px the menu sheet takes its place.
 */
export const RealmTabs = memo(function RealmTabs({ path, lang, picks }: { path: string; lang: Lang; picks: NavigationPicks }) {
  const barePath = barePathOf(path);
  const currentId = currentRealm(barePath)?.realm.id ?? null;
  const [open, setOpen] = useState<OpenMenu | null>(null);
  const openMenu = open?.path === path ? open : null;
  const openRealm = openMenu?.realm ?? null;
  const root = useRef<HTMLElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  /** Keyboard opening: which end of the menu receives focus once it renders. */
  const focusOnOpen = useRef<"first" | "last" | null>(null);
  const id = useId();
  const realms = realmsFor(lang, barePath);
  // The mark slides to the section on the click, before its page arrives.
  const [shown, choose] = useChosen(path, currentId);
  useGlide(list, "[data-shown]");
  // Another game brings its own sections: the row settles once instead of flipping.
  const game = realms[0]?.id;
  const shownGame = useRef(game);
  useLayoutEffect(() => {
    if (shownGame.current === game) return;
    shownGame.current = game;
    if (list.current) settle(list.current, { direction: null, duration: ATLAS_DURATION_FAST });
  }, [game]);
  // The menus whose icons are drawn: each on its first hover, focus or opening.
  const [drawn, setDrawn] = useState<ReadonlySet<string>>(() => new Set());
  const draw = (realm: string | null | undefined) => {
    if (realm) setDrawn(previous => previous.has(realm) ? previous : new Set(previous).add(realm));
  };

  const later = (action: () => void, delay: number) => {
    clearTimeout(timer.current);
    timer.current = setTimeout(action, delay);
  };
  const show = (realm: string, by: OpenMenu["by"]) => {
    clearTimeout(timer.current);
    draw(realm);
    setOpen({ path, realm, by });
  };
  const close = useCallback(() => {
    clearTimeout(timer.current);
    setOpen(null);
  }, []);

  useEffect(() => () => clearTimeout(timer.current), []);

  // Idle time draws the menus ahead, one per idle slice (wide screens only: elsewhere the row is not shown).
  const realmIds = realms.map(realm => realm.id).join(" ");
  useEffect(() => {
    if (!window.requestIdleCallback || !window.matchMedia(WIDE).matches) return;
    return warmWhenIdle(realmIds.split(" ").map(realm => () => startTransition(() => draw(realm))));
  }, [realmIds]);

  // An open menu stands above the cookie notice: the bar's own flag.
  useEffect(() => { root.current?.closest("header")?.toggleAttribute("data-menu-open", Boolean(openRealm)); }, [openRealm]);

  useEffect(() => {
    if (!openRealm) return;
    const outside = (event: globalThis.PointerEvent) => {
      if (event.target instanceof Node && !root.current?.contains(event.target)) setOpen(null);
    };
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, [openRealm]);

  // A menu opened from the keyboard takes focus once it is in the document.
  useLayoutEffect(() => {
    const edge = focusOnOpen.current;
    focusOnOpen.current = null;
    if (!edge || !openRealm) return;
    const items = menuItems(document.getElementById(`${id}-${openRealm}`));
    (edge === "first" ? items[0] : items.at(-1))?.focus();
  }, [openRealm, id]);

  const hover = (realm: string | null) => ({
    onPointerEnter: (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      // A plain tab lets an open hover menu go after the same grace.
      if (!realm) {
        if (!openRealm) clearTimeout(timer.current);
        else if (openMenu?.by === "hover") later(close, CLOSE_DELAY);
        return;
      }
      draw(realm);
      if (openRealm === realm) clearTimeout(timer.current);
      // With a menu open, a neighbour takes over only when the pointer rests on it.
      else later(() => show(realm, "hover"), openRealm ? SWITCH_DELAY : OPEN_DELAY);
    },
    onPointerLeave: (event: PointerEvent) => {
      if (event.pointerType !== "mouse" || !realm) return;
      if (!openRealm) clearTimeout(timer.current);
      else if (openMenu?.by === "hover") later(close, CLOSE_DELAY);
    },
  });

  const onKeyDown = (event: KeyboardEvent) => {
    const target = event.target as HTMLElement;
    if (event.key === "Escape") {
      if (!openRealm) return;
      event.preventDefault();
      event.stopPropagation();
      const toggle = list.current?.querySelector<HTMLButtonElement>(`[data-realm="${openRealm}"] > button`);
      close();
      toggle?.focus();
      return;
    }
    const panel = target.closest<HTMLElement>("[data-menu-panel]");
    if (panel && (event.key === "ArrowDown" || event.key === "ArrowUp" || event.key === "Home" || event.key === "End")) {
      // Up and down walk the open menu: its pages, then its quick links.
      event.preventDefault();
      const items = menuItems(panel);
      const at = items.indexOf(target);
      const next = event.key === "Home" ? 0 : event.key === "End" ? items.length - 1
        : (at + (event.key === "ArrowDown" ? 1 : -1) + items.length) % items.length;
      items[next]?.focus();
      return;
    }
    const stops = rowStops(list.current);
    const at = stops.indexOf(target);
    if (panel || at < 0) return;
    const realm = target.closest<HTMLElement>("li[data-realm]")?.dataset.realm;
    if ((event.key === "ArrowDown" || event.key === "ArrowUp") && target.tagName === "BUTTON" && realm) {
      event.preventDefault();
      if (openRealm === realm) {
        const items = menuItems(document.getElementById(`${id}-${realm}`));
        (event.key === "ArrowDown" ? items[0] : items.at(-1))?.focus();
      } else {
        focusOnOpen.current = event.key === "ArrowDown" ? "first" : "last";
        show(realm, "press");
      }
    } else if (event.key === "ArrowRight" || event.key === "ArrowLeft" || event.key === "Home" || event.key === "End") {
      // Left and right walk the row; Home and End jump to its ends.
      event.preventDefault();
      const next = event.key === "Home" ? 0 : event.key === "End" ? stops.length - 1
        : (at + (event.key === "ArrowRight" ? 1 : -1) + stops.length) % stops.length;
      stops[next]?.focus();
    }
  };

  return <nav ref={root} className={styles.tabs} aria-label={lang === "ru" ? "Основная навигация" : "Main navigation"}
    onBlur={(event: FocusEvent) => { if (openRealm && !event.currentTarget.contains(event.relatedTarget)) close(); }}
    onFocus={(event: FocusEvent) => {
      const owner = (event.target as HTMLElement).closest<HTMLElement>("li[data-realm]")?.dataset.realm;
      draw(owner);
      // Focus moving on to another tab lets an open menu go (Tab out of its last link).
      if (openRealm && owner !== openRealm) close();
    }}
    onKeyDown={onKeyDown}>
    <ul ref={list}>
      {realms.map(realm => {
        const isOpen = openRealm === realm.id;
        const isCurrent = currentId === realm.id;
        if (isSingle(realm, lang, picks)) return <li key={realm.id} data-realm={realm.id} {...hover(null)}>
          <Link href={p(lang, realm.hub)} prefetch={false} className={styles.tab} data-shown={shown === realm.id || undefined}
            onClick={(event) => { if (plainClick(event)) choose(realm.id); close(); }}
            aria-current={barePath === realm.hub ? "page" : isCurrent ? "true" : undefined}>{realm.label[lang]}</Link>
        </li>;
        return <li key={realm.id} data-realm={realm.id} data-open={isOpen || undefined} {...hover(realm.id)}>
          <button type="button" className={styles.tab} data-shown={shown === realm.id || undefined} aria-expanded={isOpen} aria-controls={`${id}-${realm.id}`} aria-current={isCurrent ? "true" : undefined}
            onClick={(event: MouseEvent) => {
              // A click on a menu the hover has just opened pins it instead of closing it again.
              if (isOpen && openMenu?.by === "hover" && event.detail > 0) setOpen({ ...openMenu, by: "press" });
              else if (isOpen) close();
              else show(realm.id, "press");
            }}>
            {realm.label[lang]}<ChevronDown className={styles.chevron} size={14} aria-hidden="true" />
          </button>
          <div id={`${id}-${realm.id}`} className={styles.panel} data-menu-panel hidden={!isOpen}
            onClick={(event) => { if (plainClick(event) && (event.target as Element).closest("a[href]")) choose(realm.id); }}>
            <RealmMenu realm={realm} picks={picks} lang={lang} barePath={barePath} drawn={isOpen || drawn.has(realm.id)} onNavigate={close} />
          </div>
        </li>;
      })}
    </ul>
  </nav>;
});
