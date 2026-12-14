import observations from "./dispersedStarts.json";
import starts from "./encounterStarts.json";
import type { Stop } from "./pullModel";

type Start = { floor: number; x: number; y: number; samples: number[][] };
const byDungeon: Record<string, Record<string, Start>> = starts;

export function startPoint(slug: string, stop: Stop) {
  const point = byDungeon[slug]?.[stop.units[0].name];
  return stop.kind === "boss" && point?.floor === stop.floor ? point : undefined;
}

type Observations = Pick<Start, "floor" | "samples"> & {
  patrolReference?: { spawn: number; x: number; y: number };
};
const dispersed: Record<string, Record<string, Observations>> = observations;

export function openingSamples(slug: string, stop: Stop) {
  const logged = dispersed[slug]?.[stop.units[0].name];
  if (stop.kind !== "boss" || logged?.floor !== stop.floor) return startPoint(slug, stop)?.samples;
  return logged.samples;
}

// A moving boss has no single reliable pull site. Use an actual encounter
// observation only where the archived patrol also places this NPC nearby.
export function patrolSighting(slug: string, stop: Stop) {
  const logged = dispersed[slug]?.[stop.units[0].name];
  const anchor = logged?.patrolReference;
  if (!anchor || stop.kind !== "boss" || logged.floor !== stop.floor) return;
  const sample = logged.samples.find(([, x, y]) => Math.hypot((anchor.x - x) * 1.5, anchor.y - y) <= 3);
  if (sample) return { x: sample[1], y: sample[2] };
}
