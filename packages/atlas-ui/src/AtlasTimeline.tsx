import type { ReactNode } from "react";
import clsx from "clsx";
import styles from "./AtlasTimeline.module.css";

export type AtlasTimelineEntry = { id: string; title: ReactNode; children: ReactNode };

/** Dated entries: the date in a narrow column, what happened across the rest of the row (two columns when wide). */
export function AtlasTimeline({ entries, className }: { entries: readonly AtlasTimelineEntry[]; className?: string }) {
  return (
    <ol className={clsx(styles.timeline, className)}>
      {entries.map((entry) => (
        <li key={entry.id} id={entry.id} className={styles.entry}>
          <h2 className={styles.title}>{entry.title}</h2>
          <div className={styles.body}>{entry.children}</div>
        </li>
      ))}
    </ol>
  );
}
