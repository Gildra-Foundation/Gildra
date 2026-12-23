"use client";

import { useRef, useState, type CSSProperties, type DragEvent, type KeyboardEvent, type ReactNode } from "react";
import clsx from "clsx";
import { AtlasHidden } from "./AtlasHidden";
import styles from "./AtlasTierList.module.css";

export type AtlasTier = { id: string; label: ReactNode; name?: string; color?: string };
export type AtlasTierItem = { id: string; name: string; image?: string; color?: string; href?: string };
/** Ids of the items of every tier, best first. Items that stand in no tier wait in the pool. */
export type AtlasTierOrder = Record<string, readonly string[]>;

const POOL = "";
const words = {
  en: { pool: "Without a tier", empty: "Empty", place: (item: string, tier: string, at: number, of: number) => `${item}: ${tier}, ${at} of ${of}`, picked: (item: string) => `${item} is picked up. Arrows move it, Enter puts it down, Escape cancels.` },
  ru: { pool: "Без тира", empty: "Пусто", place: (item: string, tier: string, at: number, of: number) => `${item}: ${tier}, ${at} из ${of}`, picked: (item: string) => `${item}: предмет поднят. Стрелки двигают, Enter ставит, Escape отменяет.` },
};

/**
 * Tiers with their items. Without `onOrderChange` it is a list to read; with it the reader sorts by dragging, by
 * a press on the item and then on its new place, or by keyboard (Enter lifts, arrows move, Enter puts down).
 */
export function AtlasTierList({ label, tiers, items, order, onOrderChange, names = true, locale = "en", className }: {
  label: string;
  /** The rows, best first: letter and colour. */
  tiers: readonly AtlasTier[];
  /** Everything that can stand in a tier. */
  items: readonly AtlasTierItem[];
  /** Which items stand where. */
  order: AtlasTierOrder;
  /** Makes the list editable; gets the new order. */
  onOrderChange?: (order: AtlasTierOrder) => void;
  /** Print the name under every picture. */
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
  const placed = new Set(tiers.flatMap((tier) => order[tier.id] ?? []));
  const pool = items.filter((item) => !placed.has(item.id)).map((item) => item.id);
  const rows = [...tiers.map((tier) => ({ ...tier, ids: (order[tier.id] ?? []).filter((id) => byId.has(id)) })),
    ...(editable && (pool.length || held) ? [{ id: POOL, label: text.pool, name: text.pool, color: undefined, ids: pool }] : [])];
  const nameOf = (row: (typeof rows)[number]) => row.name ?? (typeof row.label === "string" ? row.label : row.id);

  function move(id: string, to: string, at?: number) {
    const next = Object.fromEntries(tiers.map((tier) => [tier.id, (order[tier.id] ?? []).filter((other) => other !== id)]));
    if (to !== POOL) next[to].splice(at ?? next[to].length, 0, id);
    onOrderChange?.(next);
    const row = rows.find((other) => other.id === to);
    const count = to === POOL ? pool.length : next[to].length;
    if (row) setSaid(text.place(byId.get(id)!.name, nameOf(row), to === POOL ? count : next[to].indexOf(id) + 1, count));
    requestAnimationFrame(() => board.current?.querySelector<HTMLElement>(`[data-item="${CSS.escape(id)}"]`)?.focus());
  }
  function lift(id: string) { setHeld({ id, before: order }); setSaid(text.picked(byId.get(id)!.name)); }
  function drop() { setHeld(null); setOver(null); }

  function press(id: string, row: string) {
    if (!held) return lift(id);
    if (held.id !== id) move(held.id, row, row === POOL ? undefined : rows.find((other) => other.id === row)!.ids.filter((other) => other !== held.id).indexOf(id));
    drop();
  }
  function keys(event: KeyboardEvent, id: string, rowAt: number) {
    if (!held || held.id !== id) return;
    const row = rows[rowAt], at = row.ids.indexOf(id);
    if (event.key === "Escape") { onOrderChange?.(held.before); drop(); }
    else if (event.key === "ArrowLeft" && at > 0) move(id, row.id, at - 1);
    else if (event.key === "ArrowRight" && at < row.ids.length - 1) move(id, row.id, at + 1);
    else if (event.key === "ArrowUp" && rowAt > 0) move(id, rows[rowAt - 1].id, Math.min(at, rows[rowAt - 1].ids.length));
    else if (event.key === "ArrowDown" && rowAt < rows.length - 1) move(id, rows[rowAt + 1].id, Math.min(at, rows[rowAt + 1].ids.length));
    else return;
    event.preventDefault();
  }
  const target = (row: string, before?: string) => editable ? {
    onDragOver: (event: DragEvent) => { if (held) { event.preventDefault(); event.stopPropagation(); setOver(row); } },
    onDrop: (event: DragEvent) => {
      if (!held) return;
      event.preventDefault();
      event.stopPropagation();
      if (before !== held.id) move(held.id, row, before && row !== POOL ? rows.find((other) => other.id === row)!.ids.filter((id) => id !== held.id).indexOf(before) : undefined);
      drop();
    },
  } : {};

  return (
    <div ref={board} className={clsx(styles.board, className)} role="group" aria-label={label} data-editable={editable || undefined} data-held={held ? "" : undefined}>
      {rows.map((row, rowAt) => (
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
                          onClick={() => press(id, row.id)} onKeyDown={(event) => keys(event, id, rowAt)} {...target(row.id, id)}>{face}</button>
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
