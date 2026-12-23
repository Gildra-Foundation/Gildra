import data from "@/data/wow/rotation/abilities.json";
import { abilityIcon, wowIconUrl } from "@/lib/games/wow/assets";
import { isHealerRotation } from "./healerLogModel";
import { gameAbilityName } from "./abilityNames";
import { resolveRotationAbilitySpellId } from "./spellIds";
import type { RotationAbility, RotationPreset } from "./types";

/** `icon`: the game's icon file, by number or by name. */
export type RotationAbilityRecord = { spellId: number; icon: string; en: string; ru: string };

/** Built by scripts/build-wow-rotation-abilities.mjs; null marks a token the game has no spell for. */
const specs: Readonly<Record<string, Readonly<Record<string, RotationAbilityRecord | null>>>> = data.specs;

/** The game's own record of an ability of a specialization's priority list ("arms-warrior", "mortal-strike"). */
export function rotationAbilityRecord(slug: string, abilityId: string): RotationAbilityRecord | undefined {
  const abilities = Object.hasOwn(specs, slug) ? specs[slug] : undefined;
  return abilities && Object.hasOwn(abilities, abilityId) ? abilities[abilityId] ?? undefined : undefined;
}

/** An ability of the simulation worker's list with the game's name, spell and icon. */
export function identifyRotationAbility(slug: string, entry: RotationAbility): RotationAbility {
  const record = rotationAbilityRecord(slug, entry.id);
  const spellId = resolveRotationAbilitySpellId(entry.id, entry.spellId || record?.spellId);
  // The simulator action collects a soul fragment. Show Shattered Souls (204254)
  // without turning the action into a cast or assigning it a spell ID.
  const fragment = slug === "havoc-demon-hunter" && entry.id === "pick-up-fragment"
    ? "/images/wow/catalog-icons/ability_demonhunter_shatteredsouls.jpg" : "";
  // The worker's hint names only the engine: nothing a player can use. No real ability icon → empty:
  // AbilityIcon draws a neutral placeholder instead of repeating the specialization portrait on every ability.
  return { ...entry, hint: "", name: record?.en ?? gameAbilityName(entry.name), iconUrl: entry.iconUrl || wowIconUrl(record?.icon) || abilityIcon(entry.id) || fragment, ...(spellId ? { spellId } : {}) };
}

/** Russian names of a preset's abilities by spell, in the shape of localizeRotationCatalog. */
export function russianAbilityNames(preset: Pick<RotationPreset, "slug" | "abilities">) {
  const names = new Map<number, { name: string; description: string }>();
  for (const ability of preset.abilities) {
    const record = rotationAbilityRecord(preset.slug, ability.id);
    if (record && ability.spellId) names.set(ability.spellId, { name: record.ru, description: "" });
  }
  return names;
}

/** Share of abilities without an icon and a Russian name above which a page stays out of search engines. */
const MAX_UNNAMED_SHARE = 0.1;

/**
 * Whether /wow/rotation/<slug> is open to search engines and listed in the sitemap. The simulation has no
 * priority list for healers: their page is built from combat logs (healerLogs.ts) and closes itself without them.
 */
export function isRotationIndexable(slug: string): boolean {
  if (isHealerRotation(slug)) return true;
  if (!Object.hasOwn(specs, slug)) return false;
  const abilities = Object.values(specs[slug]);
  return abilities.length > 0 && abilities.filter((record) => !record).length <= abilities.length * MAX_UNNAMED_SHARE;
}
