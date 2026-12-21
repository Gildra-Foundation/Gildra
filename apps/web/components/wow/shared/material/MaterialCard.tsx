import type { ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { materialPlaqueStyle, type FramedMaterialKit } from "./materialKit";
import styles from "@gildra/atlas-ui/AtlasMaterial.module.css";

type FrameProps = {
  kit: FramedMaterialKit;
  /** Scene (decor: alt=""). */
  src: string;
  children?: never;
  /** object-position of the scene. */
  position?: string;
  sizes?: string;
  priority?: boolean;
};

/** Live content in the picture's box (a 3D slot, a map): the page keeps its own accessibility. */
type LiveFrameProps = { kit: FramedMaterialKit; children: ReactNode; sizes?: string; src?: never; position?: never; priority?: never };

/** A scene — or live content — in a plain rounded box. */
export function MaterialFrame(props: FrameProps | LiveFrameProps) {
  const { kit, sizes = "(max-width: 900px) 100vw, 50vw" } = props;
  const live = props.children !== undefined;
  return <div className={styles.frame} style={materialPlaqueStyle(kit)} aria-hidden={live ? undefined : true} data-live={live || undefined}>
    <div className={styles.frameWindow}>
      {live ? props.children : <Image src={props.src!} alt="" fill sizes={sizes} priority={props.priority ?? false} className={styles.frameScene} style={props.position ? { objectPosition: props.position } : undefined} />}
    </div>
  </div>;
}

type CardProps = FrameProps & {
  href: string;
  title: string;
  /** One short sentence: what the player finds there. */
  text?: string;
  /** A short line above the title (location, count). */
  eyebrow?: ReactNode;
  headingLevel?: 2 | 3;
};

/** Picture card of a destination: the heading's link covers the card, so there is no second button. */
export function MaterialCard({ kit, href, title, text, eyebrow, headingLevel = 3, ...frame }: CardProps) {
  const Heading = headingLevel === 2 ? "h2" : "h3";
  return <article className={styles.card} style={materialPlaqueStyle(kit)}>
    <MaterialFrame kit={kit} {...frame} />
    <div className={styles.cardBody}>
      {eyebrow ? <p className={styles.cardEyebrow}>{eyebrow}</p> : null}
      <Heading className={styles.cardTitle}><Link href={href} prefetch={false}>{title}</Link></Heading>
      {text ? <p className={styles.plaqueText}>{text}</p> : null}
    </div>
  </article>;
}
