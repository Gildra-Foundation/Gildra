import type { Lang } from "@/lib/i18n";
import { inventoryTypeName } from "./inventoryTypes";
import { tooltipContentCopy } from "./tooltipContentCopy";

/** Words of the game a tooltip needs for the numbers and codes of its blocks. */
type Names = Record<string | number, readonly [en: string, ru: string]>;
const nameIn = (names: Names, key: string | number, lang: Lang) => names[key]?.[lang === "ru" ? 1 : 0];

const CLASSES: Names = {
  1: ["Warrior", "Воин"], 2: ["Paladin", "Паладин"], 3: ["Hunter", "Охотник"], 4: ["Rogue", "Разбойник"],
  5: ["Priest", "Жрец"], 6: ["Death Knight", "Рыцарь смерти"], 7: ["Shaman", "Шаман"], 8: ["Mage", "Маг"],
  9: ["Warlock", "Чернокнижник"], 10: ["Monk", "Монах"], 11: ["Druid", "Друид"],
  12: ["Demon Hunter", "Охотник на демонов"], 13: ["Evoker", "Пробудитель"],
};

const SPECIALIZATIONS: Names = {
  62:["Arcane","Тайная магия"],63:["Fire","Огонь"],64:["Frost","Лед"],65:["Holy","Свет"],66:["Protection","Защита"],70:["Retribution","Воздаяние"],
  71:["Arms","Оружие"],72:["Fury","Неистовство"],73:["Protection","Защита"],102:["Balance","Баланс"],103:["Feral","Сила зверя"],104:["Guardian","Страж"],105:["Restoration","Исцеление"],
  250:["Blood","Кровь"],251:["Frost","Лед"],252:["Unholy","Нечестивость"],253:["Beast Mastery","Повелитель зверей"],254:["Marksmanship","Стрельба"],255:["Survival","Выживание"],
  256:["Discipline","Послушание"],257:["Holy","Свет"],258:["Shadow","Тьма"],259:["Assassination","Ликвидация"],260:["Outlaw","Головорез"],261:["Subtlety","Скрытность"],
  262:["Elemental","Стихии"],263:["Enhancement","Совершенствование"],264:["Restoration","Исцеление"],265:["Affliction","Колдовство"],266:["Demonology","Демонология"],267:["Destruction","Разрушение"],
  268:["Brewmaster","Хмелевар"],269:["Windwalker","Танцующий с ветром"],270:["Mistweaver","Ткач туманов"],577:["Havoc","Истребление"],581:["Vengeance","Месть"],
  1467:["Devastation","Опустошитель"],1468:["Preservation","Хранитель"],1473:["Augmentation","Насыщение"],1480:["Devourer","Пожиратель"],
};

const BINDINGS: Names = {
  1: ["Binds when picked up", "Становится персональным при получении"],
  2: ["Binds when equipped", "Становится персональным при надевании"],
  3: ["Binds when used", "Становится персональным при использовании"],
  4: ["Quest Item", "Задание"],
};

const SKILLS: Names = {
  164: ["Blacksmithing", "Кузнечное дело"], 165: ["Leatherworking", "Кожевничество"],
  171: ["Alchemy", "Алхимия"], 197: ["Tailoring", "Портняжное дело"],
  202: ["Engineering", "Инженерное дело"], 333: ["Enchanting", "Наложение чар"],
  755: ["Jewelcrafting", "Ювелирное дело"], 773: ["Inscription", "Начертание"],
};

const ARMOR: Names = { 1: ["Cloth", "Ткань"], 2: ["Leather", "Кожа"], 3: ["Mail", "Кольчуга"], 4: ["Plate", "Латы"], 6: ["Shield", "Щит"] };

const WEAPONS: Names = {
  0: ["Axe", "Топор"], 1: ["Two-Handed Axe", "Двуручный топор"], 2: ["Bow", "Лук"], 3: ["Gun", "Ружьё"],
  4: ["Mace", "Дробящее"], 5: ["Two-Handed Mace", "Двуручное дробящее"], 6: ["Polearm", "Древковое"],
  7: ["Sword", "Меч"], 8: ["Two-Handed Sword", "Двуручный меч"], 9: ["Warglaive", "Боевой клинок"],
  10: ["Staff", "Посох"], 13: ["Fist Weapon", "Кистевое"], 15: ["Dagger", "Кинжал"], 18: ["Crossbow", "Арбалет"], 19: ["Wand", "Жезл"],
};

const EFFECT_PREFIXES: Names = {
  0: ["Use: ", "Использование: "], 1: ["Equip: ", "Если на персонаже: "], 2: ["Chance on hit: ", "Вероятность при попадании: "],
};

const POWERS: Names = { 0: ["Mana", "маны"], 1: ["Rage", "ярости"], 2: ["Focus", "концентрации"], 3: ["Energy", "энергии"] };

const REWARDS: Names = {
  item: ["Item", "Предмет"], currency: ["Currency", "Валюта"], money: ["Money", "Деньги"],
  experience: ["Experience", "Опыт"], reputation: ["Reputation", "Репутация"], spell: ["Spell", "Заклинание"],
  title: ["Title", "Звание"], other: ["Reward", "Награда"],
};

const LOOT_KINDS: Names = {
  creature: ["Loot", "Добыча"], pickpocket: ["Pickpocket", "Карманная кража"],
  skinning: ["Skinning", "Снятие шкур"], vendor: ["Vendor inventory", "Товары продавца"],
  container: ["Container", "Контейнер"], fishing: ["Fishing", "Рыбалка"], other: ["Other", "Другое"],
};

// A spell lists what a talent does to this spell. The reverse view
// (a talent listing its spells) uses the action as a heading instead.
const SPELL_TALENT_RELATIONS: Names = {
  grants: ["grants this spell", "даёт это заклинание"],
  replaces: ["replaces this spell", "заменяет это заклинание"],
  modifies: ["modifies this spell", "изменяет это заклинание"],
};

const TALENT_RELATIONS: Names = {
  grants: ["Grants", "Даёт"],
  replaces: ["Replaces", "Заменяет"],
  modifies: ["Modifies", "Изменяет"],
};

export const PLAYABLE_CLASS_IDS = Object.keys(CLASSES).map(Number);

export const className = (id: number, lang: Lang) => nameIn(CLASSES, id, lang) ?? "";
export const specializationName = (id: number, lang: Lang) => nameIn(SPECIALIZATIONS, id, lang) ?? "";
export const bindingLabel = (code: number, lang: Lang) => nameIn(BINDINGS, code, lang) ?? "";
export const effectPrefix = (trigger: number, lang: Lang) => nameIn(EFFECT_PREFIXES, trigger, lang) ?? "";
export const powerName = (type: number, lang: Lang) => nameIn(POWERS, type, lang) ?? tooltipContentCopy[lang].resource;
export const lootKindLabel = (kind: string, lang: Lang) => nameIn(LOOT_KINDS, kind, lang) ?? kind;
export const spellTalentRelationLabel = (relation: string, lang: Lang) => nameIn(SPELL_TALENT_RELATIONS, relation, lang) ?? "";
export const talentRelationLabel = (relation: string, lang: Lang) => nameIn(TALENT_RELATIONS, relation, lang) ?? relation;
export const inventoryTypeLabel = (code: number, lang: Lang) => inventoryTypeName(code, lang) ?? tooltipContentCopy[lang].equipment;
export const subclassLabel = (classId: number, subclassId: number, lang: Lang) =>
  nameIn(classId === 4 ? ARMOR : classId === 2 ? WEAPONS : {}, subclassId, lang) ?? "";

export function requiredSkillLabel(skillId: number, rank: number, lang: Lang) {
  const copy = tooltipContentCopy[lang];
  return `${copy.requires} ${nameIn(SKILLS, skillId, lang) ?? `${copy.skill2} ${skillId}`}${rank > 0 ? ` (${rank})` : ""}`;
}

export function questRewardTypeLabel(type: string, lang: Lang, externalId: number) {
  const label = nameIn(REWARDS, type, lang) ?? tooltipContentCopy[lang].reward;
  return externalId > 0 ? `${label} #${externalId}` : label;
}
