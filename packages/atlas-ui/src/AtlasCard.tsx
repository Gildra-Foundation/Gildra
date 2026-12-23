import type { CSSProperties, ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import clsx from "clsx";
import { AtlasHidden } from "./AtlasHidden";
import styles from "./AtlasCard.module.css";
import { artPlaceholder } from "./placeholders";

export type AtlasCardImage = {
  src: string;
  /** Empty when the title already says what it shows. */
  alt: string;
  /** As in `next/image`; by default four cards in a row of a wide screen. */
  sizes?: string;
  /** Loads at once: only for a card on the first screen. */
  priority?: boolean;
  /** Part of the picture to keep, CSS `object-position`. */
  position?: string;
};
export type AtlasCardMeta = { icon?: ReactNode; label: ReactNode };

export type AtlasCardProps = {
  href: string;
  title: ReactNode;
  /** The picture on top, or on the left with `layout="feature"`. */
  image?: AtlasCardImage;
  /** Label on the artwork, top right (activity type). */
  artBadge?: ReactNode;
  /** Small caption on the artwork, bottom right (timer, ilvl). */
  artCaption?: ReactNode;
  /** Location or category line above the title (tinted with `accent`). */
  eyebrow?: ReactNode;
  /** Secondary name, e.g. the original English title. */
  subtitle?: ReactNode;
  /** One or two quiet lines under the title. */
  description?: ReactNode;
  /** Extra body content. Must not contain links: the whole card is one link. */
  children?: ReactNode;
  /** Short facts at the foot of the card, each with its sign. */
  meta?: AtlasCardMeta[];
  /** Accessible name of the arrow at the end of the card ("Open route"); not shown as text. */
  cta?: ReactNode;
  /** Illustration colour of this entry; only tints the eyebrow. */
  accent?: string;
  /** `vertical` in a grid; `feature` for one wide entry with its picture on the left. */
  layout?: "vertical" | "feature";
  /** Shape of the picture in a grid card, "16 / 9" unless given; portraits look better at "4 / 3.4". */
  artRatio?: string;
  /** Level of the title; 2 when no section title stands above the cards. */
  headingLevel?: 2 | 3 | 4;
  className?: string;
};

/** One entry of a list with its picture: a raid, a dungeon, a boss. The whole card is one link; without a picture take `AtlasTile`. */
export function AtlasCard({ href, title, image, artBadge, artCaption, eyebrow, subtitle, description, children, meta, cta, accent, layout = "vertical", artRatio, headingLevel = 3, className }: AtlasCardProps) {
  const Heading = `h${headingLevel}` as const;
  const style = { "--atlas-card-accent": accent, "--atlas-card-art-ratio": artRatio } as CSSProperties;
  const picture = image ? (
    <Image
      src={image.src}
      alt={image.alt}
      fill
      sizes={image.sizes ?? (layout === "feature" ? "(max-width: 900px) 100vw, 55vw" : "(max-width: 620px) 100vw, (max-width: 1100px) 50vw, 25vw")}
      priority={image.priority}
      style={image.position ? { objectPosition: image.position } : undefined}
      {...artPlaceholder(image.src)}
    />
  ) : null;
  return (
    <article className={clsx(styles.card, layout === "feature" && styles.feature, className)} style={style}>
      <Link className={styles.link} href={href}>
        <div className={styles.art}>
          {picture}
          {artBadge ? <span className={styles.artBadge}>{artBadge}</span> : null}
          {artCaption ? <span className={styles.artCaption}>{artCaption}</span> : null}
        </div>
        <div className={styles.body}>
          {eyebrow ? <span className={styles.eyebrow}>{eyebrow}</span> : null}
          <Heading className={styles.title}>{title}</Heading>
          {subtitle ? <span className={styles.subtitle}>{subtitle}</span> : null}
          {description ? <p className={styles.description}>{description}</p> : null}
          {children ? <div className={styles.extra}>{children}</div> : null}
          {meta?.length || cta ? (
            <div className={styles.footer}>
              {meta?.length ? <span className={styles.meta}>{meta.map((item, metaIndex) => <span key={metaIndex}>{item.icon}{item.label}</span>)}</span> : null}
              {cta ? <span className={styles.cta}><AtlasHidden>{cta}</AtlasHidden><ArrowRight aria-hidden="true" /></span> : null}
            </div>
          ) : null}
        </div>
      </Link>
    </article>
  );
}
