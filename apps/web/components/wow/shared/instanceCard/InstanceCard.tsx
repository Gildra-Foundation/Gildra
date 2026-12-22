import type { CSSProperties, ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import clsx from "clsx";
import styles from "./instanceCard.module.css";

/**
 * The one card of a dungeon, a raid or a lair boss on every hub. The heading's link covers the card, so there is
 * no second button for the same place; links and controls passed as `children` or `corner` stay above it.
 * `tile` puts the picture on top (a phone turns it into a dense row), `row` puts it beside the text.
 */
export function InstanceCard({ href, title, titleLang, image, imagePosition, imageZoom, alt = "", sizes, priority = false, accent, layout = "tile", meta, text, corner, children, className, data }: {
  href: string;
  title: string;
  titleLang?: string;
  image: string;
  imagePosition?: string;
  /** Enlarges a picture that has an empty strip at its edge. */
  imageZoom?: number;
  alt?: string;
  sizes?: string;
  priority?: boolean;
  /** Colour of the entity; tints only the numbers and highlights of its card. */
  accent?: string;
  layout?: "tile" | "row";
  /** One quiet line under the title: place, bosses. */
  meta?: ReactNode;
  text?: ReactNode;
  /** A control over the picture's corner (favourite). */
  corner?: ReactNode;
  children?: ReactNode;
  className?: string;
  data?: Record<`data-${string}`, string | undefined>;
}) {
  return (
    <article className={clsx(styles.card, className)} data-layout={layout} style={accent ? { "--instance-accent": accent } as CSSProperties : undefined} {...data}>
      <div className={styles.art}>
        <Image src={image} alt={alt} fill priority={priority} sizes={sizes ?? "(max-width: 640px) 112px, (max-width: 1100px) 50vw, 320px"} style={{ objectPosition: imagePosition, scale: imageZoom }} />
      </div>
      <div className={styles.head}>
        <h3 className={styles.title} lang={titleLang}><Link href={href} prefetch={false}>{title}</Link></h3>
        {meta ? <div className={styles.meta}>{meta}</div> : null}
      </div>
      {text ? <p className={styles.text}>{text}</p> : null}
      {children ? <div className={styles.more}>{children}</div> : null}
      {corner ? <div className={styles.corner}>{corner}</div> : null}
    </article>
  );
}

export type InstanceLink = { href: string; label: string; lang?: string; image?: string; aside?: ReactNode; data?: Record<`data-${string}`, string> };

/** The bosses (or dungeons) of a card as a compact list of links; `ordered` numbers them in the order they are met. */
export function InstanceLinks({ items, label, ordered = false, columns = 1 }: { items: readonly InstanceLink[]; label: string; ordered?: boolean; columns?: 1 | 2 }) {
  const List = ordered ? "ol" : "ul";
  return (
    <List className={styles.links} aria-label={label} data-columns={items.length > 1 ? columns : 1}>
      {items.map((item, index) => (
        <li key={item.href}>
          <Link href={item.href} prefetch={false} {...item.data}>
            {ordered ? <span className={styles.order} aria-hidden="true">{index + 1}</span> : null}
            {item.image ? <Image src={item.image} alt="" width={28} height={28} /> : null}
            <span className={styles.label} lang={item.lang}>{item.label}</span>
            {item.aside ? <span className={styles.aside}>{item.aside}</span> : null}
          </Link>
        </li>
      ))}
    </List>
  );
}
