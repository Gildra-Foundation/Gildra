import { dungeonTarget, notifyForeverNavigation } from "@/lib/forever/navigation";
/** Preserve unrelated query parameters and Next's history metadata. */
export function navigateDungeon(hash: string, floor?: number, layer?: string) {
  const url = dungeonTarget(window.location.href, hash, floor, layer);
  if (url.href !== window.location.href) window.history.pushState(window.history.state, "", url);
  notifyForeverNavigation();
  window.dispatchEvent(new HashChangeEvent("hashchange"));
}
