import type { CSSProperties, ReactNode } from "react";
import clsx from "clsx";
import styles from "./AtlasGrid.module.css";

/** A plain grid for a number of cards you control. When the number changes with the data, take `AtlasFillGrid`: this one can leave its last row half empty. */
export function AtlasGrid({ children, min = 280, gap = "md", fit = false, className, as: Element = "div" }: {
  children: ReactNode;
  /** The narrowest a column may get, px. */
  min?: number;
  /** 8 or 12 px between the cards. */
  gap?: "sm" | "md";
  /** Stretches a short row over the whole width. */
  fit?: boolean;
  className?: string;
  /** `ul` or `ol` when the children are `li`. */
  as?: "div" | "ul" | "ol";
}) {
  return <Element className={clsx(styles.grid, styles[gap], fit && styles.fit, className)} style={{ "--atlas-grid-min": `${min}px` } as CSSProperties}>{children}</Element>;
}
