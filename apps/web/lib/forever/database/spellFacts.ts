import type { ForeverLocale } from "./contract";

/** The snapshot gives the rank, the school and the cost of a spell in English only. */
const words: Readonly<Record<string, string>> = {
  Rank: "Уровень", Level: "Уровень", Tier: "Ступень", Passive: "Пассивная", Racial: "Расовая", "Racial Passive": "Расовая, пассивная",
  Shapeshift: "Смена облика", Summon: "Призыв", Apprentice: "Ученик", Journeyman: "Подмастерье", Expert: "Умелец", Artisan: "Искусник",
  "Any Pet": "Любой питомец", Cat: "Кошка", Bear: "Медведь", Boar: "Вепрь", Bird: "Птица", Crab: "Краб", Crocilisk: "Кроколиск", Gorilla: "Горилла",
  Horse: "Лошадь", Raptor: "Ящер", Scorpion: "Скорпид", Spider: "Паук", "Tall Strider": "Долгоног", Turtle: "Черепаха", Wolf: "Волк", Pig: "Свинья",
  Trap: "Ловушка", Bow: "Лук",
  Physical: "Физическая школа", Holy: "Свет", Fire: "Огонь", Nature: "Природа", Frost: "Лед", Shadow: "Тьма", Arcane: "Тайная магия",
  Mana: "маны", Energy: "энергии", Rage: "ярости", Focus: "концентрации", Health: "здоровья",
};
const word = (value: string) => Object.hasOwn(words, value) ? words[value] : undefined;

/** «Rank 3», «Any Pet - Rank 2»; nothing for the marks of the game's own testers. */
export function spellRank(value: string | undefined, lang: ForeverLocale) {
  const rank = value?.trim();
  if (!rank || /^(QASpell|Despawn|Rank 0)$/.test(rank)) return undefined;
  if (lang === "en") return rank;
  const parts = rank.split(" - ").map(part => {
    const [, name, step] = /^(.*?)(?: ([\d.]+))?$/.exec(part)!;
    const own = word(name);
    return own && (step ? `${own} ${step}` : own);
  });
  return parts.every(Boolean) ? parts.join(", ") : undefined;
}

export function spellSchool(value: string | undefined, lang: ForeverLocale) {
  return lang === "en" ? value : value?.split("/").map(school => word(school) ?? school).join(" / ");
}

/** «90 Mana», «25 Energy · 1 Combo Point». */
export function spellCost(value: string | undefined, lang: ForeverLocale) {
  if (lang === "en") return value;
  return value?.split(" · ").map(part => {
    const [, amount, unit] = /^(\S+) (.*)$/.exec(part) ?? [];
    if (unit?.startsWith("Combo Point")) return `очки серии приемов: ${amount}`;
    const own = unit && word(unit);
    return own ? `${amount} ед. ${own}` : part;
  }).join(" · ");
}
