import type { CSSProperties, ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import clsx from "clsx";
import { AtlasPictureFrame, type AtlasFrameKit } from "./AtlasPictureFrame";
import styles from "./AtlasInstanceCard.module.css";

/**
 * The one card of a dungeon, a raid or a lair boss on every hub. The heading's link covers the card, so there is
 * no second button for the same place; links and controls passed as `children` or `corner` stay above it.
 * With a `frame` the picture stands in the painted frame of its instance and the text on a quiet panel behind it.
 * `tile` puts the picture on top (a phone turns it into a dense row), `row` puts it beside the text.
 */
export function AtlasInstanceCard({ href, title, titleLang, image, imagePosition, imageZoom, alt = "", sizes, priority = false, accent, frame, layout = "tile", meta, text, corner, children, headingLevel = 3, className, data }: {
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
  /** The painted frame of the instance around its picture. */
  frame?: AtlasFrameKit;
  layout?: "tile" | "row";
  /** One quiet line under the title: place, bosses. */
  meta?: ReactNode;
  text?: ReactNode;
  /** A control over the picture's corner (favourite). */
  corner?: ReactNode;
  children?: ReactNode;
  /** Level of the title; 2 when no section title stands above the cards. */
  headingLevel?: 2 | 3 | 4;
  className?: string;
  data?: Record<`data-${string}`, string | undefined>;
}) {
  const Heading = `h${headingLevel}` as const;
  const width = sizes ?? "(max-width: 640px) 128px, (max-width: 1100px) 50vw, 320px";
  const picture = <Image src={image} alt={alt} fill priority={priority} sizes={width} style={{ objectPosition: imagePosition, scale: imageZoom }} />;
  return (
    <article className={clsx(styles.card, className)} data-layout={layout} data-framed={frame ? "" : undefined} style={accent ? { "--instance-accent": accent } as CSSProperties : undefined} {...data}>
      {frame ? <AtlasPictureFrame frame={frame} className={styles.framed} sizes={width}>{picture}</AtlasPictureFrame> : <div className={styles.art}>{picture}</div>}
      <div className={styles.head}>
        <Heading className={styles.title} lang={titleLang}><Link href={href} prefetch={false}>{title}</Link></Heading>
        {meta ? <div className={styles.meta}>{meta}</div> : null}
      </div>
      {text ? <p className={styles.text}>{text}</p> : null}
      {children ? <div className={styles.more}>{children}</div> : null}
      {corner ? <div className={styles.corner}>{corner}</div> : null}
    </article>
  );
}

export type AtlasInstanceLink = { href: string; label: string; lang?: string; image?: string; /** A wide painting of the boss in place of the small picture. */ art?: string; aside?: ReactNode; data?: Record<`data-${string}`, string> };

/** The bosses (or dungeons) of a card as a compact list of links; `ordered` numbers them in the order they are met. */
export function AtlasInstanceLinks({ items, label, ordered = false, columns = 1 }: { items: readonly AtlasInstanceLink[]; label: string; ordered?: boolean; columns?: 1 | 2 | 3 }) {
  const List = ordered ? "ol" : "ul";
  return (
    <List className={styles.links} aria-label={label} data-columns={items.length > 1 ? columns : 1} data-art={items.some((item) => item.art) ? "" : undefined}>
      {items.map((item, index) => (
        <li key={item.href}>
          <Link href={item.href} prefetch={false} {...item.data}>
            {ordered ? <span className={styles.order} aria-hidden="true">{index + 1}</span> : null}
            {item.art ? <span className={styles.boss}><Image src={item.art} alt="" fill sizes="180px" /></span> : null}
            {item.image ? <Image src={item.image} alt="" width={36} height={36} /> : null}
            <span className={styles.label} lang={item.lang}>{item.label}</span>
            {item.aside ? <span className={styles.aside}>{item.aside}</span> : null}
          </Link>
        </li>
      ))}
    </List>
  );
}
