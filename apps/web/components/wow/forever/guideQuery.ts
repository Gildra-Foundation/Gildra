import { useArcana } from "@/lib/arcana/store";
import { notifyForeverNavigation } from "@/lib/forever/navigation";
import { useDungeonLocation } from "../shared/dungeons/useDungeonLocation";

export function useGuideQuery() {
  return new URLSearchParams(useDungeonLocation().split("#")[0]);
}

export function useLootQuery() {
  const params = useGuideQuery();
  const {account:{forever}} = useArcana();
  if (forever && !params.has("player") && !params.has("allClasses") && !params.has("spec")) {
    params.set("player",forever.className);
  }
  return params;
}

type GuideChanges = Record<string, string | undefined>;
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
  writeGuide(changes, section, Boolean(section));
}

export function updateLoot(changes: GuideChanges) {
  writeGuide(changes, "loot", false);
}

function writeGuide(changes: GuideChanges, section: string | undefined, push: boolean) {
  // An explicit reset must beat the account default, including after Back.
  const filters = "player" in changes ? {...changes,allClasses: changes.player ? "" : "1"} : changes;
  const next = guideLink(location.href, filters, section);
  if (next === location.href) return;
  if (push) history.pushState(history.state, "", next);
  else history.replaceState(history.state, "", next);
  notifyForeverNavigation();
}
