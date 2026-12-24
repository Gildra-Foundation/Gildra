import type { AtlasMap } from "@/lib/wow/worldMap/bundle";
import { clamp, contains, toAtlas, type Box, type Camera } from "./camera";
import { maxScaleOf } from "./lod";
import type { MapView } from "./mapView";
import { chainUp, isUnder } from "./sets";

export type Terrain = NonNullable<AtlasMap["terrain"]>;
type Point = { x: number; y: number };
/** A map smaller than the stage: kept centred, or anywhere wholly inside it. */
type PinMode = "centre" | "contain";
type Span = [number, number];

const texelsPerUnit = (terrain: Terrain) => terrain.art.width / (terrain.frame[2] - terrain.frame[0]);
const offSpan = (v: number, [lo, hi]: Span) => (v < lo ? v - lo : v > hi ? v - hi : 0);

/** How far the camera may go: the zoom limits of a place, and the pin that keeps the map in view on the stage. */
export class CameraLimits {
  /** The last move was a drag or a flight (the map smaller than the stage centres again), not a zoom (it stays where the zoom left it, inside the stage). */
  recentre = true;
  /** The map whose place a flight or a jump heads for: it pins the view until the reader moves on (else the map in view). */
  target: number | null = null;
  /** The maps that pin the view while a gesture and its glide last (the map in view may change under them meanwhile). */
  frozen: number[] | null = null;
  private readonly view: MapView;
  /** Whether a terrain has ground (a tile of its finest level) at an atlas point. */
  private readonly hasGround: (terrain: Terrain, x: number, y: number) => boolean;

  constructor(view: MapView, hasGround: (terrain: Terrain, x: number, y: number) => boolean) {
    this.view = view;
    this.hasGround = hasGround;
  }

  /**
   * Zoom limits at a camera: from a whole top map (out) down to 1.6× the native size of the most detailed painted
   * map under the point (in) — or twice the native texel density of a continent's terrain there.
   */
  bounds(camera: Camera, anchor?: Point) {
    const { view } = this;
    const root = view.maps.get(view.rootAt(camera.x, camera.y)) ?? view.maps.values().next().value;
    if (!root) return null;
    // Out to the top map shown whole on the stage (contained, panels left free) — never smaller, in a void.
    const min = view.fit(root.frame, 0.02, 1).scale;
    // Zooming at a point (the cursor), the place under it sets the limit (not the view's middle: over the sea beside
    // an island the world map would otherwise be blown up past its detail on the way).
    const [x, y] = anchor ? toAtlas(camera, view.width, view.height, anchor.x, anchor.y) : [camera.x, camera.y];
    // The pictures that may set it: the map in view and the places inside it — not its ancestors, shown only as a
    // backdrop (Outland's own picture is finer than Nagrand's: it must not let Nagrand be blown up past its detail).
    const chain = chainUp(view.set, view.focusId);
    let max = 0;
    let terrain: Terrain | undefined;
    let blocked = false;
    for (const map of view.maps.values()) {
      const under = contains(map.frame, x, y);
      if (map.noTerrain && under) blocked = true;
      // (The map in view counts wherever the middle is: it may be zoomed to its own limit.)
      if (!map.art || isUnder(map) || (!under && map.id !== view.focusId)) continue;
      if (map.terrain && contains(map.terrain.frame, x, y) && (!terrain || texelsPerUnit(map.terrain) > texelsPerUnit(terrain))) terrain = map.terrain;
      if (chain.indexOf(map.id) > 0) continue;
      max = Math.max(max, maxScaleOf(map.art, map.frame[2] - map.frame[0]));
    }
    // (Only where the ground has a tile: over its open sea the painted map's own limit holds; nor over a map whose
    // era knows no ground there — a phase.)
    if (terrain && !blocked && this.hasGround(terrain, x, y)) max = Math.max(max, maxScaleOf({ width: 0 }, 1, terrain));
    return { min, max: Math.max(min, max || min * 100) };
  }

  /** How much more the view can zoom in and out from here (log units, at the middle of the view): for the buttons. */
  room(at?: Point) {
    const { scale } = this.view.camera, b = this.bounds(this.view.camera, at);
    return b ? { in: Math.max(0, Math.log(b.max / scale)), out: Math.max(0, Math.log(scale / b.min)) } : { in: 0, out: 0 };
  }

  /**
   * Zoom limits, then the pin: the map in view never drifts off the stage. `against`: the camera before this step —
   * a move may not leave the map further off its bounds than it already was (null: put it inside at once, for flights
   * and jumps). Once the input stops, the view springs back inside.
   */
  limit(camera: Camera, anchor?: Point, against: Camera | null = this.view.camera, mode: PinMode = against ? "contain" : "centre"): Camera {
    const b = this.bounds(camera, anchor);
    if (!b) return camera;
    const { width, height } = this.view;
    // A move that does not zoom never changes the zoom either (panning at the deepest zoom off the ground's tiles onto
    // open sea, or onto a map that allows less): the next zoom in simply has no room there.
    const panOnly = against !== null && Math.abs(camera.scale / against.scale - 1) < 1e-9;
    const scale = panOnly ? Math.max(b.min, camera.scale) : clamp(camera.scale, b.min, b.max);
    let next = { ...camera, scale };
    if (anchor && scale !== camera.scale) {
      // Clamped zoom: keep the point under the cursor in place.
      const [ax, ay] = toAtlas(camera, width, height, anchor.x, anchor.y);
      next = { scale, x: ax - (anchor.x - width / 2) / scale, y: ay - (anchor.y - height / 2) / scale };
    }
    return this.pin(next, against, mode);
  }

  /**
   * Where the camera's centre may be on an axis (0 = x, 1 = y; atlas units), like the game's own map: the deepest map
   * on the way to the one in view that is shown at least ~85% of its whole size (or fills 85% of the free stage there)
   * must keep covering the stage — or, if it is smaller, stay centred on it; with none, the top map stays centred.
   * (A place only just opening inside the map in view does not yet pin the view: no jump towards it.)
   */
  private span(ids: number[], axis: 0 | 1, scale: number, mode: PinMode): Span {
    const { view } = this, { insets } = view;
    const near = axis ? insets.top : insets.left, far = axis ? insets.bottom : insets.right, size = axis ? view.height : view.width;
    const free = Math.max(1, size - near - far);
    let box: Box = [0, 0, 1, 1];
    for (const id of ids) {
      const map = view.maps.get(id);
      if (!map) continue;
      box = view.shownBox(map);
      if ((box[axis + 2] - box[axis]) * scale >= free * 0.85 || scale >= view.fitWhole(map).scale * 0.85) break;
    }
    const lo = box[axis] + (size / 2 - near) / scale, hi = box[axis + 2] - (size / 2 - far) / scale;
    if (lo <= hi) return [lo, hi];
    // Smaller than the stage there: wholly inside it while zooming (the cursor's point holds until the map meets
    // the stage's edge); centred after a drag and for a flight's landing.
    if (mode === "contain") return [hi, lo];
    const centre = (box[axis] + box[axis + 2]) / 2 - (near - far) / 2 / scale;
    return [centre, centre];
  }

  /** How far (atlas units, signed) a camera is off its pin on each axis, and where it may be. */
  pinOff(camera: Camera, mode: PinMode = this.recentre ? "centre" : "contain") {
    const { view } = this;
    let ids = this.frozen ?? chainUp(view.set, this.target !== null && view.maps.has(this.target) ? this.target : view.focusId);
    // Deep in, over a continent's terrain, the world is one: the view pans freely across the continent's ground (the
    // map in view follows by the usual rules, the zoom stays); the continent's own bounds pin it.
    if (view.ground >= 0.6) {
      const at = ids.findIndex((id) => view.maps.get(id)?.terrain);
      if (at > 0) ids = ids.slice(at);
    }
    if (!ids.length) return null;
    const x = this.span(ids, 0, camera.scale, mode), y = this.span(ids, 1, camera.scale, mode);
    return { x: offSpan(camera.x, x), y: offSpan(camera.y, y), span: { x, y } };
  }

  private pin(camera: Camera, against: Camera | null, mode: PinMode): Camera {
    const now = this.pinOff(camera, mode);
    if (!now) return camera;
    const was = against ? this.pinOff(against, mode) : null;
    const next = { ...camera };
    for (const k of ["x", "y"] as const) {
      const v = now[k];
      if (!v) continue;
      // The view may stay as far off as it already was (in screen px), never further.
      const allowed = was && against ? Math.abs(was[k]) * against.scale : 0;
      if (Math.abs(v) * camera.scale <= allowed + 0.5) continue;
      next[k] = (v > 0 ? now.span[k][1] : now.span[k][0]) + Math.sign(v) * allowed / camera.scale;
    }
    return next;
  }
}
