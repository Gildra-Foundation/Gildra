import { notifyForeverNavigation } from "@/lib/forever/navigation";
import { useDungeonLocation } from "../shared/dungeons/useDungeonLocation";

export function useGuideQuery() {
  return new URLSearchParams(useDungeonLocation().split("#")[0]);
}

export type GuideChanges = Record<string, string | undefined>;
export function guideLink(current: string, changes: GuideChanges, section?: string) {
  const url = new URL(current);
  for (const [key, value] of Object.entries(changes)) {
    if (value) url.searchParams.set(key, value);
    else url.searchParams.delete(key);
  }
  if (section) url.hash = section;
  return url.href;
}

// A filter edit refines the current view. An explicit navigation adds a Back step.
export function updateGuide(changes: GuideChanges, section?: string) {
  const next = guideLink(location.href, changes, section);
  if (next === location.href) return;
  if (section) history.pushState(history.state, "", next);
  else history.replaceState(history.state, "", next);
  notifyForeverNavigation();
}
