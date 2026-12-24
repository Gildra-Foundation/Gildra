/** The maps Farsight shows: painted pictures cut into tiles, each at its place inside a wider one. Types only. */

/** [x0, y0, x1, y1]. */
export type Rect = [number, number, number, number];

/**
 * What a map is to the reader: `cosmic` a chart of worlds (each opens through a round portal), `world`, `continent`,
 * `zone` (a region or a city), `micro` and `orphan` (a floor or a cave: never opened by zooming over its surface),
 * `dungeon`. The kind decides how a map frames, blends into the wider one and hands over to its places.
 */
export type MapType = "cosmic" | "world" | "continent" | "zone" | "dungeon" | "micro" | "orphan";

/** A box of a picture (0..1 of it), alone or with the map it names. */
type PaintedBox = Rect | { box?: Rect; rect?: Rect; labelFor?: number | string | null };

/**
 * A picture as a pyramid of tiles: level z = 0 is the whole picture in one tile, z = `maxZoom` its native size
 * `width × height`; a level is ceil(width / 2^(maxZoom − z)) wide. `url` has {id} {z} {x} {y} placeholders. Edge
 * tiles may be smaller than `tileSize` or padded to it.
 */
export type MapArt = {
  width: number; height: number; tileSize: number; maxZoom: number; url: string;
  /** The words painted into it: they give way where a place opens over them (see `painted.ts`). */
  paintedLabels?: PaintedBox[];
  /** Frames, crests and corner pieces painted into it, same forms. */
  decor?: PaintedBox[];
  /** The picture names its places itself (for the page). */
  namesPainted?: boolean;
  /** Its painted words are in the reader's language (for the page; the engine draws it either way). */
  localized?: boolean;
};

/** Deep-zoom ground: a second pyramid drawn over the painted map once that runs out of detail. */
type Ground = {
  /** Address of a JSON {z: ["x_y", …]} of the tiles there are: only those are asked for. */
  index?: string;
  /** The same of the tiles there are not (used without an index). */
  empty?: string;
  /** "#rrggbb" under the tiles, where none exists or one is see-through. */
  ocean?: string;
};
/** The ground as the data gives it: `rect` in the map's 0..1 space (may reach past it), `v` its encoding version. */
export type MapTerrain = MapArt & Ground & { rect: Rect; v?: string };

/** A map placed in atlas space, where the top map spans x 0..1 (`placeMaps` makes them). */
export type AtlasMap = {
  id: number;
  slug: string;
  type: MapType;
  name: string;
  parent: number | null;
  children: number[];
  /** Its box in atlas space (from the parent's rect). */
  box: Rect;
  /** Where the art is drawn: the box, or the art fitted inside it when the aspect differs. */
  frame: Rect;
  art: MapArt | null;
  depth: number;
  /** The map has a page of its own (for the page around the engine). */
  page: boolean;
  /** Shown inside a round portal while it fades in (worlds on a cosmic map). */
  portal: boolean;
  /** A picture of the map's own area inside its art (white): the rest shows the maps around it. */
  mask?: string;
  /** Its deep-zoom ground, with its box in atlas space. */
  terrain?: Ground & { art: MapArt; frame: Rect };
  /** No ground is known under this map: none is drawn over it, not even an ancestor's. */
  noTerrain?: boolean;
  /** The main map of the place this one is another picture of (a phase, an earlier or later picture). */
  samePlace?: number;
  placeRole?: "floor" | "phase" | "successor" | "predecessor" | "alternate" | "aggregate";
  /** The versions this picture of the place stands for. */
  activeFrom?: string;
  activeTo?: string;
};

/** The maps of another moment, as the difference from today's: `only` = the ids that were there unchanged (null: all), `own` = maps placed or drawn differently. */
export type MapEra = { only: number[] | null; own: AtlasMap[] };
