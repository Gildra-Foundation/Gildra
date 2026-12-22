import { routeText, sourceName, type WowNameTable } from "@/lib/wow/wowNameTable";

/** Plain wording of the route notes kept in the data files. */
export type RouteLocale = "ru" | "en";

const subtitlesEn: Record<string, string> = {
  "Опасный большой пулл": "Dangerous large pull",
  "Обязательный мини-босс": "Required mini-boss",
  "Босс 1": "Boss 1",
  "Босс 2": "Boss 2",
  "Босс 3": "Boss 3",
  "Radiant Drake · переход": "Radiant Drake · travel",
  "Лейтенант + второй Destroyer": "Lieutenant + second Destroyer",
  "Лейтенант + Flamelasher": "Lieutenant + Flamelasher",
  "Финальный мини-босс": "Final mini-boss",
  "Финальный босс": "Final boss",
  "Активировать древние тотемы": "Activate the ancient totems",
  "Последняя охрана": "Last guard",
  "Собрать припасы": "Gather supplies",
  "Королевские звери": "Royal beasts",
};

/** Short step subtitles; English pages get the translated label when one exists. */
const subtitlesRu: Record<string, string> = {
  "Опасный большой пулл": "Большая опасная группа врагов",
  "Felonious crew": "Банда противников", "Mages + smugglers": "Маги и контрабандисты", "Barrels + freight": "Бочки и груз",
  Wrathguards: "Стражи", "Invokers + flayers": "Заклинатели и свежеватели", "Freight gauntlet": "Проход с грузом",
};
export function stopSubtitle(subtitle: string, locale: RouteLocale, names: WowNameTable, enemies?: readonly { name: string }[]) {
  if (locale === "en") return subtitlesEn[subtitle] ?? subtitle;
  const text = subtitlesRu[subtitle] ?? plainLanguage(subtitle, locale, names);
  // Group subtitles use the original NPC names carried by the route, rather
  // than abbreviated English labels. Stored names and route keys stay intact.
  if (/[A-Za-z]/.test(text) && enemies?.length) return [...new Set(enemies.map((enemy) => sourceName(names, enemy.name, locale)))].join(" + ");
  return text;
}

/** Route notes are written by players for players; this keeps the Russian notes free of raid slang. */
export function plainLanguage(text: string, locale: RouteLocale, names: Pick<WowNameTable, "route">) {
  if (locale === "en") return text;
  return routeText(names, text, locale)
    .replaceAll("Стакайте пак", "Соберите врагов вместе")
    .replaceAll("Стак у стены", "Соберитесь у стены")
    .replaceAll("треш", "обычные группы врагов")
    .replaceAll("пулл", "группу врагов")
    .replaceAll("мобов", "врагов")
    .replaceAll("паков", "групп врагов")
    .replaceAll("паком", "группой врагов")
    .replaceAll("пак", "группу врагов")
    .replaceAll("Bloodlust", "усиление всей группы")
    .replaceAll("bloodlust", "усиление всей группы")
    .replaceAll("нужен hard CC", "нужно сильное оглушение")
    .replaceAll("Hard CC", "Сильное оглушение")
    .replaceAll("hard CC", "сильное оглушение")
    .replaceAll("cooldowns", "сильные способности")
    .replaceAll("burst", "сильный урон")
    .replaceAll("mitigation", "защиту")
    .replaceAll("Mitigation", "Используйте защиту")
    .replaceAll("Групповой CD", "Сильную защиту группы")
    .replaceAll("танковый CD", "защиту танка")
    .replaceAll("CD", "защитное умение")
    .replaceAll("АоЕ", "массовое")
    .replaceAll("касты", "заклинания")
    .replaceAll("кастеры", "игроки, произносящие заклинания")
    .replaceAll("кикается", "нужно прервать")
    .replaceAll("кикнуть", "прервать")
    .replaceAll("киков", "прерываний")
    .replaceAll("Кикайте", "Прерывайте")
    .replaceAll("кикайте", "прерывайте")
    .replaceAll("Кики", "Прерывания")
    .replaceAll("кики", "прерывания")
    .replaceAll("Первый кик", "Первое прерывание")
    .replaceAll("главный кик", "главное прерывание")
    .replaceAll(" — кик ", " — прервать ")
    .replaceAll("диспелим", "снимаем")
    .replaceAll("диспелить", "снять")
    .replaceAll("двойной диспел", "одновременное снятие двух эффектов")
    .replaceAll("Пуржите", "Снимите усиление")
    .replaceAll("Пурж", "Снять усиление")
    .replaceAll("purge", "снимите усиление")
    .replaceAll("мили", "бойцы рядом с врагом")
    .replaceAll("ranged", "бойцы вдали")
    .replaceAll("melee", "ближней зоне")
    .replaceAll("адда", "дополнительного врага")
    .replaceAll("whelps", "маленьких драконов")
    .replaceAll("DoT", "периодического урона")
    .replaceAll("cleave", "урона по нескольким целям")
    .replaceAll("stop", "остановите")
    .replaceAll("abilities", "способностей")
    .replaceAll("tactical draft", "черновом плане боя")
    .replaceAll("NPC-сущности", "существа")
    .replaceAll("NPC ID", "игровых ID")
    .replaceAll("Skull/Cross", "череп/крест")
    .replaceAll("стаков", "уровней эффекта")
    .replaceAll("стаками", "уровнями эффекта")
    .replaceAll("дебафф", "негативный эффект")
    .replaceAll("прожимайтесь", "используйте защиту");
}
