import type { CSSProperties, ReactNode } from "react";
import clsx from "clsx";
import styles from "./AtlasWorkbench.module.css";

/**
 * The layout of a tool: its controls in a rail, the answer beside them, both on the first screen.
 * The rail stays in view while the answer scrolls; under 1100 px it stands above the answer.
 */
export function AtlasWorkbench({ rail, children, side = "start", width = 340, sticky = true, className }: {
  /** Filters, pickers, a summary: what the player changes. */
  rail: ReactNode;
  /** The table, the list, the board: what the player reads. */
  children: ReactNode;
  side?: "start" | "end";
  /** Width of the rail on a wide screen, px. */
  width?: number;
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
