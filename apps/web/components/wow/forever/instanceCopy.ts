import { pluralRu } from "@gildra/atlas-ui/format";

export const instanceCopy = {
  en: { onWorldMap: "View on world map", search: "Search dungeons", yourLevel: "Your level", noResults: "No dungeons match.", raids: "Raids", dungeons: "Dungeons", raidLede: "Entrances, boss tactics and loot of the level 60 raids.", dungeonLede: "Maps with pulls, boss tactics and loot for levels 13 to 60.", newDungeons: "New dungeons", level: "Level", boss: "Boss", bosses: "Bosses", fresh: "New", searchHint: "Deadmines, Westfall, Ironforge…" },
  ru: { onWorldMap: "На карте мира", search: "Поиск подземелий", yourLevel: "Ваш уровень", noResults: "Подземелья не найдены.", raids: "Рейды", dungeons: "Подземелья", raidLede: "Входы, тактики боссов и добыча рейдов 60-го уровня.", dungeonLede: "Карты с пулами, тактики боссов и добыча для 13–60 уровней.", newDungeons: "Новые подземелья", level: "Уровень", boss: "Босс", bosses: "Боссы", fresh: "Новое", searchHint: "Мертвые копи, Западный Край, Стальгорн…" },
} as const;

/** "8 bosses" / "8 боссов": counted nouns of the instance cards. */
export const bossCount = (count: number, lang: "en" | "ru") => lang === "ru" ? `${count} ${pluralRu(count, "босс", "босса", "боссов")}` : `${count} ${count === 1 ? "boss" : "bosses"}`;
export const playerCount = (count: number, lang: "en" | "ru") => lang === "ru" ? `${count} ${pluralRu(count, "игрок", "игрока", "игроков")}` : `${count} ${count === 1 ? "player" : "players"}`;
