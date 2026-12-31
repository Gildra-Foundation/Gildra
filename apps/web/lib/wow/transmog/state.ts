import {
  backgrounds, frameFormats, isTransmogClass, isTransmogRace, poses, transmogSlots,
  type FrameFormatId, type Pose, type TransmogClass, type TransmogGender, type TransmogRace, type TransmogSlot,
} from "./model";

/** Everything a share link restores. Looks are ItemModifiedAppearanceIDs. */
export type TransmogState = {
  race: TransmogRace;
  gender: TransmogGender;
  /** Class of the outfit, "" for any: picks the armor type and the sets. */
  cls: TransmogClass | "";
  looks: Partial<Record<TransmogSlot, number>>;
  hidden: TransmogSlot[];
  format: FrameFormatId;
  background: string;
  pose: Pose;
  brightness: number;
  contrast: number;
  shadow: number;
  title: string;
  subtitle: string;
  mark: boolean;
};

export const defaultTransmogState: TransmogState = {
  brightness: 1, contrast: 1, shadow: 0.6,
  race: "human", gender: "m", cls: "", looks: {}, hidden: [], format: "4x5", background: "vault", pose: "Stand", title: "", subtitle: "", mark: true,
};

const MAX_TEXT = 48;
const isSlot = (value: string): value is TransmogSlot => (transmogSlots as string[]).includes(value);

/** True when a share link names its own outfit (possibly empty), so the starter outfit must not be worn. */
export const hasOwnLooks = (params: URLSearchParams) => params.has("s");

/** Reads a share link; unknown or broken parts fall back to defaults. */
export function parseTransmogState(params: URLSearchParams): TransmogState {
  const state: TransmogState = { ...defaultTransmogState, looks: {}, hidden: [] };
  const race = params.get("race");
  if (race && isTransmogRace(race)) state.race = race;
  if (params.get("g") === "f") state.gender = "f";
  const cls = params.get("c");
  if (cls && isTransmogClass(cls)) state.cls = cls;
  for (const part of (params.get("s") ?? "").split("~")) {
    const [slot, raw] = part.split(".");
    const id = Number(raw);
    if (slot && isSlot(slot) && Number.isSafeInteger(id) && id > 0) state.looks[slot] = id;
  }
  state.hidden = [...new Set((params.get("hide") ?? "").split("~").filter(isSlot))];
  const format = params.get("f");
  if (format && frameFormats.some((entry) => entry.id === format)) state.format = format as FrameFormatId;
  const bg = params.get("bg");
  if (bg && backgrounds.some((entry) => entry.id === bg)) state.background = bg;
  const pose = params.get("pose");
  if (pose && (poses as readonly string[]).includes(pose)) state.pose = pose as Pose;
  for (const [key, min, max] of [["brightness", 0.6, 1.5], ["contrast", 0.7, 1.4], ["shadow", 0, 1]] as const) {
    const raw = params.get(key);
    if (!raw || !/^\d(?:\.\d{1,2})?$/.test(raw)) continue;
    const value = Number(raw);
    if (value >= min && value <= max && Number.isInteger(value * 20)) state[key] = value;
  }
  state.title = (params.get("t") ?? "").slice(0, MAX_TEXT);
  state.subtitle = (params.get("n") ?? "").slice(0, MAX_TEXT);
  if (params.get("mark") === "0") state.mark = false;
  return state;
}

/**
 * Compact query string of a state; defaults are left out. `ownLooks` marks an
 * outfit the visitor dressed: an empty one is kept as `s=` so the link opens
 * an empty mannequin rather than the starter outfit.
 */
export function serializeTransmogState(state: TransmogState, ownLooks = false): string {
  const params = new URLSearchParams();
  if (state.race !== defaultTransmogState.race) params.set("race", state.race);
  if (state.gender === "f") params.set("g", "f");
  if (state.cls) params.set("c", state.cls);
  const looks = transmogSlots.filter((slot) => state.looks[slot]).map((slot) => `${slot}.${state.looks[slot]}`);
  if (looks.length || ownLooks) params.set("s", looks.join("~"));
  if (state.hidden.length) params.set("hide", state.hidden.join("~"));
  if (state.format !== defaultTransmogState.format) params.set("f", state.format);
  if (state.background !== defaultTransmogState.background) params.set("bg", state.background);
  if (state.pose !== defaultTransmogState.pose) params.set("pose", state.pose);
  for (const key of ["brightness", "contrast", "shadow"] as const) {
    if (state[key] !== defaultTransmogState[key]) params.set(key, String(state[key]));
  }
  if (state.title) params.set("t", state.title.slice(0, MAX_TEXT));
  if (state.subtitle) params.set("n", state.subtitle.slice(0, MAX_TEXT));
  if (!state.mark) params.set("mark", "0");
  // "~" is unreserved in a URL: keep the slot list readable instead of %7E.
  return params.toString().replace(/%7E/gi, "~");
}

export const transmogTextLimit = MAX_TEXT;
