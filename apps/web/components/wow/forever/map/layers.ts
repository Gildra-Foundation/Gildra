import { patrolSighting, startPoint } from "./encounterStarts";
import combatPositions from "./combatPositions.json";
import positions from "./matchedPositions.json";
import threats from "../dungeonThreats.json";
import quests from "./questStops.json";
import type { Stop } from "./pullModel";

export function nearby(stop: Stop) {
  return quests[stop.units[0].name.replaceAll("'", "’") as keyof typeof quests] ?? [];
}
export function flag(stop: Stop) {
  const advice = [...stop.notes, ...stop.units.flatMap(u => u.skills.map(s => s.advice))].join(" ");
  return {
    boss: stop.kind === "boss",
    mobs: stop.kind !== "boss" || stop.units.length > 1,
    patrol: !!stop.patrol || /patrol/i.test(advice),
    quest: !!nearby(stop).length,
    danger: stop.units.some(u => Object.hasOwn(threats, u.name)) || /interrupt|dispel|cleanse|fatal|lethal|one.shot|mind control|fear|silence|enrage|heal(s|ing)? the boss/i.test(advice),
  };
}
export const layers = {
  all: ["All", "Все"], boss: ["Bosses", "Боссы"], mobs: ["Mobs", "Мобы"],
  patrol: ["Patrols", "Патрули"], quest: ["Nearby quests", "Задания рядом"], danger: ["High priority", "Особое внимание"],
};
export type Layer = keyof typeof layers;

export function encounterStart(slug: string, stop: Stop) {
  const point = startPoint(slug, stop);
  if (!point || point.x !== stop.x || point.y !== stop.y) return;
  const near = point.samples.filter(([, x, y]) => Math.hypot((x - point.x) * 1.5, y - point.y) <= 3);
  return { event: "encounter" in point, nearby: near.length, total: point.samples.length };
}

// Map 3001, client 71139. Keep summon controls separate from creature sightings.
const terracePanels = new Set(["1:16.25:70.31:Cinder", "1:11.66:16.46:Snowtalon", "1:53.76:22.08:Vitrix", "1:44.17:71.32:Bolt"]);
const terraceSightings = new Set(["1:43.38:36.07:Ravasaur Stalker", "1:45.3:36.47:Ravasaur Hunters"]);

// A moved pin or a different lead NPC needs a new check.
export function positionSource(slug: string, stop: Stop) {
  const key = [stop.floor, stop.x, stop.y, stop.units[0].name].join(":");
  if (slug === "scholomance" && key === "4:40.62:87.43:Kormok") return "kormokSummonMarker";
  if (slug === "dire-maul" && key === "6:35.03:57.78:Lord Hel'nurath") return "dreadsteedRitualMarker";
  if (slug === "dire-maul" && key === "3:44.82:78.17:Guard Fengus") return "archivedPatrolMarker";
  if (slug === "wailing-caverns" && key === "2:82.85:69.1:Druid of the Fang") return "archivedPatrolMarker";
  if (slug === "gnomeregan" && key === "4:44.01:58.78:Dark Iron Ambassador") return "archivedPatrolMarker";
  if (slug === "shapers-terrace") {
    if (terracePanels.has(key)) return "summonPanelMarker";
    if (terraceSightings.has(key)) return "sightingMarker";
  }
  if (encounterStart(slug, stop)) return "encounterMarker";
  const patrol = patrolSighting(slug, stop);
  if (patrol && patrol.x === stop.x && patrol.y === stop.y) return "roamingMarker";
  if (combatPositions[slug as keyof typeof combatPositions]?.includes(key)) return "loggedMarker";
  if (positions[slug as keyof typeof positions]?.includes(key)) return "archivedMarker";
  return stop.routeAnchor ? "routeMarker" : "approximateMarker";
}

export function hasPositionMatch(slug: string, stop: Stop) {
  const kind = positionSource(slug, stop);
  return kind !== "approximateMarker" && kind !== "routeMarker";
}
