import type { ReactNode } from "react";
import clsx from "clsx";
import { AtlasBreadcrumbs, type AtlasCrumb } from "@gildra/atlas-ui/AtlasBreadcrumbs";
import styles from "./AtlasHero.module.css";

type Props = {
  title: ReactNode;
  /** Small line above the title. */
  eyebrow?: ReactNode;
  lede?: ReactNode;
  breadcrumbs?: AtlasCrumb[];
  breadcrumbsLabel?: string;
  /** Buttons or counters under the lede. */
  actions?: ReactNode;
  /** The column beside the promise (the week's leaders of the home page). */
  aside?: ReactNode;
  className?: string;
};

/** Heading of a classic page, set on its painting. */
export function AtlasHero({ title, eyebrow, lede, breadcrumbs, breadcrumbsLabel = "Breadcrumbs", actions, aside, className }: Props) {
  return (
    <header className={clsx(styles.hero, styles.open, className)}>
      {breadcrumbs?.length ? <div className={styles.topRow}><AtlasBreadcrumbs items={breadcrumbs} label={breadcrumbsLabel} className={styles.trail} /></div> : null}
      <div className={clsx(styles.body, aside ? styles.withSide : null)}>
        <div className={styles.copy}>
          {eyebrow ? <p className={styles.eyebrow}>{eyebrow}</p> : null}
          <h1 className={styles.title}>{title}</h1>
          {lede ? <p className={styles.lede}>{lede}</p> : null}
          {actions ? <div className={styles.actions}>{actions}</div> : null}
        </div>
        {aside ? <div className={styles.side}>{aside}</div> : null}
      </div>
    </header>
  );
}
