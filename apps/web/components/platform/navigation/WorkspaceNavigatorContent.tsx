"use client";
import { useRef } from "react";
import Link from "next/link";
import { Search } from "lucide-react";
import { p, type Lang } from "@/lib/i18n-paths";
import { SiteSearch } from "@/components/platform/search/SiteSearch";
import { OPEN_SITE_SEARCH } from "@/components/platform/search/siteSearchIndex";
import { LocaleSwitch } from "@/components/platform/locale/LocaleSwitch";
import { GildraCrest } from "@/components/brand/GildraCrest";
// Before the menu: the bar's stylesheet, which comes with it, must follow the strip's.
import { WowVersionStrip } from "./WowVersionStrip";
import { BarAccount, MenuButton, MenuSheet } from "./MenuSheet";
import { barePathOf } from "./navigationMap";
import type { NavigationPicks } from "./navigationPicks";
import { useToolbarPath } from "./toolbarPath";
import { useMenuSheet } from "./useMenuSheet";
import { useScrolledFlag } from "./useScrolledFlag";
import styles from "./atlasToolbar.module.css";

/** The command bar: brand, game versions, search, language and account on top; the sections below (or in the sheet). */
export function WorkspaceNavigatorContent({ picks }: { picks: NavigationPicks }) {
  const livePath = useToolbarPath();
  const ru = /^\/ru(?:\/|$)/.test(livePath);
  const lang: Lang = ru ? "ru" : "en";
  const bar = useRef<HTMLElement>(null);
  useScrolledFlag(bar);
  const { sheet, sheetRef, triggerRef } = useMenuSheet(livePath, bar);
  const home = ru ? "WowArcana — главная" : "WowArcana — home";

  return <header ref={bar} className={styles.toolbar} data-atlas-scope data-toolbar-path={livePath}>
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
        aria-current={barePathOf(livePath) === "/" ? "page" : undefined} aria-label={home}>
        <GildraCrest height={32} className={styles.sigil} eager /><span>WOWARCANA</span>
      </Link>
      <span className={styles.divider} aria-hidden="true" />
      <div className={styles.versions}><WowVersionStrip /></div>
      <div className={styles.search}><SiteSearch lang={lang} /></div>
      <div className={styles.end}>
        <span className={styles.localeSlot}><LocaleSwitch path={livePath} lang={lang} /></span>
        <span className={styles.accountSlot}><BarAccount lang={lang} /></span>
        <MenuButton sheet={sheet} triggerRef={triggerRef} lang={lang} />
      </div>
    </div>
    <MenuSheet sheet={sheet} sheetRef={sheetRef} path={livePath} lang={lang} picks={picks} />
    {/* The compact bar's crest and search (wide screens, brand row scrolled away): pointer
        shortcuts only — the brand link and the search field above stay the keyboard's stops. */}
    <div className={styles.compact} aria-hidden="true">
      <Link href={p(lang, "/")} prefetch={false} tabIndex={-1} className={styles.compactCrest} aria-label={home}>
        <GildraCrest height={26} className={styles.sigil} />
      </Link>
      <button type="button" tabIndex={-1} className={styles.compactSearch} aria-label={ru ? "Поиск" : "Search"}
        onClick={() => window.dispatchEvent(new CustomEvent(OPEN_SITE_SEARCH))}>
        <Search size={17} strokeWidth={1.9} />
      </button>
    </div>
  </header>;
}
