import type { AtlasMap, MapArt, MapTerrain, MapType, Rect } from "./maps";

/**
 * Lays maps out in atlas space. Children hang by `parentId` and `rectInParent`; the top map of each hierarchy spans
 * x 0..1 and y 0..height/width; maps that hang nowhere stand side by side, far apart, so one camera can travel
 * between all of them. Pure, unit-tested.
 */
export type MapSource = Pick<AtlasMap, "id" | "type" | "name" | "art"> & Partial<Pick<AtlasMap, "slug" | "mask" | "noTerrain" | "placeRole" | "activeFrom" | "activeTo">> & {
  parentId: number | null;
  /** [x0, y0, x1, y1], 0..1 in the parent's picture. */
  rectInParent: Rect | null;
  /** Read only for the parents named in `explicit`. */
  children?: number[];
  terrain?: MapTerrain;
  samePlaceAs?: number;
};

export type PlaceOptions = {
  /** Frames for tops that exist elsewhere: another moment's world sits where today's sits, so the camera keeps its place. */
  anchors?: ReadonlyMap<number, AtlasMap>;
  /** Atlas x of the first top without an anchor. */
  offset?: number;
  /** The one top shown (with those of `tops`); a map whose parent is missing is left out then. */
  root?: number | null;
  tops?: ReadonlySet<number>;
  /** Parents whose `children` list says which maps hang there; elsewhere every map naming the parent does. */
  explicit?: ReadonlySet<number>;
  /** Put into the ground tiles' addresses (`?v=`), so a re-encoded pyramid reaches every cache. */
  terrainVersion?: string;
};

const ROOT_GAP = 3;
/** Tops come in this order. A dungeon is not part of the atlas. */
const DRAWN: MapType[] = ["cosmic", "world", "continent", "zone", "micro", "orphan"];
const isUrl = (value: unknown): value is string => typeof value === "string" && value !== "";

export const validArt = (art: MapArt | null | undefined): art is MapArt =>
  Boolean(art && art.width > 0 && art.height > 0 && art.tileSize > 0 && art.maxZoom >= 0 && isUrl(art.url));
export const validRect = (rect: Rect | null | undefined): rect is Rect =>
  Array.isArray(rect) && rect.length === 4 && rect.every(Number.isFinite) && rect[2] > rect[0] && rect[3] > rect[1];
export const validTerrain = (terrain: MapTerrain | null | undefined): terrain is MapTerrain => Boolean(terrain && validArt(terrain) && validRect(terrain.rect));

/** An address with the encoding version (`?v=`): a re-encoded pyramid gets new addresses, no cache keeps the old tiles. */
export const versioned = (url: string, v: string | undefined) => (v && /^[\w.-]{1,40}$/.test(v) ? `${url}${url.includes("?") ? "&" : "?"}v=${v}` : url);

const within = (frame: Rect, [x0, y0, x1, y1]: Rect): Rect => {
  const w = frame[2] - frame[0], h = frame[3] - frame[1];
  return [frame[0] + x0 * w, frame[1] + y0 * h, frame[0] + x1 * w, frame[1] + y1 * h];
};

/** A map's ground with its box in atlas space. */
function terrainOf(t: MapTerrain | undefined, frame: Rect, version?: string): AtlasMap["terrain"] {
  if (!validTerrain(t)) return undefined;
  const v = typeof t.v === "string" ? t.v : version;
  return {
    art: { width: t.width, height: t.height, tileSize: t.tileSize, maxZoom: t.maxZoom, url: versioned(t.url, v) },
    frame: within(frame, t.rect),
    ...(isUrl(t.index) ? { index: versioned(t.index, v) } : {}),
    ...(isUrl(t.empty) ? { empty: versioned(t.empty, v) } : {}),
    ...(typeof t.ocean === "string" && /^#[0-9a-f]{6}$/i.test(t.ocean) ? { ocean: t.ocean } : {}),
  };
}

/** The art fitted into a box, centred, when their aspect ratios differ by more than 4%. */
function fitFrame(box: Rect, art: MapArt | null): Rect {
  if (!art) return box;
  const bw = box[2] - box[0], bh = box[3] - box[1];
  const aspect = art.width / art.height;
  if (Math.abs(bw / bh / aspect - 1) < 0.04) return box;
  const w = Math.min(bw, bh * aspect), h = w / aspect;
  const cx = (box[0] + box[2]) / 2, cy = (box[1] + box[3]) / 2;
  return [cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2];
}

export function placeMaps(sources: Iterable<MapSource>, { anchors, offset = 0, root = null, tops, explicit, terrainVersion }: PlaceOptions = {}): Map<number, AtlasMap> {
  const usable = new Map<number, MapSource>();
  for (const map of sources) if (DRAWN.includes(map.type) && validArt(map.art)) usable.set(map.id, map);
  const parentOf = (map: MapSource) => (map.parentId !== null && validRect(map.rectInParent) ? usable.get(map.parentId) : undefined);
  const kids = new Map<number, MapSource[]>();
  for (const map of usable.values()) {
    const parent = parentOf(map);
    if (!parent || (explicit?.has(parent.id) && !parent.children?.includes(map.id))) continue;
    const list = kids.get(parent.id);
    if (list) list.push(map); else kids.set(parent.id, [map]);
  }

  const placed = new Map<number, AtlasMap>();
  const place = (source: MapSource, box: Rect, depth: number, portal: boolean, frame = fitFrame(box, source.art)) => {
    const node: AtlasMap = {
      id: source.id, slug: source.slug ?? String(source.id), type: source.type, name: source.name,
      parent: depth === 0 ? null : source.parentId, children: [], box, frame, art: source.art, depth,
      page: false, portal,
      ...(isUrl(source.mask) ? { mask: source.mask } : {}),
      ...(typeof source.samePlaceAs === "number" && source.samePlaceAs !== source.id ? { samePlace: source.samePlaceAs } : {}),
      ...(source.placeRole ? { placeRole: source.placeRole } : {}),
      ...(typeof source.activeFrom === "string" ? { activeFrom: source.activeFrom } : {}),
      ...(typeof source.activeTo === "string" ? { activeTo: source.activeTo } : {}),
      ...(source.noTerrain ? { noTerrain: true } : {}),
    };
    const terrain = terrainOf(source.terrain, frame, terrainVersion);
    if (terrain) node.terrain = terrain;
    placed.set(source.id, node);
    for (const child of (kids.get(source.id) ?? []).sort((a, b) => a.id - b.id)) {
      if (placed.has(child.id)) continue;
      node.children.push(child.id);
      place(child, within(frame, child.rectInParent as Rect), depth + 1, source.type === "cosmic");
    }
  };

  const hanging = [...usable.values()].filter((map) => !parentOf(map)).sort((a, b) => DRAWN.indexOf(a.type) - DRAWN.indexOf(b.type) || a.id - b.id);
  let x = offset;
  // (Then the rest: maps whose parents hang from each other in a ring, or that an explicit list left out.)
  for (const top of [...hanging, ...usable.values()]) {
    if (placed.has(top.id) || (root !== null && top.id !== root && !tops?.has(top.id))) continue;
    // Beside a root, a top stands where it stood only if it is that root.
    const anchor = root !== null && top.id !== root ? undefined : anchors?.get(top.id);
    if (anchor) { place(top, anchor.box, 0, false, anchor.frame); continue; }
    const art = top.art as MapArt;
    place(top, [x, 0, x + 1, art.height / art.width], 0, false);
    x += 1 + ROOT_GAP;
  }
  return placed;
}
