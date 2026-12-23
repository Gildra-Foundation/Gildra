import type { CSSProperties, ReactNode } from "react";
import clsx from "clsx";
import styles from "./AtlasCompare.module.css";

/** Two builds, items or players side by side: bars grow from the middle, the better number is bright. For three and more take `AtlasTable`. */
export function AtlasCompare({ label, sides, rows, className }: {
  label: string;
  /** The two names above the columns, with their colours. */
  sides: readonly [{ name: ReactNode; color?: string }, { name: ReactNode; color?: string }];
  /** What is compared, both numbers and how to write them. */
  rows: ReadonlyArray<{
    label: string;
    values: readonly [number, number];
    /** How a number is written: 184 as "184k". */
    format?: (value: number) => string;
    /** The smaller number wins: time, deaths. */
    lower?: boolean;
  }>;
  className?: string;
}) {
  return (
    <table className={clsx(styles.compare, className)} aria-label={label} style={{ "--left": sides[0].color, "--right": sides[1].color } as CSSProperties}>
      <thead><tr><th scope="col">{sides[0].name}</th><td /><th scope="col">{sides[1].name}</th></tr></thead>
      <tbody>
        {rows.map(({ label: name, values, format = String, lower }) => {
          const top = Math.max(...values, 1e-9);
          const best = values[0] === values[1] ? -1 : (values[0] > values[1]) !== Boolean(lower) ? 0 : 1;
          const cell = (side: 0 | 1) => <td data-best={best === side || undefined}><b>{format(values[side])}</b><span style={{ inlineSize: `${((Math.max(0, values[side]) / top) * 100).toFixed(1)}%` }} /></td>;
          return <tr key={name}>{cell(0)}<th scope="row">{name}</th>{cell(1)}</tr>;
        })}
      </tbody>
    </table>
  );
}
