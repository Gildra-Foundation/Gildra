import type { CSSProperties, ReactNode } from "react";
import clsx from "clsx";
import styles from "./AtlasWorkbench.module.css";

/** The layout of a tool: controls in a rail, the answer beside them, both on the first screen. Under 1100 px the rail stands above the answer. */
export function AtlasWorkbench({ rail, children, side = "start", width = 340, sticky = true, className }: {
  /** Filters, pickers, a summary: what the player changes. */
  rail: ReactNode;
  /** The table, the list, the board: what the player reads. */
  children: ReactNode;
  /** The side of the rail. */
  side?: "start" | "end";
  /** Width of the rail on a wide screen, px. */
  width?: number;
  /** The rail stays in sight while the answer scrolls. */
  sticky?: boolean;
  className?: string;
}) {
  return (
    <div className={clsx(styles.workbench, className)} data-side={side} style={{ "--rail-width": `${width}px` } as CSSProperties}>
      <div className={styles.rail} data-sticky={sticky || undefined}>{rail}</div>
      <div className={styles.main}>{children}</div>
    </div>
  );
}
