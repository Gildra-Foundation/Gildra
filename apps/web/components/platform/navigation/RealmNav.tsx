import { memo, startTransition, useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type FocusEvent, type KeyboardEvent, type MouseEvent, type PointerEvent } from "react";
import Link from "next/link";
import { ChevronDown } from "lucide-react";
import { useGlide } from "@gildra/atlas-ui/AtlasGlide";
import { settle } from "@gildra/atlas-ui/motion";
import { lessMotion } from "@gildra/atlas-ui/motionPreference";
import { ATLAS_DURATION_FAST } from "@gildra/atlas-ui/motionTokens";
import { p, type Lang } from "@/lib/i18n-paths";
import { EXIT_MS, nextStop, plainClick, warmWhenIdle, wide, WIDE } from "./barMode";
import { barePathOf, currentRealm, linksFor, realmsFor, type NavigationRealm } from "./navigationMap";
import type { NavigationPicks } from "./navigationPicks";
import { RealmMenu, type Navigate } from "./RealmMenu";
import { realmGlyphs } from "./SiteGlyphs";
import { usePortalPath } from "./toolbarPath";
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

function RealmIcon({ id, size }: { id: string; size: number }) {
  const Icon = realmGlyphs[id];
  return Icon ? <Icon className={styles.realmIcon} size={size} /> : null;
}

/** A realm with one page and no quick picks is a plain tab (a menu would only repeat it). */
const isSingle = (realm: NavigationRealm, lang: Lang, picks: NavigationPicks) => linksFor(realm, lang).length === 1 && !picks[realm.id];

type OpenMenu = {
  /** The page the menu was opened on: any navigation closes it. */
  path: string;
  realm: string;
  /** Opened by hover intent, or pinned by a press (click, Enter, arrow). */
  by: "hover" | "press";
  /** Opened from a closed bar (it drops in); a switch between tabs swaps in place. */
  fresh: boolean;
};

/** The focusable items of an open menu, in reading order. */
const menuItems = (panel: Element | null | undefined) => [...(panel?.querySelectorAll<HTMLElement>("a[href]") ?? [])];
/** The tab row's own stops: each section's button or plain link. */
const rowStops = (list: HTMLElement | null) => [...(list?.querySelectorAll<HTMLElement>(":scope > li > a, :scope > li > button") ?? [])];

/**
 * The sections. On wide screens a row of tabs: a section with several pages is
 * one button (label and chevron) that opens its menu on hover intent or press;
 * a section of one page is a plain link. In the sheet below 1180 px the same
 * list is a column of large rows, each unfolding its menu in place. Every menu
 * is in the server HTML (hidden until opened), so all its links are crawlable.
 */
export const RealmNav = memo(function RealmNav({ path, lang, picks, rows, sheetState, onNavigate }: {
  path: string; lang: Lang; picks: NavigationPicks;
  /** Draw the sheet rows' section icons (the sheet has been prepared). */
  rows: boolean;
  /** The sheet's state: closed (and prepared) or open, it holds the current section unfolded. */
  sheetState: "open" | "closing" | "closed";
  onNavigate: Navigate;
}) {
  const ru = lang === "ru";
  const barePath = barePathOf(usePortalPath());
  const current = currentRealm(barePath);
  const currentId = current?.realm.id ?? null;
  const [open, setOpen] = useState<OpenMenu | null>(null);
  // The menu that is fading out after a close or a switch (its exit animation, wide screens only).
  const [leaving, setLeaving] = useState<{ path: string; realm: string; swap?: boolean } | null>(null);
  const openMenu = open?.path === path ? open : null;
  const openRealm = openMenu?.realm ?? null;
  const leavingRealm = leaving?.path === path && leaving.realm !== openRealm ? leaving.realm : null;
  const root = useRef<HTMLElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const exitTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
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
    if (list.current && wide()) settle(list.current, { direction: null, duration: ATLAS_DURATION_FAST });
  }, [game]);
  // The menus whose icons and pictures are drawn: each on its first hover, focus or opening,
  // so the first opening renders one menu, not all of them.
  const [warmed, setWarmed] = useState<ReadonlySet<string>>(() => new Set());
  const warm = (realm: string | null | undefined) => {
    if (realm) setWarmed(previous => previous.has(realm) ? previous : new Set(previous).add(realm));
  };

  const later = (action: () => void, delay: number) => {
    clearTimeout(timer.current);
    timer.current = setTimeout(action, delay);
  };
  const show = (realm: string, by: OpenMenu["by"]) => {
    clearTimeout(timer.current);
    warm(realm);
    const from = openRealm !== realm && wide() && !lessMotion() ? openRealm : null;
    // A switch resizes the frame from the old menu's height (a read of the clean layout, before any write).
    swapFrom.current = from ? document.getElementById(`${id}-${from}`)?.offsetHeight ?? 0 : 0;
    leave(from, true);
    setOpen(previous => ({ path, realm, by, fresh: !(previous && previous.path === path) }));
  };
  /** The menu that fades out (a close, or a switch that hands its frame to the next one). */
  function leave(realm: string | null, swap?: boolean) {
    setLeaving(realm ? { path, realm, swap } : null);
    clearTimeout(exitTimer.current);
    if (realm) exitTimer.current = setTimeout(() => setLeaving(null), EXIT_MS);
  }
  const close = () => {
    clearTimeout(timer.current);
    if (openRealm && wide() && !lessMotion()) leave(openRealm);
    setOpen(null);
  };

  useEffect(() => {
    // Crossing into the wide bar drops the sheet's unfolded section (it would open as a dropdown).
    const query = window.matchMedia(WIDE);
    const change = () => { if (query.matches) setOpen(null); };
    query.addEventListener("change", change);
    return () => { clearTimeout(timer.current); clearTimeout(exitTimer.current); query.removeEventListener("change", change); };
  }, []);

  // Idle time draws the menus' icons and pictures ahead, one menu per idle slice, so the
  // first opening only shows a menu (rendering one at the press was a 60–130 ms task on a slow CPU).
  const realmIds = realms.map(realm => realm.id).join(" ");
  useEffect(() => {
    // On touch layouts only the active section is visible when the sheet opens.
    // Leave the other menus as server links until a tap, focus or hover requests them.
    if (!window.requestIdleCallback || !wide()) return;
    return warmWhenIdle(realmIds.split(" ").map(realm => () => startTransition(() => warm(realm))));
  }, [realmIds]);

  // An open menu or sheet stands above the cookie notice: the bar's own flag (a :has() over
  // the bar restyled all of it on every opening).
  const menuShown = Boolean(openRealm || leavingRealm);
  // (Below 1180 px the sheet carries its own flag; the section it holds unfolded is no dropdown.)
  useEffect(() => { root.current?.closest("header")?.toggleAttribute("data-menu-open", menuShown && wide()); }, [menuShown]);

  // One stable handler for every menu link, so the memoised menus stay still while the bar's state changes.
  const latest = useRef({ close, onNavigate });
  useLayoutEffect(() => { latest.current = { close, onNavigate }; });
  const navigate = useCallback((event: MouseEvent<HTMLAnchorElement>) => {
    latest.current.close();
    latest.current.onNavigate(event);
  }, []);

  // The sheet opens on the reader's section, unfolded (a plain section has nothing to unfold). It is
  // unfolded while the sheet is still closed and unseen, so the tap only shows the sheet; after a
  // close the sheet goes back to it.
  const currentHasMenu = Boolean(current && !isSingle(current.realm, lang, picks) && realms.includes(current.realm));
  useEffect(() => {
    if (wide() || sheetState === "closing") return;
    if ((rows || sheetState === "open") && currentId && currentHasMenu) {
      warm(currentId);
      setOpen(previous => previous?.path === path && previous.realm === currentId && sheetState === "open" ? previous : { path, realm: currentId, by: "press", fresh: true });
    }
    else if (sheetState === "closed") setOpen(null);
  }, [sheetState, rows, currentId, currentHasMenu, path]);

  useEffect(() => {
    if (!openRealm) return;
    const outside = (event: globalThis.PointerEvent) => {
      if (wide() && event.target instanceof Node && !root.current?.contains(event.target)) setOpen(null);
    };
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, [openRealm]);

  // The frame of a switch grows or shrinks from the old menu's height to the new one's: a scale of
  // its own layer (FLIP). The new height is read once the menu is in the document, the read that
  // lays it out for the coming frame anyway.
  const swapFrom = useRef(0);
  useLayoutEffect(() => {
    const before = swapFrom.current;
    swapFrom.current = 0;
    if (!before || !openRealm) return;
    const panel = document.getElementById(`${id}-${openRealm}`);
    const after = panel?.offsetHeight;
    if (!after || Math.abs(before - after) < 2 || typeof panel.animate !== "function") return;
    panel.animate([{ scale: `1 ${before / after}` }, { scale: "1 1" }], { duration: 150, easing: "cubic-bezier(.25, .46, .45, .94)", pseudoElement: "::before" });
  }, [openRealm, id]);

  // A menu opened from the keyboard takes focus once it is in the document.
  useLayoutEffect(() => {
    const edge = focusOnOpen.current;
    focusOnOpen.current = null;
    if (!edge || !openRealm) return;
    const items = menuItems(document.getElementById(`${id}-${openRealm}`));
    (edge === "first" ? items[0] : items.at(-1))?.focus();
  }, [openRealm, id]);

  const hover = (realm: string) => ({
    onPointerEnter: (event: PointerEvent) => {
      if (event.pointerType !== "mouse" || !wide()) return;
      warm(realm);
      if (openRealm === realm) clearTimeout(timer.current);
      // With a menu open, a neighbour takes over only when the pointer rests on it.
      else later(() => show(realm, "hover"), openRealm ? SWITCH_DELAY : OPEN_DELAY);
    },
    onPointerLeave: (event: PointerEvent) => {
      if (event.pointerType !== "mouse" || !wide()) return;
      if (!openRealm) clearTimeout(timer.current);
      else if (openMenu?.by === "hover") later(close, CLOSE_DELAY);
    },
  });
  // A plain tab under the pointer lets an open hover menu go after the same grace.
  const plainHover = {
    onPointerEnter: (event: PointerEvent) => {
      if (event.pointerType !== "mouse" || !wide()) return;
      if (!openRealm) clearTimeout(timer.current);
      else if (openMenu?.by === "hover") later(close, CLOSE_DELAY);
    },
  };

  const onKeyDown = (event: KeyboardEvent) => {
    const target = event.target as HTMLElement;
    if (event.key === "Escape") {
      // In the sheet Escape closes the sheet itself (MenuSheet).
      if (!openRealm || !wide()) return;
      event.preventDefault();
      event.stopPropagation();
      const toggle = list.current?.querySelector<HTMLButtonElement>(`[data-realm="${openRealm}"] > button`);
      close();
      toggle?.focus();
      return;
    }
    if (!wide()) return;
    const panel = target.closest<HTMLElement>("[data-menu-panel]");
    if (panel && (event.key === "ArrowDown" || event.key === "ArrowUp" || event.key === "Home" || event.key === "End")) {
      // Up and down walk the open menu: the lead card, its pages, then its quick picks.
      event.preventDefault();
      const items = menuItems(panel);
      items[nextStop(event.key, items.indexOf(target), items.length)]?.focus();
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
      stops[nextStop(event.key, at, stops.length)]?.focus();
    }
  };

  return <nav ref={root} className={styles.tabs} aria-label={ru ? "Основная навигация" : "Main navigation"}
    onBlur={(event: FocusEvent) => { if (openRealm && wide() && !event.currentTarget.contains(event.relatedTarget)) close(); }}
    onFocus={(event: FocusEvent) => {
      const owner = (event.target as HTMLElement).closest<HTMLElement>("li[data-realm]")?.dataset.realm;
      warm(owner);
      // Focus moving on to another tab lets an open menu go (Tab out of its last link).
      if (!openRealm || !wide()) return;
      if (owner !== openRealm) close();
    }}
    onKeyDown={onKeyDown}>
    <ul ref={list}>
      {realms.map(realm => {
        const isOpen = openRealm === realm.id;
        const isLeaving = leavingRealm === realm.id;
        const isCurrent = currentId === realm.id;
        const label = realm.label[lang];
        if (isSingle(realm, lang, picks)) return <li key={realm.id} data-realm={realm.id} data-single data-current={isCurrent || undefined} {...plainHover}>
          <Link href={p(lang, realm.hub)} prefetch={false} className={styles.tab} data-shown={shown === realm.id || undefined}
            onClick={event => { if (plainClick(event)) choose(realm.id); navigate(event); }}
            aria-current={barePath === realm.hub ? "page" : isCurrent ? "true" : undefined}>
            {rows && <RealmIcon id={realm.id} size={19} />}<span className={styles.tabLabel}>{label}</span>
          </Link>
        </li>;
        return <li key={realm.id} data-realm={realm.id} data-open={isOpen || undefined} data-current={isCurrent || undefined} {...hover(realm.id)}>
          <button type="button" className={styles.tab} data-shown={shown === realm.id || undefined} aria-expanded={isOpen} aria-controls={`${id}-${realm.id}`}
            aria-current={isCurrent ? "true" : undefined}
            onClick={event => {
              // A click on a menu the hover has just opened pins it instead of closing it again.
              if (isOpen && openMenu?.by === "hover" && event.detail > 0) setOpen({ ...openMenu, by: "press" });
              else if (isOpen) close();
              else show(realm.id, "press");
            }}>
            {rows && <RealmIcon id={realm.id} size={19} />}<span className={styles.tabLabel}>{label}</span>
            <ChevronDown className={styles.chevron} size={14} strokeWidth={2} aria-hidden="true" />
          </button>
          <div id={`${id}-${realm.id}`} className={styles.panel} data-menu-panel hidden={!(isOpen || isLeaving)}
            onClick={event => { if (plainClick(event) && (event.target as Element).closest("a[href]")) choose(realm.id); }}
            data-swap-out={(isLeaving && leaving?.swap) || undefined}
            data-state={isOpen ? "open" : "closed"} data-enter={(isOpen && openMenu?.fresh) || undefined}
            inert={(!isOpen && isLeaving) || undefined}>
            <RealmMenu realm={realm} picks={picks} lang={lang} barePath={barePath} art={isOpen || warmed.has(realm.id)} onNavigate={navigate} />
          </div>
        </li>;
      })}
    </ul>
  </nav>;
});
