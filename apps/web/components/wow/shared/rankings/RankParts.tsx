import Image from "next/image";
import { AtlasGlide } from "@gildra/atlas-ui/AtlasGlide";
import Link from "next/link";
import type { ComponentProps, CSSProperties, ReactNode } from "react";
import { AtlasTable, type AtlasColumn } from "@/components/atlas";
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
      {label ? <span className={styles.srOnly} lang={spec.lang}>{label}</span> : null}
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

/** A thin bar under or beside a number; the number itself is always printed. */
export function Meter({ value, max, color }: { value: number; max: number; color?: string }) {
  return <span className={styles.meter} aria-hidden="true"><span style={{ inlineSize: `${Math.max(0, Math.min(100, (value / Math.max(max, 1e-9)) * 100)).toFixed(1)}%`, "--meter-color": color } as CSSProperties} /></span>;
}

/** Number with its bar: the bar grows with the cell. */
export function MeterValue({ children, ...meter }: { value: number; max: number; color?: string; children: ReactNode }) {
  return <span className={styles.meterValue}><b>{children}</b><Meter {...meter} /></span>;
}

/** ▲ / ▼ with the size of the change; `hint` says over what period (title and screen readers). */
export function Change({ value, locale, digits = 0, hint }: { value: number | null | undefined; locale: "en" | "ru"; digits?: number; hint: string }) {
  if (value === null || value === undefined) return null;
  const rounded = Number(value.toFixed(digits));
  const tone = rounded > 0 ? "up" : rounded < 0 ? "down" : "flat";
  const size = Math.abs(rounded).toLocaleString(locale, { maximumFractionDigits: digits });
  return (
    <span className={styles.change} data-tone={tone} title={hint}>
      <span aria-hidden="true">{tone === "flat" ? "±0" : `${tone === "up" ? "▲" : "▼"} ${size}`}</span>
      <span className={styles.srOnly}>{tone === "flat" ? "±0" : `${tone === "up" ? "+" : "−"}${size}`} {hint}</span>
    </span>
  );
}

/** Tiny server-rendered line of a series; null breaks it. */
export function Sparkline({ values, label, color, width = 96, height = 26, zero = false }: { values: Array<number | null>; label: string; color?: string; width?: number; height?: number; zero?: boolean }) {
  const known = values.filter((value): value is number => value !== null);
  if (known.length < 2) return null;
  const low = zero ? 0 : Math.min(...known);
  const high = Math.max(...known, low + 1e-9);
  const x = (index: number) => 2 + (index / (values.length - 1)) * (width - 5);
  const y = (value: number) => 3 + (1 - (value - low) / (high - low)) * (height - 6);
  const runs: string[][] = [[]];
  values.forEach((value, index) => {
    if (value === null) runs.push([]);
    else runs[runs.length - 1].push(`${x(index).toFixed(1)},${y(value).toFixed(1)}`);
  });
  const end = values[values.length - 1];
  return (
    <svg className={styles.spark} style={face(color)} width={width} height={height} viewBox={`0 0 ${width} ${height}`} role="img" aria-label={label}>
      {runs.filter((run) => run.length > 1).map((run, index) => <polyline key={index} points={run.join(" ")} />)}
      {end !== null ? <circle cx={x(values.length - 1)} cy={y(end)} r="2.2" /> : null}
    </svg>
  );
}

/** One choice out of a few that lives in the URL: plain links, the chosen one marked. */
export function LinkSegment({ label, items }: { label: string; items: Array<{ key: string; label: string; title?: string; href: string; current: boolean }> }) {
  return (
    <AtlasGlide className={styles.segment} aria-label={label}>
      {items.map((item) => <Link key={item.key} href={item.href} prefetch={false} scroll={false} title={item.title} aria-label={item.title} aria-current={item.current ? "true" : undefined}>{item.label}</Link>)}
    </AtlasGlide>
  );
}

/** Filters of a table in one row: the segment, then the form. */
export const FilterRow = ({ children }: { children: ReactNode }) => <div className={styles.filterRow}>{children}</div>;

export const rankingsStyles = {
  panel: styles.panel, panelTitle: styles.panelTitle, rows: styles.rows, row: styles.row, link: styles.link,
  srOnly: styles.srOnly, note: styles.note, key: styles.key, strong: styles.strong, muted: styles.muted,
} as const;
