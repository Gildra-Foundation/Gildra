import Link from "next/link";
import type { ReactNode } from "react";
import clsx from "clsx";
import styles from "./AtlasRelatedLinks.module.css";

export type AtlasRelatedLink = { href: string; label: string; icon?: ReactNode };

/**
 * A compact row of links to the pages next to this one (a spec's talents, leaderboard and tier lists;
 * a profession's auction prices). No heading: the labels say where they lead.
 */
export function AtlasRelatedLinks({ label, links, className }: { label: string; links: readonly AtlasRelatedLink[]; className?: string }) {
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
