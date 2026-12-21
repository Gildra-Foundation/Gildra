"use client";
import { useEffect, useRef, type RefObject } from "react";
import Link from "next/link";
import { Search, UserRound } from "lucide-react";
import { p, type Lang } from "@/lib/i18n-paths";
import { SiteSearch } from "@/components/platform/search/SiteSearch";
import { OPEN_SITE_SEARCH } from "@/components/platform/search/siteSearchIndex";
import { LocaleSwitch } from "@/components/platform/locale/LocaleSwitch";
import { AccountChip } from "@/components/auth/AccountChip";
import { GildraCrest } from "@/components/brand/GildraCrest";
import { MenuButton, MenuSheet, useMenuSheet } from "./MenuSheet";
import { RealmTabs } from "./RealmTabs";
import { WowVersionStrip } from "./WowVersionStrip";
import { barePathOf } from "./navigationMap";
import type { NavigationPicks } from "./navigationPicks";
import { useToolbarPath } from "./toolbarPath";
import styles from "./atlasToolbar.module.css";

/** Real account state (GET /api/auth/status): "Sign in" or the Battle.net name. */
function Account({ lang, reuse = false }: { lang: Lang; reuse?: boolean }) {
  return <AccountChip lang={lang} className={styles.account} avatarClassName={styles.accountAvatar}
    labelClassName={styles.accountLabel} avatarContent={<UserRound size={16} />} initial reuse={reuse} />;
}

/** The brand row's height: past it the sticky bar is the tab row alone. */
const BRAND_ROW = 56;

/**
 * On wide screens the brand row scrolls away and the tab row, now the whole bar,
 * takes the crest and a search button. The flag is written on the element: a
 * React state re-rendered the whole bar on the frame it changed.
 */
function useCompactFlag(bar: RefObject<HTMLElement | null>) {
  useEffect(() => {
    let compact: boolean | null = null;
    const read = () => {
      const next = window.scrollY >= BRAND_ROW;
      if (next !== compact) bar.current?.toggleAttribute("data-compact", compact = next);
    };
    read();
    window.addEventListener("scroll", read, { passive: true });
    return () => window.removeEventListener("scroll", read);
  }, [bar]);
}

/** The command bar: brand, game versions, search, language and account on top; the sections below (or in the sheet). */
export function WorkspaceNavigatorContent({ picks }: { picks: NavigationPicks }) {
  const path = useToolbarPath();
  const ru = /^\/ru(?:\/|$)/.test(path);
  const lang: Lang = ru ? "ru" : "en";
  const bar = useRef<HTMLElement>(null);
  useCompactFlag(bar);
  const menu = useMenuSheet(path, bar);
  const home = ru ? "WowArcana — главная" : "WowArcana — home";

  return <header ref={bar} className={styles.toolbar} data-atlas-scope data-toolbar-path={path}>
    <a className={styles.skip} href="#atlas-content" onClick={event => {
      const content = document.getElementById("atlas-content");
      if (!content) return;
      // Own this in-page jump: route interception must not leave keyboard focus in the header.
      event.preventDefault();
      window.history.replaceState(window.history.state, "", "#atlas-content");
      content.focus({ preventScroll: true });
      content.scrollIntoView({ block: "start", behavior: "instant" });
    }}>{ru ? "К содержанию" : "Skip to content"}</a>
    <div className={styles.top}>
      <Link href={p(lang, "/")} prefetch={false} className={styles.brand}
        aria-current={barePathOf(path) === "/" ? "page" : undefined} aria-label={home}>
        <GildraCrest height={32} className={styles.sigil} eager /><span>WOWARCANA</span>
      </Link>
      <div className={styles.versions}><WowVersionStrip /></div>
      <div className={styles.search}><SiteSearch lang={lang} /></div>
      <div className={styles.end}>
        <span className={styles.localeSlot}><LocaleSwitch path={path} lang={lang} /></span>
        <span className={styles.accountSlot}><Account lang={lang} /></span>
        <MenuButton menu={menu} lang={lang} />
      </div>
    </div>
    <RealmTabs path={path} lang={lang} picks={picks} />
    <MenuSheet menu={menu} path={path} lang={lang} account={<Account lang={lang} reuse />} />
    {/* The compact bar's crest and search (wide screens, brand row scrolled away): pointer
        shortcuts only — the brand link and the search field above stay the keyboard's stops. */}
    <div className={styles.compact} aria-hidden="true">
      <Link href={p(lang, "/")} prefetch={false} tabIndex={-1} className={styles.compactCrest} aria-label={home}>
        <GildraCrest height={26} className={styles.sigil} />
      </Link>
      <button type="button" tabIndex={-1} className={styles.compactSearch} aria-label={ru ? "Поиск" : "Search"}
        onClick={() => window.dispatchEvent(new CustomEvent(OPEN_SITE_SEARCH))}>
        <Search size={17} />
      </button>
    </div>
  </header>;
}
