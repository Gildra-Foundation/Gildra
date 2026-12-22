import type { ComponentProps, ReactNode } from "react";
import { FOREVER_KIT } from "../foreverKit";
import { MaterialPlaque } from "@/components/classic/material/MaterialPlaque";
import styles from "./forever.module.css";

/** The painted Forever plaque around live HTML; panels are never nested. */
export function ForeverPanel({ className, ...plaque }: Omit<ComponentProps<typeof MaterialPlaque>, "kit">) {
  return <MaterialPlaque className={className ? `${styles.surface} ${className}` : styles.surface} kit={FOREVER_KIT} {...plaque} />;
}

/** The blocks of one section one under another with the section's step. */
export function ForeverStack({ children }: { children: ReactNode }) {
  return <div className={styles.stack}>{children}</div>;
}
