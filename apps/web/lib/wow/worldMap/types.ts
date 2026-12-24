import type { MapArt as Picture, MapTerrain, MapType, Rect } from "@gildra/farsight/maps";

/**
 * The world map data contract (apps/web/data/wow/map/*.json), written by the
 * map data pipeline and read by the /wow/map viewer. Client-safe types only.
 * How a picture is cut into tiles: `MapArt` of the map engine (packages/farsight).
 */
type Words = { en: string; ru: string };
export type { MapTerrain, MapType, Rect };
export type MapArt = Picture & {
  /** The same picture from the Russian client (names painted in Russian), same tiling. */
  urlRu?: string;
};

export type MapRecord = {
  id: number;
  slug: string;
  name: Words;
  type: MapType;
  parentId: number | null;
  children: number[];
  rectInParent: Rect | null;
  art: MapArt | null;
  /** The map's own area (white) inside its art: a single-channel picture of the art's aspect. */
  mask?: string;
  terrain?: MapTerrain;
  /** Another map of the same place (a phase, a later or earlier picture): the place's main map id. */
  samePlaceAs?: number;
  placeRole?: "floor" | "phase" | "successor" | "predecessor" | "alternate" | "aggregate";
  /** The patches this picture of the place stands for (phases, successors, predecessors). */
  activeFrom?: string;
  activeTo?: string;
  /** Set by an era whose override clears this map's terrain (`terrain: null`): no ground is known under it then — not even an ancestor's. */
  noTerrain?: boolean;
};

export type PoiKind = "capital" | "city" | "town" | "flight" | "portal" | "dungeon" | "raid" | "delve" | "zone-label";
export type PoiRecord = {
  id: string | number;
  mapId: number;
  kind: PoiKind;
  name: Words;
  x: number;
  y: number;
  faction?: "alliance" | "horde" | "neutral";
  href?: string;
  /** Flight masters this one connects to (ids of other `flight` POIs), when the data has them. */
  routes?: Array<string | number>;
  /** The map this point opens (a capital's own city map). */
  targetMapId?: number;
};

/** Per-era picture of a map: other art, the current art, or absent in that era. */
type EraMapOverride = MapArt | "unchanged" | null | {
  art?: MapArt | null; rectInParent?: Rect | null; name?: Words; parentId?: number | string | null; children?: Array<number | string>;
  mask?: string | null; terrain?: MapTerrain | null;
  /** The map did not exist in that era (nor its points). */
  absent?: boolean;
} | MapRecord;
export type PatchRange = [string, string] | { from: string; to: string | null };
/** An era of the art (eras.json): the game's maps as a client of that time drew them. */
export type EraRecord = {
  id: string;
  name: Words;
  expansion: string;
  patchRange: PatchRange;
  source?: { product: string; build: string };
  maps?: Record<string, EraMapOverride>;
  /** A phase of a few maps inside the parent era's time. */
  inherits?: string;
  rootMapId?: number;
  /** That client's points (replace the current ones). */
  pois?: PoiRecord[];
  /** Maps another map of the same place stands for at the era's start: not drawn, nor their points. */
  inactive?: number[];
};
/** An era of the timeline (eras-meta.json): one per expansion. */
type EraMeta = {
  id: string;
  name: Words;
  expansion: string;
  patchRange: PatchRange;
  years?: { from: number; to: number | null };
  accent?: string;
};

export type EventLink = { href: string; label?: Words };
type EventRecord = {
  id: string;
  eraId: string;
  patch: string;
  year?: number;
  title: Words;
  summary: Words;
  mapId: number;
  x: number;
  y: number;
  beforeEraId?: string;
  afterEraId?: string;
  links?: Array<EventLink | string>;
  kind?: string;
  changedMapIds?: number[];
};

export type WorldMapData = {
  maps: MapRecord[]; pois: PoiRecord[]; eras: EraRecord[]; eraMeta?: EraMeta[]; events: EventRecord[];
  /** The terrain pyramids' encoding version (terrain-manifest.json `version`): put in their URLs, so a re-encode reaches every cache. */
  terrainVersion?: string;
};
