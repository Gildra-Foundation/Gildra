import type { ReactNode } from "react";
import clsx from "clsx";
import styles from "./AtlasStats.module.css";

export type AtlasStat = { value: ReactNode; label: ReactNode };

/** A row of numbers a player uses (timer, item level, rating): the value over its name. */
export function AtlasStats({ items, className, label }: { items: AtlasStat[]; className?: string; label?: string }) {
  if (!items.length) return null;
  return (
    <dl className={clsx(styles.stats, className)} aria-label={label}>
      {items.map((item, index) => <div key={index} className={styles.stat}><dt>{item.label}</dt><dd>{item.value}</dd></div>)}
    </dl>
  );
}
