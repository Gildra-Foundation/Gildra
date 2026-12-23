import type { ReactNode } from "react";
import clsx from "clsx";
import { AtlasBreadcrumbs, type AtlasCrumb } from "./AtlasBreadcrumbs";
import { AtlasEmblem } from "./AtlasEmblem";
import { AtlasStats, type AtlasStat } from "./AtlasStats";
import styles from "./AtlasHero.module.css";

export type AtlasHeroProps = {
  /** The name of the page: its only `h1`. */
  title: ReactNode;
  /** Small line above the title. */
  eyebrow?: ReactNode;
  /** One line, only when the title does not say what the page is for. */
  lede?: ReactNode;
  /** A real picture of the thing beside its name: a spec icon, a portrait. A phone leaves it out. */
  emblem?: ReactNode;
  /** Two to four numbers a player compares, on the right. */
  stats?: AtlasStat[];
  /** Name of the numbers for screen readers. */
  statsLabel?: string;
  /** The way back, from the outermost page to this one. */
  breadcrumbs?: AtlasCrumb[];
  /** Name of the trail for screen readers. */
  breadcrumbsLabel?: string;
  /** Buttons under the lede. */
  actions?: ReactNode;
  /** Small controls at the end of the line of breadcrumbs: share, language. */
  toolbar?: ReactNode;
  /** A control or a card on the right, instead of `stats`. */
  aside?: ReactNode;
  /** @deprecated No effect: one square emblem. Removed when its last caller is. */
  emblemShape?: string;
  /** `panel` puts the heading in a box. */
  variant?: "panel" | "open";
  /** `center` only for a short service page: 404, sign-in. */
  align?: "start" | "center";
  /** `id` of the heading, for `aria-labelledby`. */
  titleId?: string;
  /** For a loading page: drawn like the title but not a heading, because the page that replaces it brings the `h1`. */
  placeholder?: boolean;
  /** `h2` only for a page shown inside another page: an example, a preview. */
  as?: "h1" | "h2";
  className?: string;
};

/** The heading of a page, once at its top: the way back, the name, one line, actions, up to four numbers. */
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
