import type { CSSProperties, ReactNode } from "react";
import clsx from "clsx";
import styles from "./AtlasItemCard.module.css";

/** An item as the tooltip of the game shows it: on its page, in a loot list, inside `AtlasTooltip`. */
export function AtlasItemCard({ name, href, color, image, icon, level, kind, stats = [], effects = [], footer, className }: {
  /** The name, printed in the colour of the quality. */
  name: ReactNode;
  href?: string;
  /** Colour of the quality: the name and the border. */
  color?: string;
  /** Address of the item's picture; `icon` stands in without it. */
  image?: string;
  icon?: ReactNode;
  /** "Item level 272". */
  level?: ReactNode;
  /** Slot on the left, type on the right. */
  kind?: readonly [ReactNode, ReactNode?];
  /** Numbers one under another: armour, stamina. */
  stats?: ReadonlyArray<{ label: ReactNode; value: ReactNode }>;
  /** Lines in the colour of effects: "Equip: …". */
  effects?: readonly ReactNode[];
  /** A quiet last line: where it drops, its price. */
  footer?: ReactNode;
  className?: string;
}) {
  return (
    <article className={clsx(styles.card, className)} style={{ "--item-color": color } as CSSProperties}>
      <header>
        <span className={styles.art} aria-hidden="true">{image ? <img src={image} alt="" width={44} height={44} loading="lazy" /> : icon}</span>
        <div>
          <strong>{href ? <a href={href}>{name}</a> : name}</strong>
          {level ? <span>{level}</span> : null}
        </div>
      </header>
      {kind ? <p className={styles.kind}><span>{kind[0]}</span><span>{kind[1]}</span></p> : null}
      {stats.length ? <dl>{stats.map((stat, index) => <div key={index}><dt>{stat.label}</dt><dd>{stat.value}</dd></div>)}</dl> : null}
      {effects.length ? <ul>{effects.map((effect, index) => <li key={index}>{effect}</li>)}</ul> : null}
      {footer ? <footer>{footer}</footer> : null}
    </article>
  );
}
