import type { Run } from "./dungeonHistory";

/** What a dungeon page keeps in the browser. Broken or foreign text reads as nothing saved. */
export const runKey = (slug: string) => `forever:run:v1:${slug}`;
export const partyRoleKey = "forever:party-role:v1";
export const starsKey = (scope: string) => `${scope}:starred-dungeons:v1`;

export type PartyRole = "all" | "tank" | "healer" | "dps";
const roles: PartyRole[] = ["all", "tank", "healer", "dps"];

const fresh: Run = { done: [] };
const noStars: string[] = [];
function json(raw: string | null) {
  try { return JSON.parse(raw ?? "null"); } catch { return null; }
}
const isNumbers = (value: unknown): value is number[] => Array.isArray(value) && value.every(Number.isSafeInteger);

export function parseRun(raw: string | null): Run {
  const value = json(raw);
  return isNumbers(value?.done) ? value : fresh;
}
export function parseStars(raw: string | null): string[] {
  const value = json(raw);
  return Array.isArray(value) && value.every(slug => typeof slug === "string") ? value : noStars;
}
/** The role is kept as its number in a list. */
export function parseRole(raw: string | null): PartyRole {
  const value = json(raw);
  return isNumbers(value) ? roles[value[0]] ?? "all" : "all";
}
export const roleText = (role: string) => JSON.stringify([Math.max(0, roles.indexOf(role as PartyRole))]);
