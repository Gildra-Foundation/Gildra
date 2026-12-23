import type { CSSProperties, ReactNode } from "react";
import { AtlasHidden } from "./AtlasHidden";
import styles from "./AtlasMeter.module.css";

type Bar = {
  /** The length of the bar. */
  value: number;
  /** The value of a full bar. */
  max: number;
  /** Colour of the bar: a class, a tier. */
  color?: string;
};
const tint = (color: string | undefined) => ({ "--meter-color": color }) as CSSProperties;

/** A thin bar under a number of a table. Print the number too: screen readers do not see the bar. */
export function AtlasMeter({ value, max, color }: Bar) {
  const share = Math.max(0, Math.min(100, (value / Math.max(max, 1e-9)) * 100));
  return <span className={styles.meter} aria-hidden="true"><span style={{ inlineSize: `${share.toFixed(1)}%`, ...tint(color) }} /></span>;
}

/** A number with its bar under it, for a column to compare at a glance. */
export function AtlasMeterValue({ children, ...bar }: Bar & {
  /** The number as it is read: "3,412". */
  children: ReactNode;
}) {
  return <span className={styles.value}><b>{children}</b><AtlasMeter {...bar} /></span>;
}

/** ▲ or ▼ with the size of a change: a place in a ranking, a price since yesterday. */
export function AtlasChange({ value, locale, digits = 0, hint }: {
  /** Above zero is up and green; null prints nothing. */
  value: number | null | undefined;
  locale: "en" | "ru";
  /** Digits after the point. */
  digits?: number;
  /** Over what period, for the title and screen readers: "since last week". */
  hint: string;
}) {
  if (value === null || value === undefined) return null;
  const rounded = Number(value.toFixed(digits));
  const tone = rounded > 0 ? "up" : rounded < 0 ? "down" : "flat";
  const size = Math.abs(rounded).toLocaleString(locale, { maximumFractionDigits: digits });
  return (
    <span className={styles.change} data-tone={tone} title={hint}>
      <span aria-hidden="true">{tone === "flat" ? "±0" : `${tone === "up" ? "▲" : "▼"} ${size}`}</span>
      <AtlasHidden>{tone === "flat" ? "±0" : `${tone === "up" ? "+" : "−"}${size}`} {hint}</AtlasHidden>
    </span>
  );
}

/** The line of a series in one cell of a table: weeks of a rating, days of a price. Shows the shape, not the numbers. */
export function AtlasSparkline({ values, label, color, width = 96, height = 26, zero = false }: {
  /** From the oldest to the newest; null leaves a gap. */
  values: Array<number | null>;
  label: string;
  color?: string;
  /** Width of the drawing, px. */
  width?: number;
  /** Height of the drawing, px. */
  height?: number;
  /** Starts the scale at zero, not at the lowest value. */
  zero?: boolean;
}) {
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
    <svg className={styles.spark} style={tint(color)} width={width} height={height} viewBox={`0 0 ${width} ${height}`} role="img" aria-label={label}>
      {runs.filter((run) => run.length > 1).map((run, index) => <polyline key={index} points={run.join(" ")} />)}
      {end !== null ? <circle cx={x(values.length - 1)} cy={y(end)} r="2.2" /> : null}
    </svg>
  );
}
