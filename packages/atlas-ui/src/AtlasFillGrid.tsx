import { Children, type CSSProperties, type ReactNode } from "react";
import clsx from "clsx";
import styles from "./AtlasFillGrid.module.css";

/** Container widths (px) at which the grid may take another number of columns; the CSS has the same steps. */
const STEPS = [0, 340, 520, 640, 760, 1000, 1240, 1440] as const;
const GAPS = { sm: 8, md: 12, lg: 24 } as const;

/**
 * How many cards stand in each card's row: `count` cards over the fewest rows that keep every card at least
 * `min` wide, shared out evenly — 13 cards in three columns are 3 · 3 · 3 · 2 · 2, never 3 · 3 · 3 · 3 · 1.
 */
export function fillRows(count: number, width: number, min: number, gap: number, max = Infinity): number[] {
  if (count <= 0) return [];
  const columns = Math.max(1, Math.min(count, max, Math.floor((width + gap) / (min + gap))));
  const rows = Math.ceil(count / columns);
  const base = Math.floor(count / rows);
  const longer = count % rows;
  return Array.from({ length: rows }, (_, row) => base + (row < longer ? 1 : 0)).flatMap((size) => Array<number>(size).fill(size));
}

/**
 * A grid without holes: every row reaches the right edge, whatever the number of cards. Use it instead of
 * `AtlasGrid` whenever the last row could stay half empty. `min` is the narrowest a card may get, `max` the
 * most cards in a row. Children are wrapped in cells and stretched to the height of their row.
 */
export function AtlasFillGrid({ children, min = 280, max, gap = "md", as: Element = "div", className, label }: {
  children: ReactNode;
  min?: number;
  max?: number;
  gap?: keyof typeof GAPS;
  as?: "div" | "ul" | "ol";
  className?: string;
  /** Accessible name of a list without a heading. */
  label?: string;
}) {
  const items = Children.toArray(children);
  const Cell = Element === "div" ? "div" : "li";
  const perStep = STEPS.map((width) => fillRows(items.length, width, min, GAPS[gap], max));
  return (
    <div className={clsx(styles.container, className)}>
      <Element className={styles.grid} data-gap={gap} aria-label={label}>
        {items.map((item, index) => (
          <Cell key={index} className={styles.cell} style={Object.fromEntries(perStep.map((rows, step) => [`--fill-${step}`, rows[index]])) as CSSProperties}>{item}</Cell>
        ))}
      </Element>
    </div>
  );
}
