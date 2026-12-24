import { requestJson } from "@/lib/client/request";
import type { Terrain } from "./cameraLimits";
import { Once } from "./once";

export type TileTest = (z: number, x: number, y: number) => boolean;
const everywhere: TileTest = () => true;
const nowhere: TileTest = () => false;

/** Which tiles of a terrain exist, from its list of the tiles there are (`listed`) or of those there are not. */
export function tileTest(data: Record<string, unknown>, listed: boolean): TileTest {
  const levels = new Map<number, Set<string>>();
  for (const [z, list] of Object.entries(data)) if (Array.isArray(list)) levels.set(Number(z), new Set(list as string[]));
  return (z, x, y) => (levels.get(z)?.has(`${x}_${y}`) ?? false) === listed;
}

/** The lists of the terrains' tiles, each fetched once. */
export class TerrainIndex {
  private readonly tests: Once<TileTest>;
  constructor(ready: () => void) { this.tests = new Once(ready); }

  /** Which tiles of a terrain there are; null while its list loads. */
  of(terrain: Terrain): TileTest | null {
    const url = terrain.index ?? terrain.empty;
    if (!url) return everywhere;
    const known = this.tests.peek(url);
    if (known !== undefined) return known;
    const listed = Boolean(terrain.index);
    // (A list that cannot be read: no ground where only the tiles there are were listed, else all of it.)
    return this.tests.load(url, requestJson<Record<string, unknown>>(url, { cache: "force-cache", timeoutMs: 120_000 })
      .then((data) => tileTest(data, listed), () => (listed ? nowhere : everywhere)));
  }

  /** Whether a terrain has a tile (of its finest level) at an atlas point; true while its list loads. */
  has(terrain: Terrain, x: number, y: number) {
    const exists = this.of(terrain);
    if (!exists) return true;
    const { frame: f, art } = terrain;
    const at = (v: number, lo: number, hi: number, size: number) => Math.floor(((v - lo) / (hi - lo)) * size / art.tileSize);
    return exists(art.maxZoom, at(x, f[0], f[2], art.width), at(y, f[1], f[3], art.height));
  }
}
