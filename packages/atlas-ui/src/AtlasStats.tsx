import type { ReactNode } from "react";
import clsx from "clsx";
import styles from "./AtlasStats.module.css";

export type AtlasStat = { value: ReactNode; label: ReactNode };

/** Two to four numbers a player compares: a timer, an item level, a rating. `AtlasHero` draws them from its `stats`. Not for counting what the page holds. */
export function AtlasStats({ items, className, label }: {
  /** The value and its name under it. */
  items: AtlasStat[];
  className?: string;
  label?: string;
}) {
  if (!items.length) return null;
  return (
    <dl className={clsx(styles.stats, className)} aria-label={label}>
      {items.map((item, index) => <div key={index} className={styles.stat}><dt>{item.label}</dt><dd>{item.value}</dd></div>)}
    </dl>
  );
}
