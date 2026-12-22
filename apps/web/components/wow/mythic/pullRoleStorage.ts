/** The reader's role on its own: the pages read it before (and often without) the player catalogue. */
export type PullRoleSelection = "tank" | "healer" | "dps" | "all";
export const pullRoleStorageKey = "gildra:mythic:pull-role";

export function parsePullRole(value: unknown): PullRoleSelection {
  return value === "tank" || value === "healer" || value === "dps" ? value : "all";
}
