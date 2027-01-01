import { mapPagePath, type AtlasMap } from "@/lib/wow/worldMap/bundle";
import type { Camera } from "@gildra/farsight/camera";
import type { Farsight } from "@gildra/farsight/Farsight";
import { patchPosition, positionToPatch, queryToView } from "../worldMapModel";

type View = { x: number; y: number; z: number };

/** What a link to the map asks for. */
export function readAddress(search: string) {
  const params = new URLSearchParams(search);
  const num = (key: string) => { const v = params.get(key), n = v === null ? NaN : Number(v); return Number.isFinite(n) ? n : null; };
  const patch = (v: string | null) => (v && /^\d+(\.\d+){0,2}$/.test(v) ? patchPosition(v) : null);
  const x = num("x"), y = num("y"), z = num("z"), cmp = params.get("cmp");
  return {
    entrance: params.get("entrance"), era: params.get("era"), event: params.get("event"), poi: params.get("poi"),
    view: x !== null && y !== null && z !== null ? { x, y, z } : null,
    // cmp=1: compare with what changed here; cmp=<patch>: that moment on the left.
    compare: cmp !== null && cmp !== "0", compareAt: patch(cmp === "1" ? null : cmp),
    // The exact moment (a phase inside an era).
    at: patch(params.get("at")),
  };
}

/** The camera of an address' view over its page's map; null: that map whole. */
export function cameraOf(engine: Farsight, map: AtlasMap, view: View | null): Camera | null {
  return view && queryToView(view, map.frame, (engine.fitMap(map.id) ?? engine.fit(map.frame)).scale);
}

/** The address of what is on screen. */
export function mapAddress(prefix: string, page: AtlasMap, homeId: number | null, shown: {
  view: View | null; entrance?: string; era: string | null; at: string | null; event?: string; poi?: string; compare?: number;
}) {
  const { view, entrance, era, at, event, compare } = shown;
  const params = new URLSearchParams();
  if (view) {
    params.set("x", view.x.toFixed(4));
    params.set("y", view.y.toFixed(4));
    params.set("z", view.z.toFixed(2));
  }
  if (entrance) params.set("entrance", entrance);
  if (era) params.set("era", era);
  if (at) params.set("at", at);
  if (shown.poi) params.set("poi", shown.poi);
  if (event) params.set("event", event);
  if (compare !== undefined) params.set("cmp", positionToPatch(compare));
  const query = params.toString();
  return `${prefix}${page.id === homeId ? "/wow/map" : mapPagePath(page)}${query ? `?${query}` : ""}`;
}

/** A static poster is rendered by its page. Indoor maps may only have a parent page. */
export function navigatePoster(lang: string, maps: readonly AtlasMap[], homeId: number | null, id: number | null, poi?: string, event?: string) {
  let page = maps.find(map => map.id === id);
  while (page && !page.page && page.id !== homeId) {
    const parent = page.parent;
    page = maps.find(map => map.id === parent);
  }
  if (!page) return;
  const url = mapAddress(lang === "ru" ? "/ru" : "", page, homeId, { view: null, era: null, at: null, poi, event });
  if (url !== window.location.pathname + window.location.search) window.location.assign(url);
}

export function clearPosterSelection() {
  const url = new URL(window.location.href);
  url.searchParams.delete("poi");
  url.searchParams.delete("event");
  window.history.replaceState(null, "", url);
}
