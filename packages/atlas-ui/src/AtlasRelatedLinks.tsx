import Link from "next/link";
import type { ReactNode } from "react";
import clsx from "clsx";
import styles from "./AtlasRelatedLinks.module.css";

export type AtlasRelatedLink = { href: string; label: string; icon?: ReactNode };

/** The last row of a page: links to its neighbours, such as the talents and the gear of a class. No heading above it: the labels say where they lead. */
export function AtlasRelatedLinks({ label, links, className }: {
  label: string;
  /** Two to six neighbours; an empty list draws nothing. */
  links: readonly AtlasRelatedLink[];
  className?: string;
}) {
  if (!links.length) return null;
  return (
    <nav aria-label={label} className={clsx(styles.row, className)}>
      <ul className={styles.list}>
        {links.map((link) => (
          <li key={link.href}>
            <Link className={styles.link} href={link.href} prefetch={false}>{link.icon}<span>{link.label}</span></Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
