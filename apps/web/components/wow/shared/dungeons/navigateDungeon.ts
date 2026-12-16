import { notifyForeverNavigation } from "@/lib/forever/navigation";
/** Preserve unrelated query parameters and Next's history metadata. */
export function navigateDungeon(hash: string, floor?: number) {
  const url = new URL(window.location.href);
  url.hash = hash;
  if (floor !== undefined) url.searchParams.set("mapFloor", String(floor));
  if (url.href !== window.location.href) window.history.pushState(window.history.state, "", url);
  notifyForeverNavigation();
  window.dispatchEvent(new HashChangeEvent("hashchange"));
}
