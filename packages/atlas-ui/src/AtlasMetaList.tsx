import type { ReactNode } from "react";
import clsx from "clsx";
import styles from "./AtlasMetaList.module.css";

export type AtlasMetaItem = { label: ReactNode; value: ReactNode; icon?: ReactNode };

/** Facts about one thing as label and value: zone, timer, reward. Two to four numbers in a heading are `AtlasStats`. */
export function AtlasMetaList({ items, columns = 3, className }: {
  items: AtlasMetaItem[];
  /** Facts in a row of a wide screen; a tablet has two at most, a phone one. */
  columns?: 1 | 2 | 3 | 4;
  className?: string;
}) {
  return (
    <dl className={clsx(styles.list, styles[`cols-${columns}`], className)}>
      {items.map((item, index) => (
        <div key={index} className={styles.item}>
          {item.icon ? <span className={styles.icon} aria-hidden="true">{item.icon}</span> : null}
          <dt className={styles.label}>{item.label}</dt>
          <dd className={styles.value}>{item.value}</dd>
        </div>
      ))}
    </dl>
  );
}
