import type { Lang } from "@/lib/i18n-paths";
import { conflictingLevels } from "./creatureEvidence";

type Text = Record<Lang, string>;
type HitSample = { min: number; max: number };
export type Pace = { interval?: number; targets?: number; debuff?: number; interrupts?: { count: number; total: number } };
export type Spell = {
  id: number; name: Text; description?: Text | null; schoolMask: number; range?: string;
  castTime?: number; channelMs?: number; cooldown?: number; pace?: Pace; damageSample?: HitSample;
};
/** One creature of the client journal (dungeonIntel.json); an encounter can hold several. */
export type Person = {
  npcId: number; unit: string; unitName?: Text; type: string | null; rank: string; url: string;
  level: string; tooltipLevel?: string; hp: string; mana?: string; armor: number | null; skills: Spell[];
  census?: { levels?: { level: number; armor: number }[] };
  combatStats?: { level: number; armor?: number; mana?: number }[];
  observedHealth?: { mana?: number[]; levels: { level: number; hp: number[]; melee?: { low: number; high: number } }[] };
};
export type Records = Record<string, Person[]>;

const types: Record<string, string> = {
  Humanoid: "Гуманоид", Undead: "Нежить", Beast: "Животное", Elemental: "Элементаль",
  Demon: "Демон", Dragonkin: "Дракон", Mechanical: "Механизм", Giant: "Великан",
};

function range(values: number[], lang: Lang) {
  if (!values.length) return;
  const min = Math.min(...values), max = Math.max(...values);
  return min === max ? min.toLocaleString(lang) : `${min.toLocaleString(lang)}–${max.toLocaleString(lang)}`;
}

/** What a player compares about a creature, as text of the page's language; a measured value wins over the archive. */
export function unitStats(person: Person, lang: Lang) {
  const number = (value?: string) => value?.replaceAll(",", lang === "ru" ? " " : ",");
  const levels = person.observedHealth?.levels ?? [];
  const mana = range(person.observedHealth?.mana ?? [], lang) ?? range((person.combatStats ?? []).flatMap(row => row.mana ?? []), lang) ?? number(person.mana);
  return {
    type: person.type && person.type !== "Unspecified" ? lang === "ru" ? types[person.type] : person.type : undefined,
    level: range(conflictingLevels(person) ?? [], lang) ?? person.level,
    health: range(levels.flatMap(row => row.hp), lang) ?? number(person.hp),
    armor: range((person.combatStats ?? []).flatMap(row => row.armor ?? []), lang) ?? range((person.census?.levels ?? []).map(row => row.armor), lang) ?? person.armor?.toLocaleString(lang),
    mana: mana === "0" ? undefined : mana,
    melee: range(levels.flatMap(row => row.melee ? [row.melee.low, row.melee.high] : []), lang),
  };
}
