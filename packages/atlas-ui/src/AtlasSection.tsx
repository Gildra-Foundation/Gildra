import type { ReactNode } from "react";
import clsx from "clsx";
import hidden from "./AtlasHidden.module.css";
import styles from "./AtlasSection.module.css";

export type AtlasSectionProps = {
  children: ReactNode;
  /** The name of the block; without it the section has no heading. */
  title?: ReactNode;
  /** Keeps the heading for the outline and screen readers only: the block names itself, such as a map. */
  titleHidden?: boolean;
  /** A small line above the title. */
  eyebrow?: ReactNode;
  /** A quiet sentence under the title, only for what the title does not say. */
  description?: ReactNode;
  /** At the end of the heading: a link, a filter of this block. */
  aside?: ReactNode;
  /** Anchor of the section; the heading gets `id` with "-title". */
  id?: string;
  /** Level of the heading; the `h1` is in `AtlasHero`. */
  level?: 2 | 3 | 4;
  className?: string;
};

/** A titled block of a page: a table, a list, a chapter. Short ones share a row in `AtlasSplit`. */
export function AtlasSection({ children, title, titleHidden, eyebrow, description, aside, id, level = 2, className }: AtlasSectionProps) {
  const Heading = `h${level}` as const;
  const headingId = id ? `${id}-title` : undefined;
  const hasHeader = Boolean(title || eyebrow || aside);
  return (
    <section id={id} className={clsx(styles.section, className)} aria-labelledby={title ? headingId : undefined} data-atlas-section>
      {hasHeader ? (
        <div className={titleHidden && !aside ? hidden.hidden : styles.header}>
          <div className={styles.headingCopy}>
            {eyebrow ? <p className={styles.eyebrow}>{eyebrow}</p> : null}
            {title ? <Heading id={headingId} className={clsx(styles.title, level > 2 && styles.titleSmall)}>{title}</Heading> : null}
            {description ? <p className={styles.description}>{description}</p> : null}
          </div>
          {aside ? <div className={styles.aside}>{aside}</div> : null}
        </div>
      ) : null}
      {children}
    </section>
  );
}
