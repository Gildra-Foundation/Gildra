import { Children, type CSSProperties, type ReactNode } from "react";
import clsx from "clsx";
import styles from "./AtlasSplit.module.css";

/**
 * Short sections side by side instead of one under another with an empty right half.
 * `weights` are the shares of the row (default: equal); a narrow page stacks the sections.
 */
export function AtlasSplit({ children, weights, className }: { children: ReactNode; weights?: readonly number[]; className?: string }) {
  const items = Children.toArray(children);
  const columns = items.map((_, index) => `minmax(0, ${weights?.[index] ?? 1}fr)`).join(" ");
  return <div className={clsx(styles.split, className)} style={{ "--split-columns": columns } as CSSProperties}>{items}</div>;
}
