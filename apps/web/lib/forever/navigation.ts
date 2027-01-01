export const foreverNavigationEvent = "forever-navigation";
export function notifyForeverNavigation() {
  window.dispatchEvent(new Event(foreverNavigationEvent));
}

/** A full route starts with all pulls. Later map clicks keep the layer currently on screen. */
export function dungeonTarget(current: string, hash: string, floor?: number, layer?: string) {
  const url = new URL(current);
  url.hash = hash;
  if (floor !== undefined) url.searchParams.set("mapFloor", String(floor));
  if (layer === "all") url.searchParams.delete("layer");
  else if (layer) url.searchParams.set("layer", layer);
  return url;
}
