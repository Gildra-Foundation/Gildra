import type { ElementType, ReactNode } from "react";
import clsx from "clsx";
import styles from "./AtlasPanel.module.css";

export type AtlasPanelProps = {
  children: ReactNode;
  /** default — flat panel; raised — lighter inner block; highlight — the picked one. */
  tone?: "default" | "raised" | "highlight";
  padding?: "none" | "sm" | "md" | "lg";
  as?: ElementType;
  className?: string;
  id?: string;
  "aria-labelledby"?: string;
};

/** The flat surface of a content block. Never nest a panel in a panel. */
export function AtlasPanel({ children, tone = "default", padding = "md", as: Element = "div", className, ...rest }: AtlasPanelProps) {
  return <Element className={clsx(styles.panel, tone !== "default" && styles[tone], styles[`pad-${padding}`], className)} {...rest}>{children}</Element>;
}
