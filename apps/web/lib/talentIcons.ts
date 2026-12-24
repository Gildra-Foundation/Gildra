/** Shown for a talent whose picture is not known. */
export const UNVERIFIED_ICON = "/assets/wow/icon-unverified.svg";

/**
 * Icons Blizzard's render CDN does not serve by name (403), only by file id. The ids come from the
 * Game Data API spell media of a talent that uses the icon (/data/wow/media/spell/<id>, 2026-11-06).
 * A name missing here and from the CDN falls back on the client to /api/talents/icon?spell=<id>.
 */
const iconFileIds: Record<string, number> = {
  ability_rogue_shuriken_storm: 1373913,
  achievement_firelands_raid_ragnaros: 512617,
  achievement_guildperk_havegroup_willtravel: 413583,
  inv121_ability_hunter_aimedshot: 8026692,
  inv121_ability_shaman_ascendance_air: 8026696,
  inv121_ability_shaman_ascendance_fire: 8026697,
  inv121_ability_shaman_ascendance_water: 8026698,
  inv121_ability_warrior_javelineer: 8026700,
  inv12_apextalent_demonhunter__untetheredrage: 7636527,
  inv_10_specialreagentfoozles_tuskclaw_ice: 4643993,
  spell_firefrost_orb: 430840,
  spell_frost_ice_shards: 429385,
  spell_frost_piercing_chill: 429386,
  spell_frost_ring_of_frost: 464484,
  spell_frostfire_orb: 429384,
  spell_priest_power_word: 1386546,
  spell_priest_void_blast: 1386548,
  spell_priest_void_flay: 1386549,
  warlock__bloodstone: 538744,
};

const renderIcon = (name: string | number) => `https://render.worldofwarcraft.com/us/icons/56/${name}.jpg`;

/** The picture of a talent: by the file id of its icon, else the first address known, else the file of an icon name. */
export function resolveTalentIcon(iconName: string | undefined, known: Array<string | undefined>, fileName?: string) {
  const fileId = iconName ? iconFileIds[iconName.toLowerCase()] : undefined;
  const iconUrl = fileId ? renderIcon(fileId) : known.find(Boolean) ?? (fileName ? renderIcon(fileName) : undefined);
  return iconUrl
    ? { iconUrl, iconSource: "blizzard-render" as const, iconFallback: false }
    : { iconUrl: UNVERIFIED_ICON, iconSource: "fallback" as const, iconFallback: true };
}
