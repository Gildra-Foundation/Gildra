import "server-only";
import { guides, getMythicCombatReview } from "@/lib/data/wow/mythicCombat.server";
import { getMythicSourceReview } from "@/lib/data/wow/mythicReviews.server";

import type { DungeonRoute } from "@/lib/data/wow/mythic/dungeonRoutes";
import type { DungeonCombatIntel } from "./dungeonCombatIntel.types";

/** Everything known about one dungeon's fights: the reviewed abilities, the field guide and the route on the map. */
export function getDungeonCombatIntel(dungeon: Pick<DungeonRoute, "slug">): DungeonCombatIntel {
  return { guide: guides[dungeon.slug], reviewed: getMythicCombatReview(dungeon.slug), ...getMythicSourceReview(dungeon.slug) };
}
