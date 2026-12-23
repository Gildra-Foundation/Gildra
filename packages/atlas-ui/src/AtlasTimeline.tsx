import type { ReactNode } from "react";
import clsx from "clsx";
import styles from "./AtlasTimeline.module.css";

export type AtlasTimelineEntry = { id: string; title: ReactNode; children: ReactNode };

/** Dated entries: the date in a narrow column, what happened across the rest of the row (two columns when wide). */
export function AtlasTimeline({ entries, headingLevel = 2, className }: {
  /** What happened, newest first; `id` is the anchor of the entry. */
  entries: readonly AtlasTimelineEntry[];
  /** Level of the entry titles; 3 inside a titled section. */
  headingLevel?: 2 | 3 | 4;
  className?: string;
}) {
  const Heading = `h${headingLevel}` as const;
  return (
    <ol className={clsx(styles.timeline, className)}>
      {entries.map((entry) => (
        <li key={entry.id} id={entry.id} className={styles.entry}>
          <Heading className={styles.title}>{entry.title}</Heading>
          <div className={styles.body}>{entry.children}</div>
        </li>
      ))}
    </ol>
  );
}
