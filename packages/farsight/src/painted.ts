import type { MapArt, Rect } from "./maps";

/**
 * The painted words and decor of a picture, as the data gives them (0..1 of
 * the picture): a box, optionally naming the map it labels (`labelFor`).
 * Accepts plain boxes ([x0, y0, x1, y1]) and objects ({ box | rect, labelFor }).
 */
type ArtBox = {
  box: Rect; for?: number;
  /** The word with its banner or scroll: what goes when the word gives way. */
  plaque?: Rect;
  /** A picture of the ground under the plaque (RGBA, the plaque's size): drawn over it instead of a hole. */
  patch?: string;
  /** Decor kind (ornament, crest). */
  kind?: string;
  /** The painted word itself by language, when the data knows it: shown as a label once the picture is under the terrain. */
  text?: Record<string, string>;
};
type Raw = Rect | { box?: Rect; rect?: Rect; plaque?: Rect; patch?: string; kind?: string; labelFor?: number | string | null; for?: number | string | null; text?: unknown };
const isWords = (value: unknown): value is Record<string, string> =>
  Boolean(value) && typeof value === "object" && Object.values(value as object).every((word) => typeof word === "string");

const isRect = (value: unknown): value is Rect =>
  Array.isArray(value) && value.length === 4 && value.every(Number.isFinite) && value[2] > value[0] && value[3] > value[1];

function boxes(list: unknown): ArtBox[] {
  if (!Array.isArray(list)) return [];
  const out: ArtBox[] = [];
  for (const item of list as Raw[]) {
    if (isRect(item)) { out.push({ box: item }); continue; }
    if (!item || typeof item !== "object") continue;
    const box = isRect(item.box) ? item.box : isRect(item.rect) ? item.rect : null;
    if (!box) continue;
    const target = item.labelFor ?? item.for;
    const id = typeof target === "number" ? target : typeof target === "string" && /^\d+$/.test(target) ? Number(target) : undefined;
    // A label that names its map by anything but a number names nothing the engine can match: kept unbound.
    out.push({
      box, ...(id === undefined ? {} : { for: id }),
      ...(isRect(item.plaque) ? { plaque: item.plaque } : {}),
      ...(typeof item.patch === "string" && item.patch !== "" ? { patch: item.patch } : {}),
      ...(typeof item.kind === "string" ? { kind: item.kind } : {}),
      ...(isWords(item.text) ? { text: item.text } : {}),
    });
  }
  return out;
}

export const labelBoxes = (art: Pick<MapArt, "paintedLabels"> & { paintedLabels?: unknown }) => boxes(art.paintedLabels);
/** Frames, crests and corner pieces painted into the picture (`decor`). */
export const decorBoxes = (art: object) => boxes((art as { decor?: unknown }).decor);
