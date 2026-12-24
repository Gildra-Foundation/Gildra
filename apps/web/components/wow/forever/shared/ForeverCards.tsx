import type { ReactNode } from "react";
import Link from "next/link";
import { AtlasFillGrid } from "@gildra/atlas-ui/AtlasFillGrid";
import { foreverCards } from "./cardParts";
import styles from "./forever.module.css";

const { Row, Crests, Crest } = foreverCards({ classes: styles, rowIcon: 36, crestIcon: 40 });
export { Row as ForeverRow, Crests as ForeverCrests, Crest as ForeverCrest };

/** The blocks of one section (a panel, a grid, rows) one under another with the section's step. */
export function ForeverStack({ children, gap = "normal", className }: { children: ReactNode; gap?: "normal" | "wide"; className?: string }) {
  return <div className={className ? `${styles.stack} ${className}` : styles.stack} data-gap={gap === "wide" ? "wide" : undefined}>{children}</div>;
}

/** The section's quiet text link: a secondary way («Show all», «Talents»). */
export const foreverLink = styles.link;

/* ---------- Rows ---------- */

/** Links on one line each (tools, records), up to `columns` in a row; the last row is never half empty. */
export function ForeverRows({ children, label, columns = 3, min = 250, className }: { children: ReactNode; label?: string; columns?: 2 | 3 | 4; min?: number; className?: string }) {
  return <AtlasFillGrid as="ul" min={min} max={columns} label={label} className={className}>{children}</AtlasFillGrid>;
}

/* ---------- List rows ---------- */

/** Lines of a list inside a panel: records, bosses, recipes. */
export function ForeverList({ children, label, className }: { children: ReactNode; label?: string; className?: string }) {
  return <ul className={className ? `${styles.list} ${className}` : styles.list} aria-label={label}>{children}</ul>;
}

/** One line: an icon (a <ForeverIcon>), the name with one quiet line, values on the right. A link when `href` is given. */
export function ForeverListRow({ href, icon, title, note, values }: { href?: string; icon?: ReactNode; title: ReactNode; note?: ReactNode; values?: ReactNode }) {
  const body = <>
    {icon}
    <span className={styles.listText}><strong>{title}</strong>{note ? <span>{note}</span> : null}</span>
    {values ? <span className={styles.listValues}>{values}</span> : null}
  </>;
  const marks = { className: styles.listRow, "data-icon": icon ? "" : undefined };
  return <li>{href ? <Link {...marks} href={href} prefetch={false}>{body}</Link> : <div {...marks}>{body}</div>}</li>;
}
