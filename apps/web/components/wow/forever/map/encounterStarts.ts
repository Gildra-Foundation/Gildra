import starts from "./encounterStarts.json";
import type { Stop } from "./pullModel";

type Start = { floor: number; x: number; y: number; samples: number[][] };
const byDungeon: Record<string, Record<string, Start>> = starts;

export function startPoint(slug: string, stop: Stop) {
  const point = byDungeon[slug]?.[stop.units[0].name];
  return stop.kind === "boss" && point?.floor === stop.floor ? point : undefined;
}
