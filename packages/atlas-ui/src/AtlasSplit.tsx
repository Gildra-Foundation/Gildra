import { Children, type CSSProperties, type ReactNode } from "react";
import clsx from "clsx";
import styles from "./AtlasSplit.module.css";

/** Two or three short sections side by side instead of one under another with an empty right half. Under 1100 px they stand one under another. */
export function AtlasSplit({ children, weights, className }: {
  /** The sections, usually `AtlasSection`. */
  children: ReactNode;
  /** Shares of the row, `[3, 2]`; equal unless given. */
  weights?: readonly number[];
  className?: string;
}) {
  const items = Children.toArray(children);
  const columns = items.map((_, index) => `minmax(0, ${weights?.[index] ?? 1}fr)`).join(" ");
  return <div className={clsx(styles.split, className)} style={{ "--split-columns": columns } as CSSProperties}>{items}</div>;
}
