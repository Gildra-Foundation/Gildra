import type { ReactNode } from "react";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import clsx from "clsx";
import styles from "./AtlasTile.module.css";

/** A link without a picture: a section, a tool, a step. With a picture take `AtlasCard`; a few neighbours at the end of a page are `AtlasRelatedLinks`. */
export function AtlasTile({ href, icon, title, text, index, className }: {
  href: string;
  icon?: ReactNode;
  title: ReactNode;
  /** One quiet line under the title. */
  text?: ReactNode;
  /** The number of an ordered step. */
  index?: ReactNode;
  className?: string;
}) {
  return (
    <Link href={href} className={clsx(styles.tile, className)}>
      {index !== undefined ? <span className={styles.index}>{index}</span> : null}
      {icon ? <span className={styles.icon} aria-hidden="true">{icon}</span> : null}
      <span className={styles.copy}>
        <strong>{title}</strong>
        {text ? <small>{text}</small> : null}
      </span>
      <ChevronRight className={styles.chevron} aria-hidden="true" />
    </Link>
  );
}
