import { classicFrameStyle } from "./map/classicFrame";
import type { ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, MapPin } from "lucide-react";
import { ForeverPanel } from "./shared/ForeverPanel";
import { instanceArt } from "./instanceArt";
import styles from "./instanceCard.module.css";

export type InstanceCardProps = {
  /** Slug of the painting (public/images/wow/forever/scenes). */
  art: string;
  title: string;
  /** The game's English name under a translated title. */
  alias?: string;
  /** Opens the dungeon's page or the raid in the journal. */
  href?: string;
  location?: string;
  /** Short facts in one line: level band, bosses, players. The first one is the one players compare. */
  facts: ReactNode[];
  /** A small label on the painting ("New"). */
  tag?: string;
  /** Narrow screens: the painting beside the text instead of above it. */
  compact?: boolean;
  sizes?: string;
};

/**
 * A Forever dungeon as "painting + plaque" (after the Mythic+ atlas): the painting stands in the
 * frame of the section's panel, the name is the one link and the whole card opens it.
 */
export function InstanceCard({ art, title, alias, href, location, facts, tag, compact = false, sizes = "(max-width: 640px) 100vw, (max-width: 1100px) 50vw, 33vw" }: InstanceCardProps) {
  const painting = instanceArt(art);
  const frame = classicFrameStyle(art, "card");
  return <ForeverPanel as="article" style={frame} data-instance-frame={frame ? art : undefined} className={styles.card} data-link={href ? "" : undefined} data-compact={compact ? "" : undefined}>
    <div className={styles.art} aria-hidden="true">
      {painting && <Image className={styles.scene} src={painting.src} quality={90} alt="" fill sizes={compact ? `(max-width: 640px) 132px, (min-width: 1440px) 440px, ${sizes}` : sizes} style={{ objectPosition: painting.position }} />}
      {tag && <span className={styles.tag}>{tag}</span>}
    </div>
    <div className={styles.body}>
      {location && <p className={styles.location}><MapPin aria-hidden="true" /><span>{location}</span></p>}
      <h3 className={styles.title}>{href ? <Link href={href} prefetch={false}>{title}</Link> : title}</h3>
      {alias && <p className={styles.alias} lang="en">{alias}</p>}
      <p className={styles.facts}>
        {facts.map((fact, index) => <span key={index}>{fact}</span>)}
        {href && <ArrowRight className={styles.arrow} aria-hidden="true" />}
      </p>
    </div>
  </ForeverPanel>;
}

/**
 * The grid the cards stand in: three in a row, two on tablets, one on phones. Its first cards land with the page;
 * the rest rise card by card as the long list is scrolled (the section's cascade, shared/ForeverMotion).
 */
export function InstanceCardGrid({ children, hidden }: { children: ReactNode; hidden?: boolean }) {
  return <ul hidden={hidden} className={styles.grid} data-forever-cascade="">{children}</ul>;
}
