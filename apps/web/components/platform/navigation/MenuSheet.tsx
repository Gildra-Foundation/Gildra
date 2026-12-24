import type { RefObject } from "react";
import { Menu, Search, UserRound, X } from "lucide-react";
import type { Lang } from "@/lib/i18n-paths";
import { AccountChip } from "@/components/auth/AccountChip";
import { LocaleSwitch } from "@/components/platform/locale/LocaleSwitch";
import { OPEN_SITE_SEARCH } from "@/components/platform/search/siteSearchIndex";
import type { NavigationPicks } from "./navigationPicks";
import { RealmNav } from "./RealmNav";
import type { Sheet } from "./useMenuSheet";
import { WowVersionStrip } from "./WowVersionStrip";
import styles from "./atlasToolbar.module.css";

/** Real account state (GET /api/auth/status): "Sign in" or the Battle.net name. */
export function BarAccount({ lang, reuse = false }: { lang: Lang; reuse?: boolean }) {
  return <AccountChip lang={lang} className={styles.account} avatarClassName={styles.accountAvatar}
    labelClassName={styles.accountLabel} avatarContent={<UserRound size={15} strokeWidth={2} />} initial reuse={reuse} />;
}

export function MenuButton({ sheet, triggerRef, lang }: { sheet: Sheet; triggerRef: RefObject<HTMLButtonElement | null>; lang: Lang }) {
  const ru = lang === "ru";
  return <button ref={triggerRef} type="button" className={styles.menuButton} aria-controls={sheet.id} aria-expanded={sheet.open}
    aria-label={ru ? (sheet.open ? "Закрыть меню" : "Открыть меню") : (sheet.open ? "Close menu" : "Open menu")}
    onPointerDown={sheet.prepare} onFocus={sheet.prepare} onClick={sheet.toggle}>
    <Menu className={styles.menuIcon} data-icon="open" size={20} aria-hidden="true" />
    <X className={styles.menuIcon} data-icon="close" size={20} aria-hidden="true" />
  </button>;
}

/** On wide screens the sheet is only the tab row's frame (display: contents); below, the sheet itself. */
export function MenuSheet({ sheet, sheetRef, path, lang, picks }: { sheet: Sheet; sheetRef: RefObject<HTMLDivElement | null>; path: string; lang: Lang; picks: NavigationPicks }) {
  const ru = lang === "ru";
  return <>
    {/* The scrim beside the tablet drawer; a tap on it closes the sheet. */}
    <div className={styles.scrim} data-state={sheet.state} aria-hidden="true" onClick={() => sheet.close()} />
    <div ref={sheetRef} id={sheet.id} className={styles.sheet} data-sheet data-state={sheet.state}>
      <div className={styles.sheetScroll} data-sheet-scroll>
        {sheet.built && <div className={styles.sheetHead}>
          <button type="button" className={styles.sheetSearch} data-sheet-first
            onClick={() => { sheet.close(); window.dispatchEvent(new CustomEvent(OPEN_SITE_SEARCH)); }}>
            <Search size={18} strokeWidth={1.9} aria-hidden="true" /><span>{ru ? "Поиск" : "Search"}</span>
          </button>
          <WowVersionStrip variant="sheet" />
        </div>}
        <RealmNav path={path} lang={lang} picks={picks} rows={sheet.built} sheetState={sheet.state} onNavigate={sheet.navigate} />
        {sheet.built && <div className={styles.sheetFoot}>
          <BarAccount lang={lang} reuse />
          <LocaleSwitch path={path} lang={lang} />
        </div>}
      </div>
    </div>
  </>;
}
