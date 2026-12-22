import type { CounterKind, GuideText } from "@/lib/data/wow/raid/voidspireVideoGuide";
import type { GuideRole } from "@/lib/data/wow/raid/voidspireRoleTactics";
import type { RaidHubSlug } from "./raidHubData";
import type { RaidMechanicTag } from "./raidGuideTags";
import type { RaidMapImage, RaidMapPin, RaidPull } from "./raidPullTypes";

export type { CounterKind, GuideRole, GuideText };
export type RaidLocale = "ru" | "en";

export type RaidGuidePriority = { title: GuideText; body: GuideText; heroicBody?: GuideText; mechanic: string };

export type RaidGuideMechanic = {
  id: string;
  name: GuideText;
  icon?: string;
  spellId?: number;
  tags: readonly RaidMechanicTag[];
  /** The stages of the fight it belongs to, when the guide names them. */
  stages?: GuideText[];
  signal: GuideText;
  response: GuideText;
  heroic?: GuideText;
  heroicOnly?: boolean;
  roleActions?: Partial<Record<GuideRole, GuideText>>;
  counters: CounterKind[];
  counterRoles: GuideRole[];
  /** Who casts it: the enemy to interrupt. */
  casters?: GuideText[];
};

export type RaidGuideStep = { id: string; title: GuideText; when?: GuideText; body: GuideText; heroicBody?: GuideText; heroic?: GuideText; next?: GuideText };

export type RaidGuideRoleAdvice = { label: GuideRole | "dps"; roles: readonly GuideRole[]; position?: GuideText; actions: GuideText[]; heroic?: GuideText };

export type RaidGuideArenaView = RaidMapImage & { kind: "arena" | "map"; pins: RaidMapPin[] };

export type RaidGuideArena = {
  title: GuideText;
  views: RaidGuideArenaView[];
  intro?: GuideText;
  /** A relation of places or groups in one line: "Skeletons → Intercept → Well". */
  relation?: GuideText;
  steps: { id: string; title: GuideText; body: GuideText }[];
  notes: { text: GuideText; heroicOnly?: boolean }[];
  caption?: GuideText;
  heroicCaption?: GuideText;
};

export type RaidGuideEnemy = {
  id: string;
  npcId?: number;
  name: GuideText;
  portrait?: string;
  portraitPosition?: string;
  label?: GuideText;
  /** Its spells by name, when the guide lists them without IDs. */
  spells?: GuideText;
  description: GuideText;
  action?: GuideText;
  death?: GuideText;
  heroicOnly?: boolean;
  cast?: { spellId: number; name: GuideText; description: GuideText; action: GuideText; interrupt: boolean };
};

export type RaidGuideBoss = {
  id: string;
  name: GuideText;
  image?: string;
  goal: GuideText;
  before?: GuideText;
  heroicOnly?: boolean;
  priorities: RaidGuidePriority[];
  mechanics: RaidGuideMechanic[];
  flow: RaidGuideStep[];
  roles: RaidGuideRoleAdvice[];
  arena: RaidGuideArena;
  enemies: RaidGuideEnemy[];
  video?: { url: string; author: string };
};

export type RaidGuideFloor = RaidMapImage & { pins: RaidMapPin[]; path: string; markers: { pull: string; index: number; x: number; y: number }[]; links: { id: string; from: RaidMapPin; to: RaidMapPin }[] };

export type RaidGuideRoute = {
  floors: RaidGuideFloor[];
  note?: GuideText;
  lieutenants: { npcId: number; name: GuideText; note: GuideText }[];
  /** Trash pulls in order; empty where no reviewed route exists. */
  pulls: RaidPull[];
};

export type RaidGuideData = {
  slug: RaidHubSlug;
  name: GuideText;
  location: GuideText;
  accent: string;
  art: string;
  artPosition?: string;
  bosses: RaidGuideBoss[];
  route?: RaidGuideRoute;
};
