import type { GuideText } from "@/lib/data/wow/raid/guide.types";
import type { RaidSlug } from "@/lib/data/wow/raid/midnightRaidData";

export type RouteAction = "interrupt" | "move" | "defensive" | "dispel" | "focus" | "stop";

export type RaidRouteAbility = {
  spellId: number;
  casterNpcId?: number;
  name: GuideText;
  action: RouteAction;
  effect: GuideText;
  response: GuideText;
};

export type RaidRouteEnemy = {
  npcId?: number;
  name: GuideText;
  count?: number;
  priority: "critical" | "high" | "normal";
  note?: GuideText;
};

export type RaidRoutePull = {
  id: string;
  order: number;
  x: number;
  y: number;
  destinationBoss: number;
  title: GuideText;
  area: GuideText;
  danger: "low" | "medium" | "high";
  direction: GuideText;
  call: GuideText;
  enemies: RaidRouteEnemy[];
  abilities: RaidRouteAbility[];
  steps: GuideText[];
  next: GuideText;
  roles?: Record<"tank" | "healer" | "dps", GuideText[]>;
};

type RaidRouteBossNode = {
  bossIndex: number;
  x: number;
  y: number;
};

export type RaidRouteGuide = {
  raid: RaidSlug;
  routePath: string;
  alternatePaths?: string[];
  entrance: { x: number; y: number };
  bosses: RaidRouteBossNode[];
  pulls: RaidRoutePull[];
  note: GuideText;
  source: string;
};
