import { readStored, writeStored } from "@/lib/client/stored";
import { normalizeFarmSettings } from "./settings";
import type { GearFarmSettings } from "./types";

export const defaultFarmPreferences = JSON.stringify(normalizeFarmSettings());
// The API canonicalizes all slots to an omitted list. In the form, omission
// means the user has not selected anything, so retain an explicit full list.
function serializePreferences(input: GearFarmSettings) {
  const normalized = normalizeFarmSettings(input);
  if (input.selectedSlots && !normalized.selectedSlots) normalized.selectedSlots = input.selectedSlots;
  return JSON.stringify(normalized);
}
const changeEvent = "gildra:farm-preferences-change";

export function farmPreferencesKey(characterSlug: string, profileKey: string) {
  return `gildra:farm-preferences:v1:${JSON.stringify([characterSlug, profileKey])}`;
}

/** Stable strings let useSyncExternalStore hydrate with defaults, then restore
 * this tab's exact settings before looking up its matching background job. */
export function readFarmPreferences(key: string) {
  try {
    const raw = readStored(key, "session");
    return raw ? serializePreferences(JSON.parse(raw)) : defaultFarmPreferences;
  } catch { return defaultFarmPreferences; }
}

export function writeFarmPreferences(key: string, settings: GearFarmSettings) {
  writeStored(key, serializePreferences(settings), "session");
  window.dispatchEvent(new Event(changeEvent));
}

export function subscribeFarmPreferences(listener: () => void) {
  window.addEventListener(changeEvent, listener);
  return () => window.removeEventListener(changeEvent, listener);
}
