/** Interface copy of the tier workspace (/tier-lists, /ru/tier-lists).
 *  Game names are resolved from the existing localized game catalog. */
import type { TierRole } from "@/lib/platform/games/intelligence";
import type { Lang } from "@/lib/i18n-paths";

export type TierLocale = Lang;
export type KeyRange = "all" | "high" | "middle" | "low";

const ruPlural = (n: number, one: string, few: string, many: string) => {
  const rule = new Intl.PluralRules("ru-RU").select(n);
  return rule === "one" ? one : rule === "few" ? few : many;
};

export const tierCopy = {
  ru: {
    breadcrumbsLabel: "Навигация",
    title: "Тир-листы: Mythic+, рейды и арена",
    noticeTitle: "Это образец, а не текущая статистика",
    noticeText: (count: number) => `Сохранённый набор: ${count} ${ruPlural(count, "специализация", "специализации", "специализаций")} бойцов для Mythic+.`,
    // Controls
    controlsLabel: "Параметры рейтинга",
    mode: "Режим",
    modes: { mythic_plus: "Mythic+", raid: "Рейды", pvp: "Арена" },
    content: "Подземелье или рейд",
    allDungeons: "Все подземелья",
    allRaids: "Все рейды",
    bosses: "Отдельные боссы",
    keyRange: "Уровень ключа",
    keys: { all: "Все ключи", high: "+15 и выше", middle: "+7–14", low: "+2–6" } satisfies Record<KeyRange, string>,
    difficulty: "Сложность",
    difficulties: {
      raid_myth: "Эпохальный", raid_hero: "Героический", raid_normal: "Обычный",
      raid_h10: "Героический 10", raid_h25: "Героический 25", raid_n10: "Обычный 10", raid_n25: "Обычный 25",
    } as Record<string, string>,
    role: "Роль",
    roles: { dps: "Бойцы", healer: "Лекари", tank: "Танки" } satisfies Record<TierRole, string>,
    searchPlaceholder: "Найти спек…",
    allClasses: "Все классы",
    updating: "Обновление…",
    // Results heading
    resultsMythic: "Тир-лист Mythic+",
    resultsRaid: "Тир-лист рейдов",
    resultsArena: "Тир-лист арены",
    view: "Вид",
    views: { tiers: "Тиры", list: "Список", compare: "Сравнение" },
    rank: "№",
    heroes: "Героические таланты",
    talents: "Таланты",
    close: "Закрыть",
    // Table
    tier: "Тир",
    spec: "Специализация",
    score: "Очки",
    maxKey: "Макс. ключ",
    trend: "Тренд",
    tierMark: (tier: string) => `Тир ${tier}`,
    trendUp: (n: number) => `рост на ${n}`,
    trendDown: (n: number) => `падение на ${n}`,
    trendFlat: "без изменений",
    empty: "По выбранным фильтрам специализаций нет.",
    emptySample: "В образце есть только специализации бойцов для Mythic+.",
    rate: { dps: "Урон/с", hps: "Лечение/с" },
    classLabel: "Класс",
    searchLabel: "Поиск",
    popularity: "Популярность",
    popularityShort: "Попул.",
    classesLink: "Классы и специализации",
  },
  en: {
    breadcrumbsLabel: "Breadcrumbs",
    title: "Mythic+, raid and arena tier lists",
    noticeTitle: "This is a sample, not current statistics",
    noticeText: (count: number) => `A saved set of ${count} Mythic+ damage specializations.`,
    controlsLabel: "Ranking options",
    mode: "Mode",
    modes: { mythic_plus: "Mythic+", raid: "Raids", pvp: "Arena" },
    content: "Dungeon or raid",
    allDungeons: "All dungeons",
    allRaids: "All raids",
    bosses: "Individual bosses",
    keyRange: "Key range",
    keys: { all: "All keys", high: "+15 and above", middle: "+7 to +14", low: "+2 to +6" } satisfies Record<KeyRange, string>,
    difficulty: "Difficulty",
    difficulties: {
      raid_myth: "Mythic", raid_hero: "Heroic", raid_normal: "Normal",
      raid_h10: "Heroic 10", raid_h25: "Heroic 25", raid_n10: "Normal 10", raid_n25: "Normal 25",
    } as Record<string, string>,
    role: "Role",
    roles: { dps: "Damage", healer: "Healers", tank: "Tanks" } satisfies Record<TierRole, string>,
    searchPlaceholder: "Find a spec…",
    allClasses: "All classes",
    updating: "Updating…",
    resultsMythic: "Mythic+ tier list",
    resultsRaid: "Raid tier list",
    resultsArena: "Arena tier list",
    view: "View",
    views: { tiers: "Tiers", list: "List", compare: "Compare" },
    rank: "#",
    heroes: "Hero talents",
    talents: "Talents",
    close: "Close",
    tier: "Tier",
    spec: "Specialization",
    score: "Score",
    maxKey: "Max key",
    trend: "Trend",
    tierMark: (tier: string) => `Tier ${tier}`,
    trendUp: (n: number) => `up ${n}`,
    trendDown: (n: number) => `down ${n}`,
    trendFlat: "no change",
    empty: "No specializations match the selected filters.",
    emptySample: "The sample only holds Mythic+ DPS specializations.",
    rate: { dps: "DPS", hps: "HPS" },
    classLabel: "Class",
    searchLabel: "Search",
    popularity: "Popularity",
    popularityShort: "Pop.",
    classesLink: "Classes and specializations",
  },
} as const;

export type TierCopy = (typeof tierCopy)[TierLocale];
