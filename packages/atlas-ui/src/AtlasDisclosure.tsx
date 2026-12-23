import type { ComponentProps, ReactNode } from "react";
import { ChevronDown } from "lucide-react";
import clsx from "clsx";
import styles from "./AtlasDisclosure.module.css";

/** Long secondary detail, folded until the reader asks for it. A native `<details>`: the text stays in the HTML and needs no script. Takes the attributes of `<details>`: `open`, `onToggle`, `data-*`. */
export function AtlasDisclosure({ summary, children, className, ...props }: Omit<ComponentProps<"details">, "children"> & {
  /** The line that is always seen: what is inside. */
  summary: ReactNode;
  children: ReactNode;
}) {
  return (
    <details {...props} className={clsx(styles.disclosure, className)}>
      <summary className={styles.summary}>
        <span>{summary}</span>
        <ChevronDown className={styles.chevron} aria-hidden="true" />
      </summary>
      <div className={styles.body}>{children}</div>
    </details>
  );
}
