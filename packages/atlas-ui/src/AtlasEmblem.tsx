import type { ReactNode } from "react";
import clsx from "clsx";
import styles from "./AtlasEmblem.module.css";

/** A square holder for the picture of a thing beside its name: a spec icon, a portrait. Hidden from screen readers, so the name must stand next to it. */
export function AtlasEmblem({ children, size = "lg", className }: {
  /** An `<img>` or an icon. */
  children: ReactNode;
  /** 40 px or 64 px. */
  size?: "md" | "lg";
  className?: string;
}) {
  return <span className={clsx(styles.emblem, styles[size], className)} aria-hidden="true">{children}</span>;
}
