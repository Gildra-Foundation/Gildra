import { Gem } from "lucide-react";
import type { CSSProperties, ReactNode } from "react";
import Link from "next/link";
import { ResilientImage } from "@/components/media/ResilientImage";
import { itemQualityColors } from "@/lib/atlas/dataPalette";
import { CatalogGlyph } from "@/components/database/CatalogGlyph";
import styles from "./catalogRecordRow.module.css";

type CatalogRecordRowProps = {
  href: string;
  name: string;
  /** Record type, before the facts; left out when the whole list has one type. */
  typeLabel?: ReactNode;
  iconUrl?: string | null;
  /** Sprite symbol of the record type, shown muted while the catalog icon is missing. */
  iconSymbol?: string;
  /** Blizzard item quality (0–7): tints the name and the icon edge (data colour). */
  quality?: number;
  description?: string;
  /** Short facts in one line ("Item level 40", "Fire", "ID 100290"). */
  meta?: ReactNode[];
  wrapMeta?: boolean;
  /** Small action at the end of the row (tooltip preview). */
  action?: ReactNode;
  /** Record id for the hover tooltip (LibraryHoverPreview around the list). */
  previewId?: string;
  /** Analytics hook for the name link (read by CatalogBehavior). */
  track?: { event: string; props: Record<string, string | number> };
};

/** Quality of a record as the data variables of its row. */
export function qualityStyle(quality?: number): CSSProperties | undefined {
  const colour = quality !== undefined ? itemQualityColors[quality as keyof typeof itemQualityColors] : undefined;
  return colour ? { "--record-quality": colour.frame, "--record-quality-text": colour.text } as CSSProperties : undefined;
}

/** The game icon of a record, its edge in the quality colour; the type's glyph while the icon is missing. */
export function RecordIcon({ url, symbol = "#ic-gem", size = 36 }: { url?: string | null; symbol?: string; size?: number }) {
  return (
    <span className={styles.icon} style={{ "--record-icon": `${size}px` } as CSSProperties} aria-hidden="true">
      <ResilientImage src={url} alt="" width={size} height={size} loading="lazy" fallback={<CatalogGlyph symbol={symbol} className={styles.glyph} />} />
    </span>
  );
}

/** A list of records: two rows side by side where there is room for both. */
export function CatalogRecordList({ children, label }: { children: ReactNode; label?: string }) {
  return <div className={styles.lists}><ul className={styles.list} aria-label={label}>{children}</ul></div>;
}

/** The visible quality label also names the gem for assistive technology. */
export function recordName(name: string) {
  const rank = / · ((?:Качество|Quality) [1-9])$/.exec(name);
  if (!rank) return name;
  return <>{name.slice(0, rank.index)} <span className={styles.rank}><Gem aria-hidden="true" size="0.9em" /> {rank[1]}</span></>;
}

/** One catalog record in one compact row: icon, name (the whole row is the link), one line of what it is. */
export function CatalogRecordRow({ href, name, typeLabel, iconUrl, iconSymbol, quality, description, meta = [], wrapMeta, action, previewId, track }: CatalogRecordRowProps) {
  const facts = [typeLabel, ...meta, description].filter((entry) => entry !== null && entry !== undefined && entry !== "");
  const number = meta.find(fact => typeof fact === "string" && /^ID \d+$/.test(fact));
  const colour = qualityStyle(quality);
  return (
    <li className={styles.row} data-hover-preview={previewId} data-hover-icon={previewId ? iconUrl || undefined : undefined} data-quality={colour ? quality : undefined} style={colour}>
      <RecordIcon url={iconUrl} symbol={iconSymbol} />
      <div className={styles.body}>
        <Link href={href} prefetch={false} className={styles.link} aria-label={number ? `${name} · ${number}` : undefined} data-track={track?.event} data-track-props={track ? JSON.stringify(track.props) : undefined}>{recordName(name)}</Link>
        {facts.length ? <p className={styles.meta} data-wrap={wrapMeta || undefined}>{facts.map((fact, index) => <span key={index}>{index ? "\u00a0· " : null}{fact}</span>)}</p> : null}
      </div>
      {action ? <div className={styles.action}>{action}</div> : null}
    </li>
  );
}
