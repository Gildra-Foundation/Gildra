import { Children, type CSSProperties, type ReactNode } from "react";
import clsx from "clsx";
import { fillRows } from "./fillRows";
import styles from "./AtlasFillGrid.module.css";

/** Container widths (px) at which the grid may take another number of columns; the CSS has the same steps. */
const STEPS = [0, 340, 520, 640, 760, 1000, 1240, 1440] as const;
const GAPS = { sm: 8, md: 12, lg: 24 } as const;

/**
 * Cards of equal weight, any number of them: every row reaches the right edge, so 13 cards become 3 · 3 · 3 · 2 · 2.
 * Cards of one row are equally tall.
 */
export function AtlasFillGrid({ children, min = 280, max, gap = "md", as: Element = "div", className, label }: {
  children: ReactNode;
  /** The narrowest a card may get, px: it decides how many stand in a row. */
  min?: number;
  /** The most cards in a row. */
  max?: number;
  /** 8, 12 or 24 px between the cards. */
  gap?: keyof typeof GAPS;
  /** `ul` or `ol` when the cards are a list; each card becomes an `li`. */
  as?: "div" | "ul" | "ol";
  className?: string;
  /** Name for screen readers when no heading stands above. */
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
