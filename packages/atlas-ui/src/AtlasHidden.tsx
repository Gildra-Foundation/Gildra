import type { ElementType, HTMLAttributes } from "react";
import clsx from "clsx";
import styles from "./AtlasHidden.module.css";

/** Words for the screen reader only, where the picture, the colour or the place already says them to the eye. */
export function AtlasHidden({ as: Element = "span", className, ...props }: HTMLAttributes<HTMLElement> & {
  /** Element to render: `h2` for a heading that only the outline needs, `caption` inside a table. */
  as?: ElementType;
}) {
  return <Element {...props} className={clsx(styles.hidden, className)} />;
}
