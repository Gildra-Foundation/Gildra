import type { ReactNode } from "react";
import styles from "./guideValue.module.css";

/** Move the whole measurement to the next line before wrapping inside it. */
export function GuideValue({ children }: { children: ReactNode }) {
  return <bdi className={styles.value}>{children}</bdi>;
}
