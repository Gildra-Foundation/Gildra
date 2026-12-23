"use client";

import { useEffect, useRef, type CSSProperties, type HTMLAttributes, type MouseEvent, type ReactNode } from "react";
import clsx from "clsx";
import styles from "./AtlasStepStrip.module.css";

export type AtlasStep = { id: string; href: string; name: ReactNode };

/** Numbered steps in one line that stays under the header: the bosses of a raid, the chapters of a guide. For views without an order take `AtlasTabs`. */
export function AtlasStepStrip({ label, items, current, end, accent, onSelect, className, style, ...rest }: Omit<HTMLAttributes<HTMLElement>, "onSelect"> & {
  label: string;
  /** The steps in their order; more than eight take two rows of a wide screen. */
  items: AtlasStep[];
  /** `id` of the chosen step. */
  current?: string;
  /** One more link after the steps, drawn as a sign: the way back to the map. */
  end?: { href: string; label: string; icon: ReactNode };
  /** Colour of the chosen step. */
  accent?: string;
  /** Shows the step in place: call `event.preventDefault()` here. Without it a step is a plain link. */
  onSelect?: (id: string, event: MouseEvent<HTMLAnchorElement>) => void;
}) {
  const list = useRef<HTMLOListElement>(null);
  useEffect(() => {
    const strip = list.current;
    const active = strip?.querySelector<HTMLElement>("[aria-current]");
    if (strip && active) strip.scrollLeft = active.offsetLeft - strip.offsetLeft - (strip.clientWidth - active.clientWidth) / 2;
  }, [current]);
  return <nav {...rest} className={clsx(styles.strip, className)} style={accent ? { "--strip-accent": accent, ...style } as CSSProperties : style} aria-label={label} data-many={items.length > 8 ? "" : undefined}>
    <ol ref={list}>
      {items.map((item, index) => <li key={item.id}>
        <a href={item.href} aria-current={item.id === current ? "true" : undefined} onClick={onSelect ? (event) => onSelect(item.id, event) : undefined}>
          <b>{index + 1}</b><span>{item.name}</span>
        </a>
      </li>)}
      {end ? <li className={styles.map}><a href={end.href} aria-label={end.label} title={end.label}>{end.icon}</a></li> : null}
    </ol>
  </nav>;
}
