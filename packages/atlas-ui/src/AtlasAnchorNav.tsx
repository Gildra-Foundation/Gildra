import type { ReactNode } from "react";
import clsx from "clsx";
import { AtlasAnchorSpy } from "./AtlasAnchorSpy";
import styles from "./AtlasAnchorNav.module.css";

export type AtlasAnchor = {
  /** `#id` of the section. */
  href: string;
  label: ReactNode;
  /** A quiet number after the name. */
  count?: ReactNode;
};

/** Links to the sections of a long page. The strip stays under the header and marks the section being read; on a phone it scrolls sideways. */
export function AtlasAnchorNav({ items, label, className }: {
  /** The sections in the order of the page. */
  items: AtlasAnchor[];
  label: string;
  className?: string;
}) {
  return (
    <nav className={clsx(styles.nav, className)} aria-label={label}>
      <ul>
        {items.map((item) => (
          <li key={item.href}>
            <a href={item.href}>
              <span>{item.label}</span>
              {item.count !== undefined ? <b>{item.count}</b> : null}
            </a>
          </li>
        ))}
      </ul>
      <AtlasAnchorSpy />
    </nav>
  );
}
