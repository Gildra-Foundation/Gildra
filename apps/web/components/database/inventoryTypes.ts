import type { Lang } from "@/lib/i18n-paths";

const LABELS: Record<number, readonly [en: string, ru: string]> = {
  1: ["Head", "Голова"], 2: ["Neck", "Шея"], 3: ["Shoulder", "Плечи"], 5: ["Chest", "Грудь"],
  6: ["Waist", "Пояс"], 7: ["Legs", "Ноги"], 8: ["Feet", "Ступни"], 9: ["Wrist", "Запястья"],
  10: ["Hands", "Кисти рук"], 11: ["Finger", "Палец"], 12: ["Trinket", "Аксессуар"],
  13: ["One-Hand", "Одноручное"], 14: ["Shield", "Щит"], 15: ["Ranged", "Дальний бой"],
  16: ["Back", "Спина"], 17: ["Two-Hand", "Двуручное"], 21: ["Main Hand", "Правая рука"],
  22: ["Off Hand", "Левая рука"], 23: ["Held In Off-hand", "Левая рука"], 26: ["Ranged", "Дальний бой"],
};

/** The same slots as the catalog summaries name them (`inventoryType`). */
const CODES: Record<string, number> = {
  HEAD: 1, NECK: 2, SHOULDER: 3, SHOULDERS: 3, CHEST: 5, ROBE: 5, WAIST: 6, LEGS: 7, FEET: 8, WRIST: 9, WRISTS: 9, HAND: 10, HANDS: 10,
  FINGER: 11, TRINKET: 12, WEAPON: 13, SHIELD: 14, RANGED: 15, THROWN: 15, CLOAK: 16, TWOHWEAPON: 17, WEAPONMAINHAND: 21, WEAPONOFFHAND: 22, HOLDABLE: 23, RANGEDRIGHT: 26,
};

/** Name of an equipment slot by the game's inventory type (its number or its code); nothing for what is not worn. */
export function inventoryTypeName(type: number | string | undefined, lang: Lang): string | undefined {
  const code = typeof type === "string" ? CODES[type] : type;
  return code === undefined ? undefined : LABELS[code]?.[lang === "ru" ? 1 : 0];
}
