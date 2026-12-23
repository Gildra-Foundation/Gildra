import type { ElementType, ReactNode } from "react";
import clsx from "clsx";
import styles from "./AtlasPanel.module.css";

export type AtlasPanelProps = {
  children: ReactNode;
  /** `raised` is lighter, `highlight` marks the chosen one. */
  tone?: "default" | "raised" | "highlight";
  /** `none` for a table or a picture that reaches the edges. */
  padding?: "none" | "sm" | "md" | "lg";
  /** Element to render: `section`, `form`, `li`. */
  as?: ElementType;
  className?: string;
  id?: string;
  /** `id` of the heading that names the panel. */
  "aria-labelledby"?: string;
};

/** A flat surface for a form or a summary. Tables, cards and sections have what they need already; never a panel in a panel. */
export function AtlasPanel({ children, tone = "default", padding = "md", as: Element = "div", className, ...rest }: AtlasPanelProps) {
  return <Element className={clsx(styles.panel, tone !== "default" && styles[tone], styles[`pad-${padding}`], className)} {...rest}>{children}</Element>;
}
