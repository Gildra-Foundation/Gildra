import type { ReviewedAbility } from "@/lib/data/wow/mythicCombat.types";

export type CastAction = ReviewedAbility["action"];
export type CastRole = ReviewedAbility["role"];

/** One enemy ability in the page's language. */
export type Cast = {
  id: number;
  name: string;
  action: CastAction;
  role: CastRole;
  /** What to do about it, one sentence. */
  response: string;
  /** Range and cast time from the game data. */
  fact?: string;
  icon?: string;
  /** Library page of the spell. */
  href?: string;
};

export type Unit = {
  id: number;
  name: string;
  portrait?: string;
  /** Model for the 3D view. */
  displayId?: number;
  /** Journal encounter of a boss. */
  boss?: number;
  note?: string;
  casts: Cast[];
};

/** One marker of the map: a pull of the route, or a spawn group when the dungeon has no usable route. */
export type Pull = {
  x: number;
  y: number;
  boss: boolean;
  patrol: boolean;
  /** Share of the enemy forces, %. */
  forces: number;
  /** Forces after this pull, %. */
  total: number;
  enemies: { unit: number; count: number }[];
};

export type LootItem = {
  id: number;
  name: string;
  href?: string;
  boss: number;
  slot: LootSlot;
  stats: string[];
  /** Specializations that can use the item. */
  specs: number[];
};
export type LootSlot =
  | "HEAD" | "NECK" | "SHOULDER" | "BACK" | "CHEST" | "WRIST" | "HANDS" | "WAIST" | "LEGS" | "FEET"
  | "FINGER_1" | "TRINKET_1" | "MAIN_HAND" | "OFF_HAND";

export type BossEntry = { id: number; name: string; href?: string; units: number[]; pull?: number };
/** One row of the enemy list; `also` holds the other NPC IDs of the same enemy. */
export type EnemyEntry = { unit: number; also: number[]; pulls: number[]; level?: number; health?: number; control: string[] };

/** Everything one dungeon page shows, in one language. A dungeon without a kind of data leaves its list empty. */
export type DungeonPageModel = {
  mapImage: string;
  /** False: the markers are spawn groups and their numbers are not an order. */
  ordered: boolean;
  pulls: Pull[];
  units: Record<number, Unit>;
  bosses: BossEntry[];
  enemies: EnemyEntry[];
  loot: LootItem[];
  bloodlust?: string;
  /** Forces needed for 100%. */
  forces: number;
  routeUrl: string;
};
