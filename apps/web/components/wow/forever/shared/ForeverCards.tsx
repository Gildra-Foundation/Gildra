import type { CSSProperties, ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { AtlasFillGrid } from "@gildra/atlas-ui/AtlasFillGrid";
import styles from "./forever.module.css";

const tone = (value?: string) => (value ? { "--forever-tone": value } as CSSProperties : undefined);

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

/** One row: a sign (a section glyph) or a game icon, a name, one quiet line. */
export function ForeverRow({ href, sign, icon, title, note, aside }: {
  href: string;
  /** Interface sign before the name. */
  sign?: ReactNode;
  /** Game icon (URL) instead of `sign`. */
  icon?: string;
  title: ReactNode;
  note?: ReactNode;
  /** Right edge: a number the player compares, or nothing (an arrow is drawn). */
  aside?: ReactNode;
}) {
  return <Link className={styles.row} href={href} prefetch={false}>
    {icon ? <span className={styles.sign} data-icon="" aria-hidden="true"><Image src={icon} alt="" width={36} height={36} unoptimized loading="lazy" /></span>
      : sign ? <span className={styles.sign} aria-hidden="true">{sign}</span> : null}
    <span className={styles.rowText}><strong>{title}</strong>{note ? <span>{note}</span> : null}</span>
    <span className={styles.rowAside}>{aside ?? <ArrowRight aria-hidden="true" />}</span>
  </Link>;
}

/* ---------- Class tiles ---------- */

/** A roster in one line (classes): `count` is how many stand in a row on a wide screen; a tablet shows two rows, a phone three in a row. */
export function ForeverCrests({ children, label, count = 9, className }: { children: ReactNode; label: string; count?: number; className?: string }) {
  return <nav aria-label={label} className={className}>
    <ul className={styles.crests} style={{ "--forever-count": count, "--forever-half": Math.ceil(count / 2) } as CSSProperties}>{children}</ul>
  </nav>;
}

/** One tile: the game icon over the name in the class colour. */
export function ForeverCrest({ href, icon, label, color, current = false }: {
  href: string; icon: string; label: string;
  /** Class colour (lib/atlas/dataPalette). */
  color?: string;
  /** The open page of the roster (a class page lists every class, its own lit). */
  current?: boolean;
}) {
  return <li style={tone(color)}>
    <Link className={styles.crest} href={href} prefetch={false} aria-current={current ? "page" : undefined}>
      {/* An icon of the game's icon host is served as is; a local crest goes through the optimizer. */}
      <Image src={icon} alt="" width={40} height={40} loading="lazy" decoding="async" unoptimized={/^https?:/.test(icon)} />
      <span>{label}</span>
    </Link>
  </li>;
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
