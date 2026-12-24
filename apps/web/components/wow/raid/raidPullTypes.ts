import type { GuideText } from "@/lib/data/wow/raid/guide.types";
import type { RouteAction } from "./raidRoute.types";
import type { RaidProgression } from "./raidProgression";

export type RaidPullRole = "tank" | "healer" | "dps";
export type RaidMapImage = { id: string; name: GuideText; src: string; width: number; height: number; sourceURL?: string };
export type RaidMapPin = { bossSlug: string; x: number; y: number; coordinateKind?: string };
export type RaidMapAtlas = {
  floors: (RaidMapImage & { pins: RaidMapPin[];  })[];
  arenas: Record<string, RaidMapImage[]>;
  sources: { title: string; url: string }[];
  progression?: RaidProgression;
};
export type RaidPullEnemy = {
  name: GuideText;
  count?: number;
  npcId?: number;
  priority: "critical" | "high" | "normal" | "boss";
  note?: GuideText;
  artwork?: string;
};
export type RaidPullAbility = {
  spellId?: number;
  name: GuideText;
  icon?: string;
  caster?: GuideText;
  action?: RouteAction;
  roles: RaidPullRole[];
  effect?: GuideText;
  response?: GuideText;
  heroic?: GuideText;
  heroicOnly?: boolean;
};
export type RaidEncounterDiagram = {
  layout: "circle" | "grid" | "lane" | "split" | "ring";
  markers: { kind: "boss" | "add" | "objective" | RaidPullRole | "group"; x: number; y: number; label: GuideText }[];
  zones: { kind: "danger" | "safe" | "soak" | "wall"; x: number; y: number; width: number; height: number; label: GuideText; rotate?: number }[];
};
export type RaidPull = {
  id: string;
  kind: "trash" | "boss" | "rally";
  title: GuideText;
  area?: GuideText;
  x: number;
  y: number;
  call: GuideText;
  direction?: GuideText;
  steps: GuideText[];
  next?: GuideText;
  bossSlug?: string;
  enemies: RaidPullEnemy[];
  abilities: RaidPullAbility[];
  roles: Record<RaidPullRole, GuideText[]>;
};
export type RaidPullPlan = {
  encounter?: { bossSlug: string; summary: GuideText; diagrams: Record<string, RaidEncounterDiagram> };
  slug: string;
  name: GuideText;
  artwork: string;
  atlas?: RaidMapAtlas;
  routePath: string;
  entrance: { x: number; y: number };
  pulls: RaidPull[];
  bosses: { slug: string; name: GuideText; artwork?: string; x: number; y: number }[];
  note: GuideText;
  coverage: "route-draft" | "encounters";
  sources: { title: string; url: string }[];
};
