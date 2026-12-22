import type { Lang } from "@/lib/i18n-paths";
import type { CastAction, CastRole, LootSlot } from "./dungeonPage.types";

const plural = (n: number, one: string, few: string, many: string) =>
  n % 10 === 1 && n % 100 !== 11 ? one : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? few : many;

type Copy = {
  breadcrumbs: string; dungeon: string; favorite: string; entrance: string; close: string; facts: string;
  timer: string; bossesFact: string; forces: string;
  nav: string; route: string; bosses: string; enemies: string; loot: string; others: string;
  pull: string; group: string; unordered: string; boss: string;
  previous: string; next: string; pullList: string; allPulls: string; allGroups: string; enemyColumn: string; castsColumn: string; totalColumn: string;
  enemyCount: (count: number) => string; ofForces: (percent: string) => string; afterPull: (percent: string) => string; alsoHere: string; nothing: string;
  map: string; mapAlt: (dungeon: string) => string; retryMap: string; zoomIn: string; zoomOut: string; zoomReset: string; zoom: string;
  markers: string; filters: readonly [string, string, string, string, string]; noMarkers: string; path: string; startRun: string; clear: string; clearGroup: string; groups: string; allShown: string; empty: string;
  role: string; roles: Record<CastRole, string>; everyone: string; spec: string; specTitle: string;
  actions: Record<CastAction, string>; bloodlust: string;
  onPull: (pulls: number[]) => string; onGroup: (pulls: number[]) => string; stats: Record<number, string>; statsAndControl: string; level: string; health: string; controlTitle: string; control: Record<string, string>;
  searchEnemies: string; actionFilter: string; allActions: string; noEnemies: string; showAll: (count: number) => string;
  searchItems: string; key: string; andUp: string; endOfRun: string; vault: string; allBosses: string; allSlots: string; allClasses: string; allSpecs: string; bossFilter: string; slotFilter: string; classFilter: string; specFilter: string; mySpec: string; noItems: string; upgrades: string;
  slots: Record<LootSlot, string>;
  tools: string; mdtRoute: string; history: string; best: string;
};

const en: Copy = {
  breadcrumbs: "Breadcrumbs", dungeon: "Dungeon", favorite: "Favorite", entrance: "Entrance", close: "Close", facts: "Key facts",
  timer: "Timer", bossesFact: "Bosses", forces: "Enemy forces",
  nav: "Sections", route: "Route", bosses: "Bosses", enemies: "Enemies and abilities", loot: "Loot", others: "Other dungeons",
  pull: "Pull", group: "Group", unordered: "The numbers name enemy groups, not an order.", boss: "Boss",
  previous: "Previous", next: "Next", pullList: "Choose a pull", allPulls: "All pulls in a table", allGroups: "All groups in a table", enemyColumn: "Enemies", castsColumn: "Interrupt, stop, dispel", totalColumn: "Total",
  enemyCount: (count) => `${count} ${count === 1 ? "enemy" : "enemies"}`, ofForces: (percent) => `${percent} forces`, afterPull: (percent) => `${percent} in total`, alsoHere: "Also here", nothing: "Nothing special for this role.",
  map: "Pull map", mapAlt: (dungeon) => `Map of ${dungeon} with numbered pulls`, retryMap: "Load the map again", zoomIn: "Zoom in", zoomOut: "Zoom out", zoomReset: "Whole map", zoom: "Map scale",
  markers: "Show on the map", filters: ["All pulls", "Bosses", "Casts to stop", "Patrols", "Not cleared"], noMarkers: "Nothing left to show.", path: "Path", startRun: "Start run", clear: "Cleared", clearGroup: "Cleared", groups: "Groups", allShown: "All groups", empty: "No enemy positions for this dungeon.",
  role: "My role", roles: { all: "Everyone", tank: "Tank", healer: "Healer", dps: "Damage" }, everyone: "All", spec: "Choose spec", specTitle: "My spec and talents",
  actions: { interrupt: "Interrupt", stop: "Crowd control", dispel: "Dispel", purge: "Purge", focus: "Kill first", dodge: "Dodge", defend: "Defensive" }, bloodlust: "Bloodlust",
  onPull: (pulls) => `${pulls.length > 1 ? "Pulls" : "Pull"} ${pulls.join(", ")}`, onGroup: (pulls) => `${pulls.length > 1 ? "Groups" : "Group"} ${pulls.join(", ")}`,
  stats: { 3: "Agility", 4: "Strength", 5: "Intellect", 32: "Crit", 36: "Haste", 40: "Versatility", 49: "Mastery", 71: "Str / Agi / Int", 72: "Str / Agi", 73: "Agi / Int", 74: "Str / Int" },
  statsAndControl: "Health and control", level: "Level", health: "Base health", controlTitle: "Works on it", control: { Banish: "Banish", Silence: "Silence", Sap: "Sap", Knock: "Knock", Root: "Root", "Mind Control": "Mind Control", Taunt: "Taunt", Grip: "Grip", Hibernate: "Hibernate", Incapacitate: "Incapacitate", Polymorph: "Polymorph", "Sleep Walk": "Sleep Walk", "Shackle Undead": "Shackle Undead", "Mind Soothe": "Mind Soothe", Slow: "Slow", Repentance: "Repentance", Fear: "Fear", Disorient: "Disorient", Stun: "Stun", Imprison: "Imprison" },
  searchEnemies: "Enemy or ability", actionFilter: "What to do", allActions: "Any action", noEnemies: "No enemies match.", showAll: (count) => `Show all ${count}`,
  searchItems: "Item name", key: "Key level", andUp: "and higher", endOfRun: "End of run", vault: "Great Vault", allBosses: "All bosses", allSlots: "All slots", allClasses: "All classes", allSpecs: "All specs", bossFilter: "Boss", slotFilter: "Slot", classFilter: "Class", specFilter: "Specialization", mySpec: "My spec", noItems: "No items match.", upgrades: "Find upgrades for my character",
  slots: { HEAD: "Head", NECK: "Neck", SHOULDER: "Shoulders", BACK: "Back", CHEST: "Chest", WRIST: "Wrist", HANDS: "Hands", WAIST: "Waist", LEGS: "Legs", FEET: "Feet", FINGER_1: "Ring", TRINKET_1: "Trinket", MAIN_HAND: "Weapon", OFF_HAND: "Off hand" },
  tools: "Tools", mdtRoute: "Route for MDT", history: "My runs", best: "Best",
};

const ru: Copy = {
  breadcrumbs: "Навигация", dungeon: "Подземелье", favorite: "Избранное", entrance: "Вход", close: "Закрыть", facts: "Главное",
  timer: "Таймер", bossesFact: "Боссы", forces: "Силы врага",
  nav: "Разделы", route: "Маршрут", bosses: "Боссы", enemies: "Противники и способности", loot: "Добыча", others: "Другие подземелья",
  pull: "Пул", group: "Группа", unordered: "Номера обозначают группы врагов, а не порядок.", boss: "Босс",
  previous: "Назад", next: "Дальше", pullList: "Выбор пула", allPulls: "Все пулы таблицей", allGroups: "Все группы таблицей", enemyColumn: "Противники", castsColumn: "Прервать, остановить, снять", totalColumn: "Всего",
  enemyCount: (count) => `${count} ${plural(count, "враг", "врага", "врагов")}`, ofForces: (percent) => `${percent} сил`, afterPull: (percent) => `всего ${percent}`, alsoHere: "Ещё здесь", nothing: "Для этой роли ничего особенного.",
  map: "Карта пулов", mapAlt: (dungeon) => `Карта подземелья «${dungeon}» с номерами пулов`, retryMap: "Загрузить карту снова", zoomIn: "Приблизить", zoomOut: "Отдалить", zoomReset: "Вся карта", zoom: "Масштаб карты",
  markers: "Показать на карте", filters: ["Все пулы", "Боссы", "Что прервать", "Патрули", "Не пройдено"], noMarkers: "Показывать больше нечего.", path: "Путь", startRun: "Начать забег", clear: "Пройден", clearGroup: "Пройдена", groups: "Группы", allShown: "Все группы", empty: "Нет расположения врагов для этого подземелья.",
  role: "Моя роль", roles: { all: "Вся группа", tank: "Танк", healer: "Лекарь", dps: "Боец" }, everyone: "Все", spec: "Выбрать спек", specTitle: "Моя специализация и таланты",
  actions: { interrupt: "Прервать", stop: "Контроль", dispel: "Снять эффект", purge: "Снять усиление", focus: "Убить первым", dodge: "Уклониться", defend: "Защита" }, bloodlust: "Жажда крови",
  onPull: (pulls) => `${pulls.length > 1 ? "Пулы" : "Пул"} ${pulls.join(", ")}`, onGroup: (pulls) => `${pulls.length > 1 ? "Группы" : "Группа"} ${pulls.join(", ")}`,
  stats: { 3: "Ловкость", 4: "Сила", 5: "Интеллект", 32: "Крит", 36: "Скорость", 40: "Универсальность", 49: "Искусность", 71: "Сила / ловк. / инт.", 72: "Сила / ловк.", 73: "Ловк. / инт.", 74: "Сила / инт." },
  statsAndControl: "Здоровье и контроль", level: "Уровень", health: "Базовое здоровье", controlTitle: "Действует", control: {
    Banish: "Изгнание", Silence: "Немота", Sap: "Ошеломление", Knock: "Отбрасывание", Root: "Обездвиживание", "Mind Control": "Контроль над разумом", Taunt: "Провокация", Grip: "Притягивание",
    Hibernate: "Спячка", Incapacitate: "Паралич", Polymorph: "Превращение", "Sleep Walk": "Лунатизм", "Shackle Undead": "Сковывание нежити", "Mind Soothe": "Успокоение разума", Slow: "Замедление",
    Repentance: "Покаяние", Fear: "Страх", Disorient: "Дезориентация", Stun: "Оглушение", Imprison: "Пленение",
  },
  searchEnemies: "Противник или способность", actionFilter: "Что делать", allActions: "Любое действие", noEnemies: "Таких противников нет.", showAll: (count) => `Показать все: ${count}`,
  searchItems: "Название предмета", key: "Уровень ключа", andUp: "и выше", endOfRun: "В конце забега", vault: "Великое хранилище", allBosses: "Все боссы", allSlots: "Все слоты", allClasses: "Все классы", allSpecs: "Все специализации", bossFilter: "Босс", slotFilter: "Слот", classFilter: "Класс", specFilter: "Специализация", mySpec: "Мой спек", noItems: "Таких предметов нет.", upgrades: "Подобрать улучшения персонажу",
  slots: { HEAD: "Голова", NECK: "Шея", SHOULDER: "Плечи", BACK: "Спина", CHEST: "Грудь", WRIST: "Запястья", HANDS: "Кисти", WAIST: "Пояс", LEGS: "Ноги", FEET: "Ступни", FINGER_1: "Кольцо", TRINKET_1: "Аксессуар", MAIN_HAND: "Оружие", OFF_HAND: "Левая рука" },
  tools: "Инструменты", mdtRoute: "Маршрут для MDT", history: "Мои забеги", best: "Лучший",
};

export const dungeonPageCopy: Record<Lang, Copy> = { en, ru };
export type DungeonPageCopy = Copy;
