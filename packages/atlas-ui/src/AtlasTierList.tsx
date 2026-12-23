"use client";

import { useRef, useState, type CSSProperties, type DragEvent, type KeyboardEvent, type ReactNode } from "react";
import clsx from "clsx";
import { AtlasHidden } from "./AtlasHidden";
import { moveTierItem, POOL, tierPool, tierStep, type AtlasTierOrder } from "./tierOrder";
import styles from "./AtlasTierList.module.css";

export type { AtlasTierOrder } from "./tierOrder";

export type AtlasTier = {
  id: string;
  /** The letter on the left. */
  label: ReactNode;
  /** The tier in words, when the label is not plain text. */
  name?: string;
  color?: string;
};
export type AtlasTierItem = {
  id: string;
  name: string;
  /** Address of a square picture; the first letters of the name stand in without it. */
  image?: string;
  /** Colour of the border: a class. */
  color?: string;
  /** Where the item leads in a list to read. */
  href?: string;
};

const words = {
  en: { pool: "Without a tier", empty: "Empty", place: (item: string, tier: string, at: number, of: number) => `${item}: ${tier}, ${at} of ${of}`, picked: (item: string) => `${item} is picked up. Arrows move it, Enter puts it down, Escape cancels.` },
  ru: { pool: "Без тира", empty: "Пусто", place: (item: string, tier: string, at: number, of: number) => `${item}: ${tier}, ${at} из ${of}`, picked: (item: string) => `${item}: предмет поднят. Стрелки двигают, Enter ставит, Escape отменяет.` },
};

/**
 * Tiers with their items, to read or to sort: by dragging, by a press on the item and then on its new place, or by
 * keyboard (Enter lifts, arrows move, Enter puts down).
 */
export function AtlasTierList({ label, tiers, items, order, onOrderChange, names = true, locale = "en", className }: {
  label: string;
  /** The rows, best first: letter and colour. */
  tiers: readonly AtlasTier[];
  /** Everything that can stand in a tier. */
  items: readonly AtlasTierItem[];
  /** Which items stand where. */
  order: AtlasTierOrder;
  /** Makes the list editable; gets the new order. Without it the list is only read. */
  onOrderChange?: (order: AtlasTierOrder) => void;
  /** Prints the name under every picture. */
  names?: boolean;
  locale?: "en" | "ru";
  className?: string;
}) {
  const text = words[locale];
  const board = useRef<HTMLDivElement>(null);
  const [held, setHeld] = useState<{ id: string; before: AtlasTierOrder } | null>(null);
  const [over, setOver] = useState<string | null>(null);
  const [said, setSaid] = useState("");
  const editable = Boolean(onOrderChange);
  const byId = new Map(items.map((item) => [item.id, item]));
  const pool = tierPool(items, tiers, order);
  const rows = [...tiers.map((tier) => ({ ...tier, ids: (order[tier.id] ?? []).filter((id) => byId.has(id)) })),
    ...(editable && (pool.length || held) ? [{ id: POOL, label: text.pool, name: text.pool, color: undefined, ids: pool }] : [])];
  const nameOf = (row: (typeof rows)[number]) => row.name ?? (typeof row.label === "string" ? row.label : row.id);

  function move(id: string, to: string, before?: string) {
    const next = moveTierItem(order, tiers, id, to, before);
    onOrderChange?.(next);
    const row = rows.find((other) => other.id === to);
    const ids = to === POOL ? tierPool(items, tiers, next) : next[to].filter((other) => byId.has(other));
    if (row) setSaid(text.place(byId.get(id)!.name, nameOf(row), ids.indexOf(id) + 1, ids.length));
    requestAnimationFrame(() => board.current?.querySelector<HTMLElement>(`[data-item="${CSS.escape(id)}"]`)?.focus());
  }
  function lift(id: string) { setHeld({ id, before: order }); setSaid(text.picked(byId.get(id)!.name)); }
  function drop() { setHeld(null); setOver(null); }

  function press(id: string, row: string) {
    if (!held) return lift(id);
    if (held.id !== id) move(held.id, row, id);
    drop();
  }
  function keys(event: KeyboardEvent, id: string) {
    if (held?.id !== id) return;
    if (event.key === "Escape") { onOrderChange?.(held.before); drop(); }
    else if (event.key.startsWith("Arrow")) {
      const step = tierStep(rows, id, event.key);
      if (step) move(id, step.to, step.before);
    } else return;
    event.preventDefault();
  }
  const target = (row: string, before?: string) => editable ? {
    onDragOver: (event: DragEvent) => { if (held) { event.preventDefault(); event.stopPropagation(); setOver(row); } },
    onDrop: (event: DragEvent) => {
      if (!held) return;
      event.preventDefault();
      event.stopPropagation();
      if (before !== held.id) move(held.id, row, before);
      drop();
    },
  } : {};

  return (
    <div ref={board} className={clsx(styles.board, className)} role="group" aria-label={label} data-editable={editable || undefined} data-held={held ? "" : undefined}>
      {rows.map((row) => (
        <div key={row.id} className={styles.row} data-pool={row.id === POOL || undefined} data-over={over === row.id && held ? "" : undefined} style={{ "--tier-color": row.color } as CSSProperties} {...target(row.id)}
          onClick={held ? (event) => { if (!(event.target as HTMLElement).closest("[data-item]")) { move(held.id, row.id); drop(); } } : undefined}>
          <div className={styles.label}>{row.label}</div>
          {row.ids.length ? (
            <ul className={styles.items} aria-label={nameOf(row)}>
              {row.ids.map((id) => {
                const item = byId.get(id)!;
                const face = <><span className={styles.face}>{item.image ? <img src={item.image} alt="" width={56} height={56} loading="lazy" draggable={false} /> : <b aria-hidden="true">{item.name.slice(0, 2)}</b>}</span>{names ? <span className={styles.name}>{item.name}</span> : <AtlasHidden>{item.name}</AtlasHidden>}</>;
                return (
                  <li key={id} style={{ "--item-color": item.color } as CSSProperties}>
                    {editable
                      ? <button type="button" className={styles.item} data-item={id} aria-pressed={held?.id === id} title={item.name} draggable
                          onDragStart={(event) => { event.dataTransfer.effectAllowed = "move"; event.dataTransfer.setData("text/plain", item.name); lift(id); }} onDragEnd={drop}
                          onClick={() => press(id, row.id)} onKeyDown={(event) => keys(event, id)} {...target(row.id, id)}>{face}</button>
                      : item.href ? <a className={styles.item} href={item.href} title={item.name}>{face}</a> : <span className={styles.item} title={item.name}>{face}</span>}
                  </li>
                );
              })}
            </ul>
          ) : <p className={styles.empty}>{text.empty}</p>}
        </div>
      ))}
      <AtlasHidden aria-live="polite">{said}</AtlasHidden>
    </div>
  );
}
