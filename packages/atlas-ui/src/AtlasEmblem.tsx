import type { ReactNode } from "react";
import clsx from "clsx";
import styles from "./AtlasEmblem.module.css";

/** Identity picture or icon beside a heading: a spec icon, a portrait. */
export function AtlasEmblem({ children, size = "lg", className }: { children: ReactNode; size?: "md" | "lg"; className?: string }) {
  return <span className={clsx(styles.emblem, styles[size], className)} aria-hidden="true">{children}</span>;
}
