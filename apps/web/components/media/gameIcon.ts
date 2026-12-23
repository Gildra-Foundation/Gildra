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

export function localGameIcon(src: string) {
  const match = /^https:\/\/render\.worldofwarcraft\.com\/[a-z]+\/icons\/\d+\/([a-z0-9_]+)\.jpg(?:\?.*)?$/i.exec(src);
  const id = match && mounts[match[1].toLowerCase()];
  return typeof id === "number" ? `/images/wow/mounts/${id}.jpg` : src;
}
