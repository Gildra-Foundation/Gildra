import type { Lang } from "@/lib/i18n-paths";

type Kind = { en: string; ru: string };

/** What a record is, the way a player searches for it: "WoW Epic Item", «задание WoW». */
export const recordKinds: Record<string, Kind> = {
  activity: { en: "Reputation Activity", ru: "занятие для повышения репутации" },
  item: { en: "Item", ru: "предмет" }, spell: { en: "Spell", ru: "заклинание" }, creature: { en: "NPC", ru: "NPC" },
  quest: { en: "Quest", ru: "задание" }, recipe: { en: "Recipe", ru: "рецепт" }, mount: { en: "Mount", ru: "транспорт" },
  toy: { en: "Toy", ru: "игрушка" }, battle_pet: { en: "Battle Pet", ru: "боевой питомец" },
  transmog_set: { en: "Transmog Set", ru: "комплект обликов" }, achievement: { en: "Achievement", ru: "достижение" },
  keystone_guide: { en: "Mythic+ Guide", ru: "справка по ключам" },
  instance: { en: "Dungeon or Raid", ru: "подземелье или рейд" }, encounter: { en: "Boss", ru: "босс" },
  area: { en: "Location", ru: "место" }, map: { en: "Map", ru: "карта" }, faction: { en: "Faction", ru: "фракция" },
  currency: { en: "Currency", ru: "валюта" }, profession: { en: "Profession", ru: "профессия" }, class: { en: "Class", ru: "класс" },
  specialization: { en: "Specialization", ru: "специализация" }, pvp_talent: { en: "PvP Talent", ru: "PvP-талант" },
  item_set: { en: "Item Set", ru: "комплект предметов" }, enchantment: { en: "Enchantment", ru: "чары" }, gem: { en: "Gem", ru: "самоцвет" },
  talent: { en: "Talent", ru: "талант" },
};

export const recordSeoCopy = {
  en: {
    record: "Record",
    qualities: ["Poor", "Common", "Uncommon", "Rare", "Epic", "Legendary", "Artifact", "Heirloom"],
    elite: "Elite",
    itemLevel: (value: string) => `item level ${value}`,
    requires: (value: string) => `requires level ${value}`,
    level: (value: string) => `level ${value}`,
    skill: (value: number) => `skill ${value}`,
    reagents: (names: string) => `reagents: ${names}`,
    cast: (value: string) => `cast: ${value.toLowerCase()}`,
    range: (value: string) => `range ${value}`,
    cooldown: (value: string) => `cooldown ${value}`,
    article: (kind: string) => (/^(?:[aeio]|npc)/i.test(kind) ? "an" : "a"),
    more: ["The in-game tooltip, details and related records in the WowArcana database.", "The in-game tooltip, details and related records.", "Tooltip and related records."],
  },
  ru: {
    record: "запись",
    qualities: ["низкое качество", "обычное качество", "необычное качество", "редкое качество", "эпическое качество", "легендарное качество", "артефакт", "наследуемый"],
    elite: "элита",
    itemLevel: (value: string) => `уровень предмета ${value}`,
    requires: (value: string) => `требуется уровень ${value}`,
    level: (value: string) => `уровень ${value}`,
    skill: (value: number) => `навык ${value}`,
    reagents: (names: string) => `реагенты: ${names}`,
    cast: (value: string) => `применение: ${value.toLowerCase()}`,
    range: (value: string) => `дальность ${value}`,
    cooldown: (value: string) => `восстановление ${value}`,
    article: () => "",
    more: ["Игровая подсказка, свойства и связанные записи в базе данных WowArcana.", "Игровая подсказка, свойства и связанные записи.", "Подсказка и связанные записи."],
  },
} satisfies Record<Lang, unknown>;
