type RaidSketchPoint = { x: number; y: number };

/** The reader's own path on a map as it was saved: at most 40 points, all of them on the map. */
export function sketchPoints(raw: string | null): RaidSketchPoint[] {
  try {
    const points: unknown = JSON.parse(raw ?? "[]");
    if (!Array.isArray(points)) return [];
    return points.slice(0, 40).filter((p): p is RaidSketchPoint => !!p && typeof p === "object" &&
      typeof p.x === "number" && Number.isFinite(p.x) && p.x >= 0 && p.x <= 100 &&
      typeof p.y === "number" && Number.isFinite(p.y) && p.y >= 0 && p.y <= 100);
  } catch { return []; }
}
