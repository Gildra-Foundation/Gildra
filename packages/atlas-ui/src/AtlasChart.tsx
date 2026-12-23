import type { ReactNode } from "react";
import clsx from "clsx";
import styles from "./AtlasChart.module.css";

export type AtlasChartDatum = {
  key: string;
  label: ReactNode;
  /** The length of the bar. */
  value: number;
  /** What is printed instead of the value and its unit. */
  display?: ReactNode;
  /** Makes the row a link. */
  href?: string;
};

/** Bars one under another with their numbers: a share, a ranking. A plain list in HTML, so it needs no script and reads in order. */
export function AtlasChart({ data, label, max, unit, className }: {
  /** The rows, usually the largest first. */
  data: AtlasChartDatum[];
  label: string;
  /** The value of a full bar; the largest one of the rows unless given. */
  max?: number;
  /** Printed after every value: "%". */
  unit?: string;
  className?: string;
}) {
  const top = max ?? Math.max(...data.map((datum) => datum.value), 0);
  return (
    <ol className={clsx(styles.chart, className)} aria-label={label}>
      {data.map((datum) => {
        const share = top > 0 ? Math.max(0, Math.min(1, datum.value / top)) : 0;
        const value = <b className={styles.value}>{datum.display ?? `${datum.value}${unit ? ` ${unit}` : ""}`}</b>;
        const body = <>
          <span className={styles.label}>{datum.label}</span>
          <span className={styles.track} aria-hidden="true"><span className={styles.bar} style={{ inlineSize: `${(share * 100).toFixed(1)}%` }} /></span>
          {value}
        </>;
        return <li key={datum.key} className={styles.row}>{datum.href ? <a className={styles.link} href={datum.href}>{body}</a> : <span className={styles.link}>{body}</span>}</li>;
      })}
    </ol>
  );
}
