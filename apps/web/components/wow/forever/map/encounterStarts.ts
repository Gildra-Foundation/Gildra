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
  patrolReference?: { x: number; y: number };
};
const dispersed: Record<string, Record<string, Observations>> = observations;

export function openingSamples(slug: string, stop: Stop) {
  const logged = dispersed[slug]?.[stop.units[0].name];
  if (stop.kind !== "boss" || logged?.floor !== stop.floor) return startPoint(slug, stop)?.samples;
  return logged.samples;
}

// A moving boss has no single reliable pull site. Use an actual encounter
// observation only where an independent patrol record places this NPC nearby.
export function patrolSighting(slug: string, stop: Stop) {
  const logged = dispersed[slug]?.[stop.units[0].name];
  const anchor = logged?.patrolReference;
  if (!anchor || stop.kind !== "boss" || logged.floor !== stop.floor) return;
  const sample = logged.samples.find(([, x, y]) => Math.hypot((anchor.x - x) * 1.5, anchor.y - y) <= 3);
  if (sample) return { x: sample[1], y: sample[2] };
}

// Same map projection as the route pins. Never feed an archival comparison
// into the encounter sample count or treat either record as a position match.
export function archiveComparison(slug: string, stop: Stop): [string, number, number][] | undefined {
  if (stop.kind !== "boss") return;
  const name = stop.units[0].name;
  if (slug === "razorfen-downs" && name === "Ragglesnout" && stop.floor === 1)
    return [["ClassicDB", 52.95, 67.23], ["Forever Dungeons · 70450", 46.88, 48.5]];
  if (slug === "dire-maul" && name === "Illyanna Ravenoak" && stop.floor === 4)
    return [["ClassicDB", 20.2, 81.24], ["Forever Dungeons · 70450", 20.55, 61.32]];
}

export function locationCaution(slug: string, stop: Stop, lang: "ru" | "en") {
  const name = stop.units[0].name;
  if (slug === "razorfen-downs" && name === "Ragglesnout")
    return lang === "ru" ? "Архивы указывают разные места. Сравните обе точки под картой." :
      "The archives disagree. Compare both locations below the map.";
  if (slug === "blackmaw-hold" && name === "Impaan the Imprisoner")
    return lang === "ru" ? "В четырёх записях бой начинался в разных местах. Перед пулом найдите босса на месте." :
      "The four recorded fights started in different places. Locate the boss before pulling.";
  if (slug === "shapers-terrace" && (name === "Titanosaur" || name === "King Op"))
    return lang === "ru" ? "Архивные координаты расходятся с границами карты. Метка показывает только участок маршрута." :
      "The archived coordinates do not line up with the map bounds. The pin shows only the route area.";
}
