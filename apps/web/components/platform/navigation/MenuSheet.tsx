"use client";
import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type MouseEvent, type ReactNode, type RefObject } from "react";
import Link from "next/link";
import { Menu, Search, X } from "lucide-react";
import { p, type Lang } from "@/lib/i18n-paths";
import { LocaleSwitch } from "@/components/platform/locale/LocaleSwitch";
import { OPEN_SITE_SEARCH } from "@/components/platform/search/siteSearchIndex";
import { barePathOf, currentRealm, linksFor, realmsFor, type NavigationLink } from "./navigationMap";
import { pageGlyphs } from "./SiteGlyphs";
import { WowVersionStrip } from "./WowVersionStrip";
import { WIDE } from "./barMode";
import styles from "./atlasToolbar.module.css";

type CloseWatcherLike = { onclose: (() => void) | null; destroy: () => void };
type CloseWatcherWindow = Window & { CloseWatcher?: new () => CloseWatcherLike };

/** The visible focusable controls inside an element, in order. */
const focusables = (host: Element | null) => [...(host?.querySelectorAll<HTMLElement>("a[href], button:not([disabled]), input, [tabindex]:not([tabindex='-1'])") ?? [])]
  .filter(element => element.getClientRects().length > 0 && getComputedStyle(element).visibility !== "hidden");

/**
 * Below 1180 px: every page of the site in one sheet under the bar, so any tool
 * is two taps away. Search and the game versions on top, then the sections with
 * all their pages open, the account and the language at the foot. The sheet is
 * drawn on the first reach for its button. While it is open the page under it
 * holds still, focus stays in the bar and the sheet, and Escape (or the system
 * back gesture, where the browser has CloseWatcher) closes it.
 */
export function useMenuSheet(path: string, bar: RefObject<HTMLElement | null>) {
  const [openOn, setOpenOn] = useState<string | null>(null);
  const open = openOn === path;
  const sheet = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const id = useId();

  const close = useCallback((focusTrigger = false) => {
    setOpenOn(null);
    if (focusTrigger) trigger.current?.focus();
  }, []);
  const toggle = () => setOpenOn(open ? null : path);

  useLayoutEffect(() => {
    const header = bar.current;
    header?.toggleAttribute("data-sheet-open", open);
    if (!open || !header) return;
    const host = sheet.current;
    // The sheet starts at the bar's lower edge.
    const place = () => header.style.setProperty("--sheet-top", `${Math.max(0, Math.round(header.getBoundingClientRect().bottom))}px`);
    place();
    host?.focus({ preventScroll: true });
    // The page under the sheet stays put: the sheet contains its own scroll
    // (overscroll-behavior) and a drag anywhere else is held. No overflow lock
    // on <html>: that relaid the whole page out on the tap.
    const hold = (event: Event) => {
      if (!host || !(event.target instanceof Node) || !host.contains(event.target) || host.scrollHeight <= host.clientHeight) event.preventDefault();
    };
    const outside = (event: globalThis.PointerEvent) => {
      if (event.target instanceof Node && !header.contains(event.target)) close();
    };
    const resize = () => { if (window.matchMedia(WIDE).matches) close(); else place(); };
    // Escape anywhere closes it; Tab and Shift+Tab stay inside the bar and the sheet.
    const keys = (event: globalThis.KeyboardEvent) => {
      if (event.key === "Escape") { event.preventDefault(); close(true); return; }
      if (event.key !== "Tab") return;
      const stops = focusables(header);
      if (!stops.length) return;
      const at = stops.indexOf(document.activeElement as HTMLElement);
      if (event.shiftKey && at === 0) { event.preventDefault(); stops.at(-1)?.focus(); }
      else if (!event.shiftKey && at === stops.length - 1) { event.preventDefault(); stops[0]?.focus(); }
    };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("touchmove", hold, { passive: false });
    document.addEventListener("wheel", hold, { passive: false });
    document.addEventListener("keydown", keys);
    window.addEventListener("resize", resize);
    // The system back gesture closes the sheet, not the page (Chromium's CloseWatcher; elsewhere Escape).
    const Watcher = (window as CloseWatcherWindow).CloseWatcher;
    let watcher: CloseWatcherLike | null = null;
    try { watcher = Watcher ? new Watcher() : null; } catch { watcher = null; }
    if (watcher) watcher.onclose = () => close(true);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("touchmove", hold);
      document.removeEventListener("wheel", hold);
      document.removeEventListener("keydown", keys);
      window.removeEventListener("resize", resize);
      watcher?.destroy();
    };
  }, [open, close, bar]);

  return { id, open, toggle, close, sheet, trigger };
}
type Sheet = ReturnType<typeof useMenuSheet>;

export function MenuButton({ menu, lang }: { menu: Sheet; lang: Lang }) {
  const words = lang === "ru" ? ["Открыть меню", "Закрыть меню"] : ["Open menu", "Close menu"];
  const Icon = menu.open ? X : Menu;
  return <button ref={menu.trigger} type="button" className={styles.menuButton} aria-controls={menu.id} aria-expanded={menu.open}
    aria-label={words[menu.open ? 1 : 0]} onClick={menu.toggle}><Icon size={22} aria-hidden="true" /></button>;
}

export function MenuSheet({ menu, path, lang, account }: { menu: Sheet; path: string; lang: Lang; account: ReactNode }) {
  const ru = lang === "ru";
  const barePath = barePathOf(path);
  const current = currentRealm(barePath)?.href;
  // A link closes the sheet (a modified click opens a tab and leaves it open).
  const navigate = (event: MouseEvent<HTMLAnchorElement>) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
    menu.close();
  };
  const row = (link: NavigationLink) => {
    const Icon = pageGlyphs[link.icon];
    return <li key={link.href}>
      <Link href={p(lang, link.href)} prefetch={false} className={styles.sheetLink} onClick={navigate}
        aria-current={barePath === link.href ? "page" : current === link.href ? "true" : undefined}>
        <Icon size={20} className={styles.pageIcon} /><span>{link.label[lang]}</span>
      </Link>
    </li>;
  };
  const sections = realmsFor(lang, barePath).map(realm => ({ realm, links: linksFor(realm, lang) }));
  // Sections of one page stand together without a heading of their own.
  const single = sections.filter(section => section.links.length === 1).flatMap(section => section.links);
  return <div ref={menu.sheet} id={menu.id} className={styles.sheet} tabIndex={-1} hidden={!menu.open} data-sheet>
    {menu.open && <>
      <button type="button" className={styles.sheetSearch}
        onClick={() => { menu.close(); window.dispatchEvent(new CustomEvent(OPEN_SITE_SEARCH)); }}>
        <Search size={18} aria-hidden="true" /><span>{ru ? "Поиск по сайту" : "Search the site"}</span>
      </button>
      <WowVersionStrip variant="sheet" />
      <nav aria-label={ru ? "Все разделы" : "All sections"} className={styles.sheetNav}>
        <ul>{single.map(row)}</ul>
        {sections.filter(section => section.links.length > 1).map(({ realm, links }) => <section key={realm.id} aria-label={realm.label[lang]}>
          <p className={styles.caption}>{realm.label[lang]}</p>
          <ul>{links.map(row)}</ul>
        </section>)}
      </nav>
      <div className={styles.sheetFoot}>{account}<LocaleSwitch path={path} lang={lang} /></div>
    </>}
  </div>;
}
