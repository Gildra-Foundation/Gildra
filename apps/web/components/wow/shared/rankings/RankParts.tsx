import Image from "next/image";
import { AtlasGlide } from "@gildra/atlas-ui/AtlasGlide";
import Link from "next/link";
import type { ComponentProps, CSSProperties, ReactNode } from "react";
import { type AtlasColumn, AtlasHidden, AtlasTable } from "@/components/atlas";
import { DamageIcon, HealerIcon, TankIcon } from "@gildra/atlas-ui/icons/game";
import styles from "./rankings.module.css";

/** What a row needs to show a specialization: names in the page language, class colour, local icon. */
export type SpecFace = { icon: string | null; color: string; specName: string; className: string; lang?: "en" | "ru" };

export const roleIcons = { tank: TankIcon, healer: HealerIcon, dps: DamageIcon } as const;

const face = (color: string | undefined) => ({ "--class-color": color }) as CSSProperties;

/** Columns that leave the table when its box gets narrow; their numbers move to the `below` line of a cell. */
export const rankColumns = { rank: styles.rankCol, mid: styles.mid, wide: styles.wide, roomy: styles.roomy, extra: styles.extra, fill: styles.fill } as const;

/** The one table of the Mythic+ statistics pages: dense rows, quiet rules, numbers to the right. */
export function RankTable<T>({ className, ...props }: ComponentProps<typeof AtlasTable<T>>) {
  return <AtlasTable<T> {...props} className={`${styles.board} ${className ?? ""}`} />;
}
export type RankColumn<T> = AtlasColumn<T>;

/** Second line of a cell in a narrow table: what the hidden columns said. */
export const Below = ({ children }: { children: ReactNode }) => <span className={styles.below}>{children}</span>;

/** Spec icon with a thin ring in its class colour. With `label` it speaks for itself (rows of icons). */
export function SpecIcon({ spec, size = 28, label }: { spec: Pick<SpecFace, "icon" | "color" | "lang">; size?: number; label?: string }) {
  return (
    <span className={styles.specIcon} style={{ ...face(spec.color), "--size": `${size}px` } as CSSProperties} title={label}>
      {spec.icon ? <Image src={spec.icon} alt="" width={size} height={size} sizes={`${size}px`} /> : null}
      {label ? <AtlasHidden lang={spec.lang}>{label}</AtlasHidden> : null}
    </span>
  );
}

/** Icon, spec name and class; a link when the row leads to the specialization. */
export function SpecMark({ spec, href, size = 28, below }: { spec: SpecFace | undefined | null; href?: string; size?: number; below?: ReactNode }) {
  if (!spec) return null;
  const body = (
    <>
      <SpecIcon spec={spec} size={size} />
      <span className={styles.markText}>
        <span className={styles.markName} lang={spec.lang}>{spec.specName}</span>
        <span className={styles.markSub}><span className={styles.markClass} lang={spec.lang}>{spec.className}</span>{below}</span>
      </span>
    </>
  );
  return href
    ? <Link className={styles.mark} href={href} prefetch={false} style={face(spec.color)}>{body}</Link>
    : <span className={styles.mark} style={face(spec.color)}>{body}</span>;
}

/** The five specializations of a group in role order. */
export function SpecGroup({ specs, size = 28 }: { specs: Array<(SpecFace & { label: string }) | undefined>; size?: number }) {
  return <span className={styles.group}>{specs.map((spec, index) => spec ? <SpecIcon key={index} spec={spec} size={size} label={spec.label} /> : null)}</span>;
}

/** Numbers with a bar, a change or a line: parts of the kit under the names these pages use. */
export { AtlasMeter as Meter, AtlasMeterValue as MeterValue, AtlasChange as Change, AtlasSparkline as Sparkline } from "@gildra/atlas-ui/AtlasMeter";

/** One choice out of a few that lives in the URL: plain links, the chosen one marked. */
export function LinkSegment({ label, items }: { label: string; items: Array<{ key: string; label: string; title?: string; href: string; current: boolean }> }) {
  return (
    <AtlasGlide className={styles.segment} aria-label={label}>
      {items.map((item) => <Link key={item.key} href={item.href} prefetch={false} scroll={false} title={item.title} aria-label={item.title && !item.title.includes(item.label) ? `${item.label}, ${item.title}` : item.title} aria-current={item.current ? "true" : undefined}>{item.label}</Link>)}
    </AtlasGlide>
  );
}

/** Filters of a table in one row: the segment, then the form. */
export const FilterRow = ({ children }: { children: ReactNode }) => <div className={styles.filterRow}>{children}</div>;

export const rankingsStyles = {
  panel: styles.panel, panelTitle: styles.panelTitle, rows: styles.rows, row: styles.row, link: styles.link,
  note: styles.note, key: styles.key, strong: styles.strong, muted: styles.muted,
} as const;
