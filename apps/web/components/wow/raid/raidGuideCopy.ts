import { pluralRu } from "@gildra/atlas-ui/format";
import type { RaidMechanicTag } from "./raidGuideTags";
import type { CounterKind, GuideRole } from "./raidGuideTypes";
import type { RouteAction } from "./midnightRaidRoutes";
import type { RaidPullEnemy } from "./raidPullTypes";

type GuideCopy = {
  bossCount: (count: number) => string;
  roles: Record<GuideRole | "dps", string>;
  roleShort: Record<GuideRole, string>;
  tags: Record<RaidMechanicTag, string>;
  counters: Record<CounterKind, string>;
  noTool: Record<CounterKind, string>;
  pullActions: Record<RouteAction, string>;
  pullPriority: Record<RaidPullEnemy["priority"], string>;
  [key: string]: unknown;
};

/** Every visible word of the raid guides. Game terms (raids, bosses, spells, places) come from the data files. */
export const raidGuideCopy = {
  ru: {
    bossCount: (count: number) => `${count} ${pluralRu(count, "босс", "босса", "боссов")}`,
    bosses: "Боссы", bossNumber: "Босс", raidMap: "Карта рейда",
    difficulty: "Сложность", normal: "Обычный", heroic: "Героический",
    role: "Ваша роль", everyone: "Все", player: "Специализация", anySpec: "Специализация",
    priorities: "Как не умереть рейдом", abilities: "Способности босса", phases: "Ход боя", roleTitle: "Задачи ролей", places: "Где стоять", enemies: "Помощники босса",
    details: "Подробнее о бое", ability: "Способность", enemy: "Враг", happens: "Что происходит", answer: "Что делать", deadly: "Чаще всего губит рейд", start: "Начало боя",
    before: "До боя", video: "Видеоразбор",
    roles: { tank: "Танк", healer: "Целитель", melee: "Ближний бой", ranged: "Дальний бой", dps: "Бойцы" },
    roleShort: { tank: "Танк", healer: "Целитель", melee: "Ближний", ranged: "Дальний" },
    evokerRange: "Не отходите дальше радиуса действия своих заклинаний.",
    interruptTarget: "Кого прерывать", nextPhase: "Дальше", spells: "Способности",
    counters: { interrupt: "Ваше прерывание", stun: "Оглушить врагов", magic: "Снять магию", defend: "Личная защита", aoe: "Защита от массового урона" },
    noTool: { interrupt: "Прервать должен другой игрок.", stun: "Оглушить должен другой игрок.", magic: "Снять магию должен целитель.", defend: "Договоритесь с целителем о защите.", aoe: "Договоритесь с целителем о защите группы." },
    talent: "талант",
    tags: {
      interrupt: "Прервать", stun: "Оглушить", dispel: "Рассеять", dodge: "Увернуться", spread: "Разойтись", moveOut: "Унести от группы", soak: "Разделить урон", stack: "Собраться",
      position: "Позиция", adds: "Убить врагов", tank: "Танк", swap: "Смена танков", frontal: "Удар перед боссом", heal: "Лечение", defensive: "Защита", burst: "Максимум урона",
    },
    arenaView: "Вид арены", otherAngle: "Другой ракурс", arenaAlt: (boss: string) => `Арена: ${boss}`, enlarge: "Увеличить",
    floor: "Этаж", mapAlt: (floor: string) => `Карта: ${floor}`, lieutenants: "По дороге", pulls: "Враги между боссами",
    pullActions: { interrupt: "Прервать", stop: "Остановить контролем", dispel: "Снять усиление или эффект", move: "Выйти из опасной зоны", defensive: "Подготовить защиту", focus: "Сменить цель" },
    pullPriority: { critical: "Убить первым", high: "Следующая цель", normal: "После опасных", boss: "Босс" },
    pullRoles: { tank: "Танки", healer: "Целители", dps: "Бойцы" },
    noEnemies: "Точка сбора перед боссом.", nextBoss: "Следующий босс", close: "Закрыть",
    related: "Ещё для рейда", composition: "Планировщик состава", tierList: "Тир-лист рейдов",
    map: {
      zoomIn: "Приблизить", zoomOut: "Отдалить", fit: "Вписать", grid: "Сетка", route: "Маршрут", draw: "Наметить путь", finish: "Закончить",
      undo: "Убрать последнюю точку", clear: "Очистить свой путь", pan: "Карту можно прокручивать", drawing: "Добавляйте точки на карте", point: "Точка",
      help: "Коснитесь карты, чтобы добавить точку. С клавиатуры: стрелки — прицел, Enter — точка, Escape — закончить.",
    },
  },
  en: {
    bossCount: (count: number) => `${count} ${count === 1 ? "boss" : "bosses"}`,
    bosses: "Bosses", bossNumber: "Boss", raidMap: "Raid map",
    difficulty: "Difficulty", normal: "Normal", heroic: "Heroic",
    role: "Your role", everyone: "All", player: "Specialization", anySpec: "Specialization",
    priorities: "How not to wipe", abilities: "Boss abilities", phases: "How the fight goes", roleTitle: "Role tasks", places: "Where to stand", enemies: "Adds",
    details: "The fight in detail", ability: "Ability", enemy: "Enemy", happens: "What happens", answer: "What to do", deadly: "Wipes raids most often", start: "At the pull",
    before: "Before the pull", video: "Video guide",
    roles: { tank: "Tank", healer: "Healer", melee: "Melee", ranged: "Ranged", dps: "Damage" },
    roleShort: { tank: "Tank", healer: "Healer", melee: "Melee", ranged: "Ranged" },
    evokerRange: "Stay within range of your spells.",
    interruptTarget: "Interrupt", nextPhase: "Next", spells: "Abilities",
    counters: { interrupt: "Your interrupt", stun: "Stun adds", magic: "Dispel magic", defend: "Personal defensive", aoe: "AoE defensive" },
    noTool: { interrupt: "Assign the interrupt to another player.", stun: "Assign the stun to another player.", magic: "Assign the magic dispel to a healer.", defend: "Coordinate protection with a healer.", aoe: "Coordinate group protection with a healer." },
    talent: "talent",
    tags: {
      interrupt: "Interrupt", stun: "Stun", dispel: "Dispel", dodge: "Dodge", spread: "Spread", moveOut: "Take it out", soak: "Soak", stack: "Stack",
      position: "Position", adds: "Kill adds", tank: "Tank", swap: "Tank swap", frontal: "Frontal", heal: "Healing", defensive: "Defensive", burst: "Burst",
    },
    arenaView: "Arena view", otherAngle: "Another angle", arenaAlt: (boss: string) => `${boss} arena`, enlarge: "Enlarge",
    floor: "Floor", mapAlt: (floor: string) => `Map: ${floor}`, lieutenants: "Along the way", pulls: "Trash pulls",
    pullActions: { interrupt: "Interrupt", stop: "Crowd control", dispel: "Remove buff or debuff", move: "Leave danger", defensive: "Prepare mitigation", focus: "Switch target" },
    pullPriority: { critical: "Kill first", high: "Next target", normal: "Lower priority", boss: "Boss" },
    pullRoles: { tank: "Tanks", healer: "Healers", dps: "Damage" },
    noEnemies: "Rally point before the boss.", nextBoss: "Next boss", close: "Close",
    related: "More for your raid", composition: "Composition planner", tierList: "Raid tier list",
    map: {
      zoomIn: "Zoom in", zoomOut: "Zoom out", fit: "Fit", grid: "Grid", route: "Route", draw: "Sketch a path", finish: "Finish",
      undo: "Remove last point", clear: "Clear your path", pan: "The map can be scrolled", drawing: "Add points on the map", point: "Point",
      help: "Tap the map to add a point. Keyboard: arrows move the cursor, Enter adds a point, Escape finishes.",
    },
  },
} satisfies Record<"ru" | "en", GuideCopy>;
