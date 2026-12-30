import { readStoredJson, writeStored, writeStoredJson } from "@/lib/client/stored";
import type { Lang } from "@/lib/i18n-paths";
import { validSlots } from "../foreverPickerRestore";
import { names, scenarios, type Scenario } from "./pickerModel";

const key = "forever:finder:language:v1";
type Draft = {
  choice: string;
  source: string;
  locations: string[];
  randomProperties: boolean;
  house: number;
  budget: string;
  selected: number[];
  mode: string;
  scenario: Scenario | "profile";
  seconds: string;
  targets: string;
  compare: Scenario[];
};

// A language change replaces the document. Only pass form choices, never an upload,
// inventory, account identifiers or a character profile. No data goes in the URL.
export function savePickerSwitch(lang: Lang, dungeon: string | null, draft: Draft) {
  const { choice, source, locations, randomProperties, house, budget, selected, mode, scenario, seconds, targets, compare } = draft;
  writeStoredJson(key, { lang, dungeon, at: Date.now(), choice, source, locations, randomProperties,
    house, budget, selected, mode, scenario, seconds, targets, compare }, "session");
}

export function readPickerSwitch(lang: Lang, dungeon: string | null): Draft | undefined {
  const saved = readStoredJson(key, "session") as (Draft & {lang: Lang; dungeon: string | null; at: number}) | null;
  if (!saved || saved.lang !== lang || saved.dungeon !== dungeon || !Number.isFinite(saved.at) ||
    Math.abs(Date.now() - saved.at) > 60_000) return;
  if (typeof saved.choice !== "string" || (saved.choice && saved.choice !== "main" && !Object.hasOwn(names, saved.choice)) ||
    !["market", "loot", "combined"].includes(saved.source) || !["quick", "full", "enhanced"].includes(saved.mode) ||
    !Array.isArray(saved.locations) || !saved.locations.every(id => typeof id === "string") ||
    typeof saved.randomProperties !== "boolean" || !Number.isSafeInteger(saved.house) ||
    !Array.isArray(saved.selected) || (saved.selected.length > 0 && !validSlots(saved.selected)) ||
    ![saved.budget, saved.seconds, saved.targets].every(value => typeof value === "string" && value.length <= 32) ||
    (saved.scenario !== "profile" && !scenarios.includes(saved.scenario)) ||
    !Array.isArray(saved.compare) || !saved.compare.every(id => scenarios.includes(id))) return;
  return saved;
}

export function clearPickerSwitch() {
  writeStored(key, null, "session");
}
