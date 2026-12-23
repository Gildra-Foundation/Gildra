import type { CSSProperties, ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import clsx from "clsx";
import { AtlasPictureFrame, type AtlasFrameKit } from "./AtlasPictureFrame";
import styles from "./AtlasInstanceCard.module.css";

/**
 * The card of a dungeon or a raid on a hub: picture, name, one line of facts, its bosses. The link of the title covers the
 * card; links and controls in `children` and `corner` stay above it. For a list without bosses `AtlasCard` is enough.
 */
export function AtlasInstanceCard({ href, title, titleLang, image, imagePosition, imageZoom, alt = "", sizes, priority = false, accent, frame, layout = "tile", meta, text, corner, children, headingLevel = 3, className, data }: {
  href: string;
  title: string;
  /** Language of the title when it differs from the page. */
  titleLang?: string;
  /** Address of the wide picture. */
  image: string;
  /** Part of the picture to keep, CSS `object-position`. */
  imagePosition?: string;
  /** Enlarges a picture that has an empty strip at its edge. */
  imageZoom?: number;
  /** What the picture shows, when the title does not say it. */
  alt?: string;
  /** As in `next/image`; by default a third of a wide screen. */
  sizes?: string;
  /** Loads the picture at once: only for a card on the first screen. */
  priority?: boolean;
  /** Colour of the entity; tints only the numbers and highlights of its card. */
  accent?: string;
  /** A painted frame around the picture, made with `atlasPictureFrame` or `atlasRailFrame`. */
  frame?: AtlasFrameKit;
  /** `tile`: the picture on top; `row`: beside the text. On a phone both are a dense row. */
  layout?: "tile" | "row";
  /** One quiet line under the title: place, bosses. */
  meta?: ReactNode;
  /** One or two sentences under the facts. */
  text?: ReactNode;
  /** A control over the picture's corner (favourite). */
  corner?: ReactNode;
  /** The rest of the card: `AtlasInstanceLinks`, buttons. */
  children?: ReactNode;
  /** Level of the title; 2 when no section title stands above the cards. */
  headingLevel?: 2 | 3 | 4;
  className?: string;
  /** `data-*` attributes of the card. */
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

export type AtlasInstanceLink = {
  href: string;
  label: string;
  /** Language of the name when it differs from the page. */
  lang?: string;
  /** A small square picture. */
  image?: string;
  /** A wide painting of the boss in place of the small picture. */
  art?: string;
  /** A quiet word at the end of the row: a time, a mark. */
  aside?: ReactNode;
  data?: Record<`data-${string}`, string>;
};

/** The bosses of a card as a compact list of links, inside `AtlasInstanceCard`. */
export function AtlasInstanceLinks({ items, label, ordered = false, columns = 1 }: {
  items: readonly AtlasInstanceLink[];
  label: string;
  /** Numbers the links in the order the bosses are met. */
  ordered?: boolean;
  /** Links side by side on a wide screen. */
  columns?: 1 | 2 | 3;
}) {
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
