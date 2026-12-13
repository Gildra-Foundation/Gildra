import media from "./dungeonMedia.json";

const units: Record<string, string> = media.units;
const abilities: Record<string, string> = media.abilities;
export function unitImage(name: string) {
  const file = units[name.replace(/^\d+ × /, "")];
  return file && `/images/wow/forever/units/${file}`;
}

export function abilityImage(name: string) {
  const file = abilities[name];
  if (!file) return unitImage(name);
  return file.startsWith("/") ? file : `/images/wow/forever/abilities/${file}`;
}
