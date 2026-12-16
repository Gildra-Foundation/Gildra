import type { RaidId } from "./raidInfo";

export const roles = ["tank", "healer", "dps"] as const;
export const composition = {
  "barrow-deeps": { tank: 2, healer: 2, dps: 6 },
  "hyjal-summit": { tank: 3, healer: 4, dps: 13 },
  "onyxias-lair": { tank: 3, healer: 8, dps: 29 },
} satisfies Record<RaidId, Record<typeof roles[number], number>>;
