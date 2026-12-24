import type { AtlasMap, MapArt } from "./maps";
import { clamp, scaleBox, smoothstep, type Box } from "./camera";
import type { Exclude } from "./compose";
import type { DrawParams, MapRenderer } from "./gl";
import type { Grade } from "./grade";
import { featherInsetOf, featherOf, levelFor, maskFeatherOf, sharpenOf, smoothOf } from "./lod";
import type { MapView } from "./mapView";
import { Once } from "./once";
import { analysePaper } from "./paper";
import { usesMask } from "./sets";
import type { TileTest } from "./terrainIndex";
import { fadeIn, levelSize, levelTiles, tileUrl, wholeTile, type TileStore } from "./tiles";
import type { FrameState } from "./types";
import type { Patch } from "./words";

export type ArtStyle = {
  alpha: number; light?: number; cloud?: number; water?: number; corner?: number; holes?: Box[]; patches?: Patch[];
  /** A continent's ground, not a map's own picture. */
  terrain?: boolean;
  /** Which of its tiles there are (all, unless given). */
  exists?: TileTest;
  /** Drawn into a layer this many times smaller than the screen. */
  levelScale?: number;
  /** Width of the soft edge (1 = as usual). */
  edge?: number;
  maskStrength?: number;
  /** Only its own land: drawn through its mask or not at all (not before the mask is in). */
  ownLand?: boolean;
  /** Device-px box under the solid part of the map in view: tiles wholly inside it are neither drawn nor asked for. */
  hidden?: Box;
  /** The rectangle it gives way over: the map in view's (a neighbour), a phase's without ground (the terrain). */
  exclude?: Exclude | null;
  /** Unsharp at its finest level once magnified past it (the map in view, the terrain). */
  sharp?: boolean;
  grade?: Grade | null;
  /** The holes are where this picture comes in first (the terrain over the painted words it replaces), at this opacity. */
  holeFill?: number;
  /** A flat colour under the picture inside its rect (a terrain's sea). */
  ocean?: string;
};

/** The level of a picture its size on screen needs, and the tiles of it in the part shown (device px). */
type Grid = { on: Box; w: number; h: number; z: number; levelW: number; levelH: number; pxW: number; pxH: number; tx0: number; ty0: number; tx1: number; ty1: number };
/** The ground's tiles are drawn with mipmaps. */
const GROUND_TILE = { mip: true };
/** Tiles there, needed, and there or drawn from a coarser level meanwhile. */
type Count = { ready: number; total: number; covered: number };

/**
 * Draws one picture (a map's art or a terrain): the tiles of the level its
 * size on screen needs (a coarser one inside a blurred layer), each over the
 * best coarser tile already loaded until it fades in.
 */
export class ArtPainter {
  /** Tiles the frame drew so far, and those of them that were loaded (one still loading is drawn from a coarser one meanwhile). */
  drawn = 0;
  loaded = 0;
  private readonly view: MapView;
  private readonly renderer: MapRenderer;
  private readonly tiles: TileStore;
  private readonly frame: FrameState;
  private readonly papers: Once<[number, number, number]>;

  constructor(view: MapView, renderer: MapRenderer, tiles: TileStore, frame: FrameState, ready: () => void) {
    this.view = view;
    this.renderer = renderer;
    this.tiles = tiles;
    this.frame = frame;
    this.papers = new Once(ready);
  }

  /** A map's smallest level is in; loaded or given up on. */
  ready(map: AtlasMap) { return Boolean(map.art && this.tiles.peek(wholeTile(map.art, map.id))); }
  settled(map: AtlasMap) { return !map.art || this.tiles.settled(wholeTile(map.art, map.id)); }

  /** Only asks for the tiles a picture needs there. */
  ask(map: AtlasMap, art: MapArt, screen: Box, clip: Box, style: Pick<ArtStyle, "terrain" | "exists" | "levelScale"> = {}): Count {
    const grid = this.grid(art, screen, clip, style.levelScale);
    if (!grid) return { ready: 0, total: 0, covered: 0 };
    if (!style.terrain && map.mask && usesMask(map) && this.tiles.get(map.mask, map.depth * 0.5 - 0.5).texture) this.paperOf(map, art);
    return this.each(map, art, grid, style, null);
  }

  draw(map: AtlasMap, art: MapArt, screen: Box, clip: Box, style: ArtStyle) {
    const grid = this.grid(art, screen, clip, style.levelScale);
    if (!grid) return;
    const { terrain = false, exclude = null, maskStrength = 1, water = 0, alpha } = style;
    const { on, w, h } = grid, { dpr } = this.view;
    // A mask blends a map into the one under it; a top map has nothing under it.
    // A world's or continent's land mask does not cut it out (its own sea blends by the soft edge): it keeps the water shimmer off land.
    const ownLand = Boolean(style.ownLand && map.mask), masked = ownLand || usesMask(map);
    const land = !masked && water > 0 && (map.type === "continent" || map.type === "world" || map.type === "cosmic");
    const tile = !terrain && map.mask && (masked || land) ? this.tiles.get(map.mask, map.depth * 0.5 + (land ? 4 : -0.5) + (exclude ? 6 : 0)) : null;
    const mask = tile?.state === "ready" && maskStrength > 0.02 ? tile.texture : null;
    // Its own land or nothing: until the mask is in, its tiles are only asked for.
    if (ownLand && !mask) { this.each(map, art, grid, style, null); return; }
    // (Not needed for a neighbour's own land.)
    const paper = mask && !land && !exclude ? this.paperOf(map, art) : null;
    const params: DrawParams = {
      rect: on, uv: [0, 0, 1, 1], alpha, light: style.light, cloud: style.cloud, water, corner: style.corner, holes: style.holes, exclude,
      grade: style.grade, holeFill: style.holeFill, art: on,
      // The terrain fades at the edge of the part shown (the continent's picture), a map at its own art border.
      frame: scaleBox(clip, dpr),
      feather: terrain ? featherOf((clip[2] - clip[0]) * dpr, (clip[3] - clip[1]) * dpr, dpr) * 0.6 : this.edge(map, w, h, style, mask !== null && !land && maskStrength > 0.98),
      portal: !terrain && map.portal && alpha < 0.999 ? portalOf(on, alpha) : null,
      mask: mask ? { texture: mask, rect: on, strength: maskStrength, land } : null,
      paper: paper ? [paper[0], paper[1], paper[2], 0.9] : null,
    };
    const sea = style.ocean ? this.renderer.solid(style.ocean) : null;
    if (sea) this.renderer.draw(sea, params);
    const { ready } = this.each(map, art, grid, style, params);
    if (ready && !terrain && style.patches?.length) this.patch(map, style.patches, params, alpha);
    // Next level for the middle of the view while nothing moves — and ahead of a zoom in.
    // (Not for a neighbour: the reader looks at the map in view.)
    if ((terrain || !exclude) && (!this.frame.moving || this.frame.zoomDir > 0) && grid.z < art.maxZoom && (style.levelScale ?? 1) === 1) this.askNext(map, art, grid, style);
  }

  private grid(art: MapArt, screen: Box, clip: Box, levelScale = 1): Grid | null {
    const { dpr } = this.view, { width, height } = this.renderer;
    const cx0 = Math.max(0, clip[0] * dpr), cy0 = Math.max(0, clip[1] * dpr), cx1 = Math.min(width, clip[2] * dpr), cy1 = Math.min(height, clip[3] * dpr);
    if (cx1 <= cx0 || cy1 <= cy0) return null;
    const on = scaleBox(screen, dpr), w = on[2] - on[0], h = on[3] - on[1];
    const z = levelFor(art, w / levelScale);
    const [cols, rows] = levelTiles(art, z), [levelW, levelH] = levelSize(art, z);
    const pxW = w / levelW, pxH = h / levelH;
    const column = (x: number) => clamp(Math.floor((x - on[0]) / pxW / art.tileSize), 0, cols - 1), row = (y: number) => clamp(Math.floor((y - on[1]) / pxH / art.tileSize), 0, rows - 1);
    return { on, w, h, z, levelW, levelH, pxW, pxH, tx0: column(cx0), ty0: row(cy0), tx1: column(cx1), ty1: row(cy1) };
  }

  /** Top maps have no edge to blend; a world opened from a chart of worlds softens its edge once open. */
  private edge(map: AtlasMap, w: number, h: number, { alpha, edge = 1 }: ArtStyle, masked: boolean): DrawParams["feather"] {
    const { dpr } = this.view;
    if (map.depth === 0) return 0;
    if (map.portal) return alpha > 0.98 ? featherOf(w, h, dpr) * 0.6 : 0;
    return masked ? maskFeatherOf(w, h, dpr) : [featherInsetOf(w, h), featherOf(w, h, dpr) * edge];
  }

  /** Goes over the tiles of a picture's level in view: asks for them and, with `params` (one object for all of them), draws them. */
  private each(map: AtlasMap, art: MapArt, grid: Grid, { terrain = false, exists, exclude, hidden, sharp }: Partial<ArtStyle>, params: DrawParams | null): Count {
    const { tiles, renderer, frame } = this, { id } = map, { on, z, levelW, levelH, pxW, pxH } = grid, size = art.tileSize;
    const W = renderer.width, H = renderer.height, still = this.view.options.reducedMotion, alpha = params?.alpha ?? 0;
    // A neighbour's tiles come after the map in view's own.
    const later = !terrain && exclude ? 6 : 0, kind = terrain ? GROUND_TILE : undefined;
    // Its finest level magnified past its own size: sharpened (bilinear softness taken back), never drawn coarser.
    // (The terrain is softened there instead: see smoothOf.)
    const unsharp = sharp && z === art.maxZoom ? (terrain ? -smoothOf(pxW) : sharpenOf(pxW)) : 0;
    const count: Count = { ready: 0, total: 0, covered: 0 };
    // The whole picture at level 0 first: something to show while the details load.
    if (!exists || exists(0, 0, 0)) {
      count.total = 1;
      count.ready = count.covered = tiles.get(wholeTile(art, id), map.depth + later, kind).state === "ready" ? 1 : 0;
    }
    // Neighbouring tiles share the very same edge coordinates: the rasteriser then leaves neither a gap
    // nor a doubly blended line between them (an overlap would show where the map is see-through: masks, edges).
    const edgeX = (i: number) => (i * size >= levelW ? on[2] : on[0] + i * size * pxW), edgeY = (i: number) => (i * size >= levelH ? on[3] : on[1] + i * size * pxH);
    const rect: Box = [0, 0, 0, 0], uv: Box = [0, 0, 1, 1];
    if (params) { params.rect = rect; params.uv = uv; }
    for (let ty = grid.ty0; ty <= grid.ty1; ty++) {
      for (let tx = grid.tx0; tx <= grid.tx1; tx++) {
        // Ground with no tile there (open sea): nothing to ask for.
        if (exists && !exists(z, tx, ty)) continue;
        rect[0] = edgeX(tx); rect[1] = edgeY(ty); rect[2] = edgeX(tx + 1); rect[3] = edgeY(ty + 1);
        if (hidden && rect[0] >= hidden[0] && rect[1] >= hidden[1] && rect[2] <= hidden[2] && rect[3] <= hidden[3]) continue;
        const off = Math.hypot(rect[0] + (rect[2] - rect[0]) / 2 - W / 2, rect[1] + (rect[3] - rect[1]) / 2 - H / 2) / Math.max(W, H);
        const priority = 2 + map.depth * 0.5 + off * 4 + (terrain ? -0.5 : 0) + later;
        const tile = tiles.get(tileUrl(art, id, z, tx, ty), priority, kind), done = tile.state === "ready" || tile.state === "failed";
        // Its parent one level up comes first (a quarter of the bytes): a tile still loading — or fading in — is
        // drawn over a picture only twice as soft, never over the whole picture's smallest level (a flat-coloured
        // square that shows as a tone jump on a slow device).
        if (z > 0 && tile.state !== "ready" && (!exists || exists(z - 1, tx >> 1, ty >> 1))) tiles.get(tileUrl(art, id, z - 1, tx >> 1, ty >> 1), priority - 0.25, kind);
        count.total += 1;
        if (done) { count.ready += 1; count.covered += 1; }
        if (!params) {
          // (Not in yet, but drawn from a coarser level meanwhile: it shows, softer.)
          if (!done && this.coarser(art, id, z, tx, ty)) count.covered += 1;
          continue;
        }
        this.drawn += 1;
        if (done) this.loaded += 1;
        const shown = tile.state === "ready" ? fadeIn(tile, frame, still) : 0;
        params.sharp = 0;
        params.alpha = alpha;
        if (shown < 1) this.drawCoarser(art, id, grid, tx, ty, params);
        if (!tile.texture) continue;
        // Edge tiles cover fewer texels than a full tile; their files may be full-size with empty padding.
        uv[0] = uv[1] = 0;
        uv[2] = Math.min(1, Math.min(size, levelW - tx * size) / tile.width);
        uv[3] = Math.min(1, Math.min(size, levelH - ty * size) / tile.height);
        params.alpha = alpha * shown;
        if (unsharp) { params.sharp = unsharp; params.texel = [1 / tile.width, 1 / tile.height]; }
        renderer.draw(tile.texture, params);
      }
    }
    return count;
  }

  /** The nearest coarser level of a tile that is loaded. */
  private coarser(art: MapArt, id: number, z: number, tx: number, ty: number) {
    for (let k = 1; k <= z; k++) {
      const tile = this.tiles.peek(tileUrl(art, id, z - k, tx >> k, ty >> k));
      if (tile) return { tile, k };
    }
    return null;
  }

  private drawCoarser(art: MapArt, id: number, { z, levelW, levelH }: Grid, tx: number, ty: number, params: DrawParams) {
    const found = this.coarser(art, id, z, tx, ty);
    if (!found?.tile.texture) return;
    const { tile: { texture, width, height }, k } = found, size = art.tileSize, f = 2 ** k;
    // This tile's span inside the coarser tile, in that tile's pixels.
    const x = (tx * size) / f - (tx >> k) * size, y = (ty * size) / f - (ty >> k) * size;
    params.uv[0] = x / width;
    params.uv[1] = y / height;
    params.uv[2] = (x + Math.min(size, levelW - tx * size) / f) / width;
    params.uv[3] = (y + Math.min(size, levelH - ty * size) / f) / height;
    this.renderer.draw(texture, params);
  }

  /** The ground over a picture's words (drawn as the picture itself is: same mask, edges, light). */
  private patch(map: AtlasMap, patches: Patch[], params: DrawParams, alpha: number) {
    const { renderer, view } = this;
    // Over the picture itself, even where it went under the maps before it.
    const { under } = renderer;
    renderer.setUnder(false);
    params.sharp = 0;
    params.uv = [0, 0, 1, 1];
    for (const { url, box } of patches) {
      const tile = this.tiles.get(url, 1 + map.depth * 0.5);
      if (!tile.texture) continue;
      params.rect = scaleBox(view.screenBox(box), view.dpr);
      params.alpha = alpha * fadeIn(tile, this.frame, view.options.reducedMotion);
      renderer.draw(tile.texture, params);
    }
    renderer.setUnder(under);
  }

  private askNext(map: AtlasMap, art: MapArt, { z, tx0, ty0, tx1, ty1 }: Grid, { exists, terrain }: ArtStyle) {
    const [cols, rows] = levelTiles(art, z + 1);
    const nx0 = clamp(tx0 * 2, 0, cols - 1), nx1 = clamp(tx1 * 2 + 1, 0, cols - 1), ny0 = clamp(ty0 * 2, 0, rows - 1), ny1 = clamp(ty1 * 2 + 1, 0, rows - 1);
    for (let ty = ny0; ty <= ny1; ty++) {
      for (let tx = nx0; tx <= nx1; tx++) {
        if (Math.abs(tx - (nx0 + nx1) / 2) > (nx1 - nx0) / 3 + 1 || Math.abs(ty - (ny0 + ny1) / 2) > (ny1 - ny0) / 3 + 1 || (exists && !exists(z + 1, tx, ty))) continue;
        this.tiles.get(tileUrl(art, map.id, z + 1, tx, ty), (this.frame.zoomDir > 0 ? 12 : 40) + map.depth, terrain ? GROUND_TILE : undefined);
      }
    }
  }

  /** The bare sheet's colour of a city picture whose mask is only a soft rectangle (looked at once per picture). */
  private paperOf(map: AtlasMap, art: MapArt) {
    if (!map.mask || map.depth === 0 || (map.type !== "zone" && map.type !== "micro")) return null;
    const key = `${map.mask}|${art.url}`, known = this.papers.peek(key);
    return known === undefined ? this.papers.load(key, analysePaper(map.mask, wholeTile(art, map.id), levelSize(art, 0))) : known;
  }
}

/** The world opens from the planet outwards: a circle that grows to cover the art. */
function portalOf([x0, y0, x1, y1]: Box, alpha: number): [number, number, number] {
  const inner = Math.min(x1 - x0, y1 - y0) / 2, outer = Math.hypot(x1 - x0, y1 - y0) / 2 * 1.2;
  return [(x0 + x1) / 2, (y0 + y1) / 2, inner + (outer - inner) * smoothstep(0.35, 1, alpha)];
}
