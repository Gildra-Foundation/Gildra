import type { AtlasMap } from "@/lib/wow/worldMap/bundle";
import { decorBoxes, labelBoxes } from "@/lib/wow/worldMap/painted";
import type { MapArt } from "@/lib/wow/worldMap/types";
import { scaleBox } from "./camera";
import type { DrawParams, MapRenderer } from "./gl";
import { desatOf, dimOf, featherInsetOf, featherOf } from "./lod";
import type { MapView } from "./mapView";
import { fadeIn, levelSize, wholeTile, type Tile, type TileStore } from "./tiles";
import { loadTone } from "./tone";
import type { DrawnMap, FrameState } from "./types";

const keyOf = (map: AtlasMap, art: MapArt) => `tone:${wholeTile(art, map.id)}`;

/** The calm backdrop an ancestor of the map in view is: a wash of its own picture (`tone.ts`), and parchment until that is made. */
export class WashPainter {
  private readonly view: MapView;
  private readonly renderer: MapRenderer;
  private readonly tiles: TileStore;
  private readonly frame: FrameState;

  constructor(view: MapView, renderer: MapRenderer, tiles: TileStore, frame: FrameState) {
    this.view = view;
    this.renderer = renderer;
    this.tiles = tiles;
    this.frame = frame;
  }

  /** The wash of a map, asked for: its smallest level with the painted words filled in, washed out (one texture). */
  ask(map: AtlasMap): Tile | null {
    const { art } = map;
    if (!art) return null;
    return this.tiles.get(keyOf(map, art), map.depth * 0.5 - 1, () => {
      const labels = labelBoxes(art);
      return loadTone(wholeTile(art, map.id), labels.length ? [...labels.map((label) => label.plaque ?? label.box), ...decorBoxes(art).map((decor) => decor.box)] : null, levelSize(art, 0));
    });
  }

  ready(map: AtlasMap) { return Boolean(map.art && this.tiles.peek(keyOf(map, map.art))); }
  /** Made or given up on; asked for otherwise. */
  settled(map: AtlasMap) {
    if (!map.art || this.tiles.settled(keyOf(map, map.art))) return true;
    this.ask(map);
    return false;
  }

  /** Draws a map as its wash; false while that is still being made. */
  draw(entry: DrawnMap, alpha: number, cloud: number) {
    const tile = this.ask(entry.map);
    if (!tile?.texture) return false;
    // A wash just made comes in softly over the parchment that stood in for it.
    const shown = fadeIn(tile, this.frame, this.view.options.reducedMotion);
    if (shown < 1) this.drawPaper(entry, alpha);
    this.lay(tile.texture, entry, {
      alpha: alpha * shown, light: -(0.12 + dimOf(entry.upscale) * 0.6), desat: 0.18 + desatOf(entry.upscale) * 0.5, cloud: entry.map.type === "cosmic" ? 0 : cloud,
    });
    return true;
  }

  /** The calm parchment over a map's place while its wash is not ready. */
  drawPaper(entry: DrawnMap, alpha: number) { this.lay(this.renderer.paper, entry, { alpha: alpha * 0.92 }); }

  /** One texture over a map's whole place, with its soft edge. */
  private lay(texture: WebGLTexture, { map, screen, clip }: DrawnMap, look: Pick<DrawParams, "alpha" | "light" | "desat" | "cloud">) {
    const { dpr } = this.view, rect = scaleBox(screen, dpr), w = rect[2] - rect[0], h = rect[3] - rect[1];
    this.renderer.draw(texture, { ...look, rect, uv: [0, 0, 1, 1], frame: scaleBox(clip, dpr), feather: map.depth === 0 ? 0 : [featherInsetOf(w, h), featherOf(w, h, dpr)] });
  }
}
