import type { CSSProperties, ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { AtlasFillGrid } from "@gildra/atlas-ui/AtlasFillGrid";
import { ForeverPanel } from "./ForeverPanel";
import styles from "./forever.module.css";

const tone = (value?: string) => (value ? { "--forever-tone": value } as CSSProperties : undefined);

/* ---------- Picture cards ---------- */

/** A row of picture cards (the talent trees of a class); on a phone each card is a dense line with a thumbnail. */
export function ForeverArtGrid({ children, label, min = 220, className }: { children: ReactNode; label?: string; min?: number; className?: string }) {
  return <ul className={className ? `${styles.artGrid} ${className}` : styles.artGrid} aria-label={label} style={{ "--forever-min": `${min}px` } as CSSProperties}>{children}</ul>;
}

/** A picture, a name and one line under it; the whole card is the link. */
export function ForeverArtCard({ href, art, artPosition, icon, title, note, badge, ratio, sizes = "(max-width: 700px) 112px, (max-width: 1200px) 33vw, 400px" }: {
  href: string;
  /** Picture under public/ (decor: the title names the card). */
  art: string;
  artPosition?: string;
  /** A game icon in front of the title (a talent tree, a profession). */
  icon?: string;
  title: ReactNode;
  note?: ReactNode;
  /** A value the player compares (a level range), in front of the note. */
  badge?: ReactNode;
  /** CSS aspect-ratio of the picture (default 16 / 9). */
  ratio?: string;
  sizes?: string;
}) {
  return <li style={ratio ? { "--forever-ratio": ratio } as CSSProperties : undefined}>
    <Link className={styles.artCard} href={href} prefetch={false}>
      <span className={styles.artWindow} aria-hidden="true"><Image src={art} alt="" fill sizes={sizes} loading="lazy" style={{ objectPosition: artPosition }} /></span>
      <span className={styles.artBody} data-icon={icon ? "" : undefined}>
        {/* eslint-disable-next-line @next/next/no-img-element -- a small game icon from the icon host, served as is */}
        {icon ? <img className={styles.artIcon} src={icon} alt="" width={40} height={40} loading="lazy" decoding="async" /> : null}
        <strong className={styles.artTitle}>{title}</strong>
        {badge || note ? <span className={styles.artNote}>{badge}{badge && note ? " · " : null}{note}</span> : null}
      </span>
    </Link>
  </li>;
}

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

/** Lines of a list inside a <ForeverPanel>: records, bosses, recipes. */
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

/* ---------- Feature ---------- */

/** A large entry: the title link, one sentence and quick links to the pages behind it. */
export function ForeverFeature({ href, title, text, links, linksLabel }: {
  href: string;
  /** Kept for callers that still name a picture; the block is text only. */
  art?: string;
  title: ReactNode;
  text?: ReactNode;
  links?: readonly { href: string; label: string }[];
  linksLabel?: string;
}) {
  return <ForeverPanel as="article" title={<Link href={href} prefetch={false}>{title}</Link>} headingLevel={3}>
    {text ? <p>{text}</p> : null}
    {links?.length ? <nav aria-label={linksLabel}><ul className={styles.chips}>{links.map(link => <li key={link.href}><Link className={styles.chip} href={link.href} prefetch={false}>{link.label}</Link></li>)}</ul></nav> : null}
  </ForeverPanel>;
}
