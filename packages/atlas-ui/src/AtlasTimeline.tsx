import type { ReactNode } from "react";
import clsx from "clsx";
import styles from "./AtlasTimeline.module.css";

export type AtlasTimelineEntry = {
  /** Anchor of the entry. */
  id: string;
  /** The date, or a short name. */
  title: ReactNode;
  children: ReactNode;
};

/** Dated entries, newest first: the changes of a class, the history of a season. The dates stand in a column of their own and stay in sight while their entry is read. */
export function AtlasTimeline({ entries, headingLevel = 2, className }: {
  /** What happened, newest first. */
  entries: readonly AtlasTimelineEntry[];
  /** Level of the dates as headings; 3 inside a titled section. */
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
