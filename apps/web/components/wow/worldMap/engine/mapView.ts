import type { AtlasMap } from "@/lib/wow/worldMap/bundle";
import { fitBox, toAtlas, toScreen, type Box, type Camera } from "./camera";
import type { MapSet } from "./sets";
import type { EngineOptions, Insets } from "./types";

const NONE: ReadonlySet<number> = new Set();

/**
 * What the reader sees: the maps of the moment, the camera over them and the
 * stage they show on, with the sums between atlas and screen. Everything that
 * moves or draws the map reads it.
 */
export class MapView {
  set: MapSet;
  options: EngineOptions;
  camera: Camera = { x: 0.5, y: 0.33, scale: 1000 };
  width = 1;
  height = 1;
  /** Canvas pixels per CSS pixel. */
  dpr = 1;
  /** The share of the screen's own density drawn: a slow device draws fewer pixels. */
  quality = 1;
  /** The map in view (−1: none yet). */
  focusId = -1;
  /** The map lit under the pointer. */
  hoverId: number | null = null;
  /** How far a continent's terrain covered the middle of the last frame (0..1). */
  ground = 0;
  /** Maps not shown at the moment, by set (another picture of their place stands for them). */
  readonly hidden = new Map<string, ReadonlySet<number>>();
  private wholeCache = new Map<string, number>();

  constructor(set: MapSet, options: EngineOptions) {
    this.set = set;
    this.options = options;
  }

  get maps() { return this.set.maps; }
  get insets(): Insets { return this.options.insets; }
  /** The living layers (clouds, water, lights) run. */
  get alive() { return this.options.alive && !this.options.reducedMotion; }
  hiddenIn(set: MapSet): ReadonlySet<number> { return this.hidden.get(set.key) ?? NONE; }

  project(x: number, y: number) { return toScreen(this.camera, this.width, this.height, x, y); }
  unproject(sx: number, sy: number) { return toAtlas(this.camera, this.width, this.height, sx, sy); }
  /** An atlas box on screen (CSS px). */
  screenBox([x0, y0, x1, y1]: Box): Box {
    const { x, y, scale } = this.camera, w = this.width / 2, h = this.height / 2;
    return [(x0 - x) * scale + w, (y0 - y) * scale + h, (x1 - x) * scale + w, (y1 - y) * scale + h];
  }
  /** Whether a screen box is wholly outside the stage. */
  offStage(b: Box) { return b[2] < 0 || b[3] < 0 || b[0] > this.width || b[1] > this.height; }
  /** A point of a map (its 0..1 space) in the atlas. */
  mapPoint({ frame: f }: AtlasMap, x: number, y: number): [number, number] {
    return [f[0] + x * (f[2] - f[0]), f[1] + y * (f[3] - f[1])];
  }
  /** The middle of the part of the stage the panels leave free (CSS px). */
  middle(): [number, number] {
    const { top, right, bottom, left } = this.insets;
    return [left + (this.width - left - right) / 2, top + (this.height - top - bottom) / 2];
  }
  /** The part of a map inside its parents. */
  shownBox(map: AtlasMap, set = this.set) { return set.shown.get(map.id) ?? map.frame; }

  /** Runs with another camera (another era's place, the rubber band's overshoot). */
  withCamera<T>(camera: Camera, run: () => T): T {
    const saved = this.camera;
    this.camera = camera;
    try { return run(); } finally { this.camera = saved; }
  }

  /** Camera with an atlas point in the middle of the free part of the stage. */
  centredOn(x: number, y: number, scale: number): Camera {
    const { top, right, bottom, left } = this.insets;
    return { scale, x: x - (left - right) / 2 / scale, y: y - (top - bottom) / 2 / scale };
  }

  /** Camera that shows a box inside the free part of the viewport (UI panels excluded). */
  fit(box: Box, margin = 0.05, closer = 1.9): Camera {
    const { top, right, bottom, left, corner } = this.insets;
    const freeW = Math.max(80, this.width - left - right), freeH = Math.max(80, this.height - top - bottom);
    const bw = box[2] - box[0], bh = box[3] - box[1];
    const whole = fitBox(box, freeW, freeH, margin);
    let scale = whole.scale;
    // A wide map on a tall phone screen: come closer than "whole" so it fills more of the screen (pan sideways).
    if (freeW / freeH < 1.05 && bw / bh > 1.1) scale = Math.min(scale * closer, (freeH * (1 - margin * 2)) / bh);
    // The overview inset in the lower right: shrink the fitted map just enough to clear it on one side.
    if (corner && corner.width > 0 && corner.height > 0) {
      const w = bw * scale, h = bh * scale;
      const overW = (left + (freeW - w) / 2 + w) - (this.width - right - corner.width);
      const overH = (top + (freeH - h) / 2 + h) - (this.height - bottom - corner.height);
      // Clearing sideways or upwards, whichever costs less of the map's size (never below 85%).
      if (overW > 0 && overH > 0) scale *= Math.min(1, Math.max(0.85, (w - 2 * overW) / w, (h - 2 * overH) / h));
    }
    return this.centredOn(whole.x, whole.y, scale);
  }

  /** Camera that shows a map as "whole" as its page does. */
  fitWhole(map: AtlasMap, set = this.set) { return this.fit(this.shownBox(map, set), 0.05, this.closerOf(map)); }
  fitMap(id: number) {
    const map = this.maps.get(id);
    return map ? this.fitWhole(map) : null;
  }

  /**
   * How much closer than "whole" a wide map comes on a tall phone screen: a continent fills the height
   * (pan sideways), a world a little; a city is shown whole — its quarters are what the reader came for.
   */
  private closerOf(map: AtlasMap) {
    if (map.type === "world" || map.type === "cosmic") return 1.35;
    if (map.type === "continent") return 1.9;
    const parent = map.parent === null ? undefined : this.maps.get(map.parent);
    const share = parent ? (map.frame[2] - map.frame[0]) / Math.max(1e-9, parent.frame[2] - parent.frame[0]) : 1;
    return parent?.type === "zone" || share < 0.08 ? 1 : 1.5;
  }

  /** CSS px per texel of a map's art when it is shown whole (cached per size of the view). */
  wholeUpscale(set: MapSet, map: AtlasMap) {
    if (!map.art) return 1;
    const { left, right, top, bottom } = this.insets;
    const key = `${set.key}|${map.id}|${this.width}x${this.height}|${left},${right},${top},${bottom}`;
    const known = this.wholeCache.get(key);
    if (known !== undefined) return known;
    const value = ((map.frame[2] - map.frame[0]) * this.fitWhole(map, set).scale) / map.art.width;
    if (this.wholeCache.size > 400) this.wholeCache.clear();
    this.wholeCache.set(key, value);
    return value;
  }

  /** The scale at which a map's parent is shown whole. */
  parentFit(map: AtlasMap) {
    const parent = map.parent === null ? undefined : this.maps.get(map.parent);
    if (!parent?.art) return 0;
    return this.wholeUpscale(this.set, parent) * parent.art.width / Math.max(1e-12, parent.frame[2] - parent.frame[0]);
  }

  /** The top map an atlas point lies in (−1: the void). */
  rootAt(x: number, y: number) {
    for (const { depth, box: b, id } of this.maps.values()) if (depth === 0 && x >= b[0] - 1 && x <= b[2] + 1 && y >= b[1] - 1 && y <= b[3] + 1) return id;
    return -1;
  }
}
