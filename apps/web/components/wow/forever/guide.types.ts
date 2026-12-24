import type { Lang } from "@/lib/i18n-paths";

export type InstanceMap = { src: string; width: number; height: number; lines?: string[]; label?: Partial<Record<Lang, string>> };

type Localized = Record<Lang, string>;
export type DungeonGuide = {
  entrance: Localized;
  preparation?: Localized[];
  route?: { title: Localized; description: Localized; bosses: string[] }[];
  map: string;
  maps?: InstanceMap[];
  viewBox?: string;
  bosses: { name: string; nameRu?: string; portrait?: string; preparation?: Localized[]; mechanics?: { name: string; nameRu?: string; response: Localized; icon?: string; audience?: Localized; roles?: ("tank" | "healer" | "dps")[] }[] }[];
  trash?: { name: string; portrait?: string; ability: string; response: Localized }[];
  sources: string[][];
};

export type Unit = { name: string; label: string; portrait: string; count: number; skills: {
  ability: string; icons: string[]; label: string; advice: string; roles: string[];
}[] };
export type Point = { x: number; y: number; floor: number };
/** What stands behind a number on the map: who is pulled and what to do about them. */
export type Stop = Point & {
  patrol?: string; routeAnchor?: boolean; encounter?: number; kind: "boss" | "classic" | "area"; units: Unit[]; notes: string[];
};

// Keep the search payload compact. The full item records and models belong to the guide.
export type GuideHit = [name: string, alias: string, anchor: string];
export type ItemHit = [id: number, name: string, alias: string, source: string, label: string, slot: number, level: number];
export type GuideIndex = { route: [string,number][]; time: string; hits: GuideHit[]; items: ItemHit[] };
