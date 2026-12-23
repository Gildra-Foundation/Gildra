import type { ReactNode } from "react";
import { AtlasMotionToggle } from "./AtlasMotionToggle";
import styles from "./AtlasFooter.module.css";

// Every page ends with exactly one: data-site-footer, apps/web/scripts/qa-footer-coverage.mjs.
/** The footer of a site: links, then the brand, the controls and the legal line. `AtlasFrameShell` draws it from its `footer`; use it alone on a page outside the frame. */
export function AtlasFrameFooter({ locale, brand, description, legal, links, language, motion }: {
  locale: "en" | "ru";
  /** The legal line: rights, trademarks. */
  legal: ReactNode;
  /** The links, loose or in groups. */
  links: ReactNode;
  /** The logo or the name of the site. */
  brand?: ReactNode;
  /** One sentence about the site. */
  description?: ReactNode;
  /** The switch of languages. */
  language?: ReactNode;
  /** Replaces the "less motion" switch. */
  motion?: ReactNode;
}) {
  return <footer className={styles.legal} data-text-links data-site-footer>
    <div className={styles.inner}>
      <nav aria-label={locale === "ru" ? "Навигация в подвале" : "Footer navigation"} className={styles.legalNav}>{links}</nav>
      <div className={styles.legalMeta}>
        {brand}
        {description ? <p>{description}</p> : null}
        <div className={styles.legalControls}>{language}{motion ?? <AtlasMotionToggle locale={locale} />}</div>
        <p className={styles.legalNotice}>{legal}</p>
      </div>
    </div>
  </footer>;
}

