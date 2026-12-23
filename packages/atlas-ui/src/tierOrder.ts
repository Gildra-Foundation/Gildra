/** Ids of the items of every tier, best first. Items that stand in no tier wait in the pool. */
export type AtlasTierOrder = Record<string, readonly string[]>;

/** Id of the row under the tiers. */
export const POOL = "";

/** Items that stand in no tier, in the order they were given. */
export function tierPool(items: ReadonlyArray<{ id: string }>, tiers: ReadonlyArray<{ id: string }>, order: AtlasTierOrder) {
  const placed = new Set(tiers.flatMap((tier) => order[tier.id] ?? []));
  return items.filter((item) => !placed.has(item.id)).map((item) => item.id);
}

/** The order after `id` moves to a tier (or the pool), in front of the item `before` or to the end. */
export function moveTierItem(order: AtlasTierOrder, tiers: ReadonlyArray<{ id: string }>, id: string, to: string, before?: string): AtlasTierOrder {
  return Object.fromEntries(tiers.map((tier) => {
    const ids = (order[tier.id] ?? []).filter((other) => other !== id);
    if (tier.id === to) {
      const at = before === undefined ? -1 : ids.indexOf(before);
      ids.splice(at < 0 ? ids.length : at, 0, id);
    }
    return [tier.id, ids];
  }));
}

/** Where an arrow key takes a lifted item: a row and the item it lands in front of; null at an edge. The pool keeps its own order. */
export function tierStep(rows: ReadonlyArray<{ id: string; ids: readonly string[] }>, id: string, key: string): { to: string; before?: string } | null {
  const rowAt = rows.findIndex((row) => row.ids.includes(id));
  if (rowAt < 0) return null;
  const row = rows[rowAt], at = row.ids.indexOf(id);
  if (key === "ArrowUp" || key === "ArrowDown") {
    const next = rows[rowAt + (key === "ArrowUp" ? -1 : 1)];
    return next ? { to: next.id, before: next.ids[at] } : null;
  }
  if (row.id === POOL) return null;
  if (key === "ArrowLeft" && at > 0) return { to: row.id, before: row.ids[at - 1] };
  if (key === "ArrowRight" && at < row.ids.length - 1) return { to: row.id, before: row.ids[at + 2] };
  return null;
}
