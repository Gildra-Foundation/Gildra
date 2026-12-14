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

// A moved pin or a different lead NPC needs a new check.
export function positionSource(slug: string, stop: Stop) {
  const key = [stop.floor, stop.x, stop.y, stop.units[0].name].join(":");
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
