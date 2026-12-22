"use client";

import { useEffect, useRef, type CSSProperties, type MouseEvent } from "react";
import { Map as MapIcon } from "lucide-react";
import styles from "./BossStrip.module.css";

export type BossStripItem = { id: string; href: string; name: string };

/** The bosses of a raid, always one press away: the strip stays under the site header and keeps the chosen one in sight. */
export function BossStrip({ label, items, current, map, accent, onSelect }: {
  label: string;
  items: BossStripItem[];
  current?: string;
  /** The way back to the map over the strip. */
  map?: { href: string; label: string };
  accent?: string;
  onSelect?: (id: string, event: MouseEvent<HTMLAnchorElement>) => void;
}) {
  const list = useRef<HTMLOListElement>(null);
  useEffect(() => {
    const strip = list.current;
    const active = strip?.querySelector<HTMLElement>("[aria-current]");
    if (strip && active) strip.scrollLeft = active.offsetLeft - strip.offsetLeft - (strip.clientWidth - active.clientWidth) / 2;
  }, [current]);
  return <nav className={styles.strip} style={accent ? { "--strip-accent": accent } as CSSProperties : undefined} aria-label={label} data-raid-boss-nav data-many={items.length > 8 ? "" : undefined}>
    <ol ref={list}>
      {items.map((item, index) => <li key={item.id}>
        <a href={item.href} aria-current={item.id === current ? "true" : undefined} onClick={onSelect ? (event) => onSelect(item.id, event) : undefined}>
          <b>{index + 1}</b><span>{item.name}</span>
        </a>
      </li>)}
      {map ? <li className={styles.map}><a href={map.href} aria-label={map.label} title={map.label}><MapIcon size={20} aria-hidden="true" /></a></li> : null}
    </ol>
  </nav>;
}
