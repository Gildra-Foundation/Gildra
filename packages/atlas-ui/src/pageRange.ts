/** Page numbers with gaps between them. Once pages are left out the length stays the same, so the row does not jump. */
export function pageRange(page: number, count: number, siblings = 1): Array<number | "start-ellipsis" | "end-ellipsis"> {
  const total = siblings * 2 + 5;
  if (count <= total) return Array.from({ length: count }, (_, i) => i + 1);
  const left = Math.max(page - siblings, 2);
  const right = Math.min(page + siblings, count - 1);
  const showLeft = left > 3;
  const showRight = right < count - 2;
  if (!showLeft) return [...Array.from({ length: total - 2 }, (_, i) => i + 1), "end-ellipsis", count];
  if (!showRight) return [1, "start-ellipsis", ...Array.from({ length: total - 2 }, (_, i) => count - (total - 3) + i)];
  return [1, "start-ellipsis", ...Array.from({ length: right - left + 1 }, (_, i) => left + i), "end-ellipsis", count];
}
