import type { ReactNode } from "react";
import clsx from "clsx";
import { AtlasBreadcrumbs, type AtlasCrumb } from "./AtlasBreadcrumbs";
import { AtlasEmblem } from "./AtlasEmblem";
import { AtlasStats, type AtlasStat } from "./AtlasStats";
import styles from "./AtlasHero.module.css";

export type AtlasHeroProps = {
  title: ReactNode;
  /** Small line above the title. */
  eyebrow?: ReactNode;
  /** One or two sentences that say what the page is for. */
  lede?: ReactNode;
  /** Identity image left of the title (a spec icon, a portrait). Decorative glyphs are not used. */
  emblem?: ReactNode;
  stats?: AtlasStat[];
  statsLabel?: string;
  breadcrumbs?: AtlasCrumb[];
  breadcrumbsLabel?: string;
  /** Buttons under the lede. */
  actions?: ReactNode;
  /** Small controls on the right of the breadcrumbs row (e.g. AtlasLocaleSwitch). */
  toolbar?: ReactNode;
  /** Replaces the stats column (e.g. a sign-in card). */
  aside?: ReactNode;
  /** @deprecated No effect: one square emblem. Removed when its last caller is. */
  emblemShape?: string;
  /** "open" (default) sits directly on the page; "panel" frames it in a box. */
  variant?: "panel" | "open";
  /** "center" only for a short service page (404, sign-in). */
  align?: "start" | "center";
  titleId?: string;
  /** A loading state's stand-in for the heading: drawn like the title, but not a heading (the page that replaces it brings the one <h1>). */
  placeholder?: boolean;
  /** "h2" only for a page shown inside another page: an example, a preview. */
  as?: "h1" | "h2";
  className?: string;
};

/** Page heading of every atlas route: emblem, eyebrow, title, lede, counters. */
export function AtlasHero({ title, eyebrow, lede, emblem, stats, statsLabel, breadcrumbs, breadcrumbsLabel = "Breadcrumbs", actions, toolbar, aside, variant = "open", align = "start", titleId, placeholder = false, as: Heading = "h1", className }: AtlasHeroProps) {
  const side = aside ?? (stats?.length ? <AtlasStats items={stats} label={statsLabel} className={styles.stats} /> : null);
  return (
    <header className={clsx(styles.hero, styles[variant], align === "center" && styles.center, className)} data-placeholder={placeholder ? "" : undefined}>
      {breadcrumbs?.length || toolbar ? (
        <div className={styles.topRow}>
          {breadcrumbs?.length ? <AtlasBreadcrumbs items={breadcrumbs} label={breadcrumbsLabel} structuredData={!placeholder} /> : <span />}
          {toolbar ? <div className={styles.toolbar}>{toolbar}</div> : null}
        </div>
      ) : null}
      <div className={clsx(styles.body, emblem ? styles.withEmblem : null, side ? styles.withSide : null)}>
        {emblem ? <AtlasEmblem className={styles.emblem}>{emblem}</AtlasEmblem> : null}
        <div className={styles.copy}>
          {eyebrow ? <p className={styles.eyebrow}>{eyebrow}</p> : null}
          {placeholder ? <p className={styles.title}>{title}</p> : <Heading id={titleId} className={styles.title}>{title}</Heading>}
          {lede ? <p className={styles.lede}>{lede}</p> : null}
          {actions ? <div className={styles.actions}>{actions}</div> : null}
        </div>
        {side ? <div className={styles.side}>{side}</div> : null}
      </div>
    </header>
  );
}
