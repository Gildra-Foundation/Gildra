import type { AtlasMap } from "@/lib/wow/worldMap/bundle";
import type { ArtPainter } from "./artPainter";
import { clipBox, contains, scaleBox, smoothstep, type Box } from "./camera";
import type { Terrain } from "./cameraLimits";
import type { Exclude } from "./compose";
import { loadGrade, type Grade } from "./grade";
import { featherInsetOf, featherOf, terrainAlphaOf, upscaleOf } from "./lod";
import type { MapView } from "./mapView";
import { Once } from "./once";
import { isWithin, type MapSet } from "./sets";
import { TerrainIndex, type TileTest } from "./terrainIndex";
import { levelSize, wholeTile } from "./tiles";
import type { DrawnMap, FrameState } from "./types";

/** A continent's ground on screen and the part of its map it shows in. */
type GroundDraw = { map: AtlasMap; terrain: Terrain; alpha: number; screen: Box; clip: Box; exists: TileTest };

/** The deep-zoom ground: a continent's terrain over its painted maps, once they run out of detail. */
export class Ground {
  /** What the last frame drew over the maps of the moment. */
  drawn: GroundDraw[] = [];
  private readonly view: MapView;
  private readonly painter: ArtPainter;
  private readonly frame: FrameState;
  private readonly index: TerrainIndex;
  private readonly grades: Once<Grade>;
  /** The opacity as last drawn, per set and map: it rises only over tiles that are loaded. */
  private readonly shown = new Map<string, number>();

  constructor(view: MapView, painter: ArtPainter, frame: FrameState, ready: () => void) {
    this.view = view;
    this.painter = painter;
    this.frame = frame;
    this.index = new TerrainIndex(ready);
    this.grades = new Once(ready);
  }

  has(terrain: Terrain, x: number, y: number) { return this.index.has(terrain, x, y); }

  /** How far it covers a point of the screen (0..1). */
  at(x: number, y: number) {
    let most = 0;
    for (const { clip, alpha } of this.drawn) if (contains(clip, x, y)) most = Math.max(most, alpha);
    return most;
  }

  /** `words`: the painted words of the map in view, which the ground covers first — they fade out under it before they are ever shown magnified. */
  draw(list: DrawnMap[], set: MapSet, water: number, words: () => Box[]) {
    const drawn = this.collect(list, set);
    if (set === this.view.set) this.drawn = drawn;
    if (!drawn.length) return;
    const holes = words(), cut = this.cut(set);
    for (const { map, terrain, alpha, screen, clip, exists } of drawn) {
      this.painter.draw(map, terrain.art, screen, clip, {
        terrain: true, alpha, water: water * 0.5, exists, sharp: true, grade: this.gradeOf(map, terrain), ocean: terrain.ocean, exclude: cut,
        ...(holes.length && alpha < 0.999 ? { holes, holeFill: Math.min(1, alpha * 3) } : {}),
      });
    }
  }

  private collect(list: DrawnMap[], set: MapSet): GroundDraw[] {
    const { view, frame, shown: known } = this, still = view.options.reducedMotion;
    const x = view.width / 2, y = view.height / 2;
    const out: GroundDraw[] = [], seen = new Set<string>();
    for (const entry of list) {
      const { map } = entry, { terrain } = map;
      // Only the ground under the way to the map in view: a neighbour's would lie over that map.
      if (!terrain || entry.role === "neighbour" || this.gradePending(map, terrain)) continue;
      let finest = entry.upscale;
      for (const other of list) if (other.alpha >= 0.5 && other.upscale < finest && contains(other.clip, x, y) && isWithin(set, other.map.id, map.id)) finest = other.upscale;
      const screen = view.screenBox(terrain.frame), clip = clipBox(screen, entry.clip);
      // Only where the ground has more detail than the painted map it would cover.
      const more = smoothstep(1.05, 1.5, finest / Math.max(1e-6, upscaleOf(screen[2] - screen[0], terrain.art))) * entry.alpha;
      // A map of the set whose era knows no ground there (a phase) under the middle of the view: no terrain at all.
      const target = this.barred(set, x, y) ? 0 : terrainAlphaOf(finest) * more;
      const key = `${set.key}:${map.id}`, was = known.get(key) ?? 0;
      seen.add(key);
      // Its tiles are asked for a little before the hand-over begins (so it rarely waits), at the level it will need.
      const visible = clip[2] > clip[0] && clip[3] > clip[1], soon = terrainAlphaOf(finest * 1.3) * more > 0.003 || target > 0.003;
      const exists = visible && (soon || was > 0.003) ? this.index.of(terrain) : null;
      let ready = 0;
      if (exists && soon) {
        // (A tile still loading counts once a coarser level of it is in: it is drawn from that meanwhile, never a hole.)
        const { total, covered } = this.painter.ask(map, terrain.art, screen, clip, { terrain: true, exists });
        ready = total ? covered / total : 1;
      }
      // It comes in only over tiles that are there or drawn from a coarser level (never squares of empty ground), and at most over
      // ~0.16 s (a jump straight in fades rather than flashes); going out it follows the zoom at once.
      const alpha = target <= was || still ? target : ready >= 0.9 ? Math.min(target, was + frame.dt / 160) : was;
      known.set(key, alpha);
      if (alpha > was + 1e-4 && alpha < target) frame.fadingUntil = Math.max(frame.fadingUntil, frame.now + 32);
      if (exists && alpha > 0.003) out.push({ map, terrain, alpha, screen, clip, exists });
    }
    for (const key of known.keys()) if (key.startsWith(`${set.key}:`) && !seen.has(key)) known.delete(key);
    return out;
  }

  /** Whether a screen point lies over a map whose era clears its ground (`noTerrain`). */
  private barred(set: MapSet, sx: number, sy: number) {
    const [x, y] = this.view.unproject(sx, sy);
    for (const map of set.maps.values()) if (map.noTerrain && contains(map.frame, x, y)) return true;
    return false;
  }

  /** The rectangle (device px) of a map in view whose era clears its ground: the terrain gives way there. */
  private cut(set: MapSet): Exclude | null {
    const { view } = this;
    for (const map of set.maps.values()) {
      if (!map.noTerrain) continue;
      const box = view.screenBox(map.frame);
      if (view.offStage(box)) continue;
      const rect = scaleBox(box, view.dpr), w = rect[2] - rect[0], h = rect[3] - rect[1];
      return { rect, edge: [featherInsetOf(w, h), featherOf(w, h, view.dpr)], strength: 1 };
    }
    return null;
  }

  /** The colour grade of a map's terrain toward its painted picture (worked out once from both smallest levels); null: none. */
  private gradeOf(map: AtlasMap, terrain: Terrain): Grade | null {
    const { art, id, frame: f } = map, { art: ground, frame: g } = terrain;
    if (!art) return null;
    const key = `${ground.url}|${art.url}`, known = this.grades.peek(key);
    if (known !== undefined) return known;
    const w = f[2] - f[0], h = f[3] - f[1];
    const rect: Box = [(g[0] - f[0]) / w, (g[1] - f[1]) / h, (g[2] - f[0]) / w, (g[3] - f[1]) / h];
    return this.grades.load(key, loadGrade(wholeTile(art, id), levelSize(art, 0), rect, wholeTile(ground, id), levelSize(ground, 0)));
  }
  /** Still worked out (the terrain waits for it: no change of its colours once shown). */
  private gradePending(map: AtlasMap, terrain: Terrain) {
    return this.gradeOf(map, terrain) === null && this.grades.loading(`${terrain.art.url}|${map.art?.url}`);
  }
}
