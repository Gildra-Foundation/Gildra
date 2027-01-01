// Blizzard's render endpoint rejects the original filenames for these mounts.
// FileDataIDs from the WoW community listfile, images from Wowhead's icon CDN.
const mounts: Record<string, number> = {
  inv_trikebakermount_teal: 8270409,
  inv_trikebakermount_purple: 8270410,
  inv_trikebakermount_green: 8270411,
  inv_trikebakermount_blue: 8270412,
  unknown_7754350: 7754350,
  unknown_7933423: 7933423,
  unknown_7958551: 7958551,
  unknown_8199011: 8199011,
};

// Wowhead large icons by spell texture name (1291894, 194509) or pet FileDataID.
const catalog = new Map([
  ["inv_121_trinket_raid_ulatek_ritualvessel", "inv_121_trinket_raid_ulatek_ritualvessel"],
  ["spell_priest_power-word", "spell_priest_power-word"],
  ["unknown_8284180", "8284180"],
]);

export function localGameIcon(src: string) {
  const match = /^https:\/\/render\.worldofwarcraft\.com\/(?:classic-)?[a-z]+\/icons\/\d+\/([a-z0-9_-]+)\.jpg(?:\?.*)?$/i.exec(src);
  if (!match) return src;
  const name = match[1].toLowerCase();
  if (name === "ability_deathknight_asphixiate") return "/assets/wow/mythic/player-tools/ability_deathknight_asphixiate.jpg";
  const file = catalog.get(name);
  if (file) return `/images/wow/catalog-icons/${file}.jpg`;
  const id = mounts[name];
  return typeof id === "number" ? `/images/wow/mounts/${id}.jpg` : src;
}
