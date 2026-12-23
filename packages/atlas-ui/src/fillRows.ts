/**
 * How many cards stand in each card's row: `count` cards over the fewest rows that keep every card at least
 * `min` wide, shared out evenly — 13 cards in three columns are 3 · 3 · 3 · 2 · 2, never 3 · 3 · 3 · 3 · 1.
 */
export function fillRows(count: number, width: number, min: number, gap: number, max = Infinity): number[] {
  if (count <= 0) return [];
  const columns = Math.max(1, Math.min(count, max, Math.floor((width + gap) / (min + gap))));
  const rows = Math.ceil(count / columns);
  const base = Math.floor(count / rows);
  const longer = count % rows;
  return Array.from({ length: rows }, (_, row) => base + (row < longer ? 1 : 0)).flatMap((size) => Array<number>(size).fill(size));
}
