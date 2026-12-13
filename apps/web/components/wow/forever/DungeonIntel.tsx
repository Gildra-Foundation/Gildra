"use client";
import { AtlasTooltip } from "@gildra/atlas-ui/AtlasTooltip";
import { AbilityIcon } from "./DungeonIcon";
import { DungeonThreats } from "./DungeonThreats";
import { createContext, useContext } from "react";
import type { Lang } from "@/lib/i18n-paths";
import { instanceName } from "./instanceLocalization";
import styles from "./intel.module.css";

type Text = Record<Lang, string>;
type Spell = { id: number; name: Text; description?: Text | null; range?: string; castTime?: number; cooldown?: number };
type Person = { historical?: string[]; mana?: string; baseline?: string; unit: string; url: string; type: string | null; level: string; hp: string; armor: number | null; skills: Spell[] };
export type Records = Record<string, Person[]>;
export const Intel = createContext<Records>({});
const types: Record<string, string> = {
  Humanoid: "Гуманоид", Undead: "Нежить", Beast: "Животное", Elemental: "Элементаль",
  Demon: "Демон", Dragonkin: "Дракон", Mechanical: "Механизм", Giant: "Великан",
};

function MissingFacts({ person, ru }: { person: Person; ru: boolean }) {
  const fields: Record<string, string> = ru
    ? { level: "уровень", type: "тип", hp: "здоровье", armor: "броня", mana: "мана", skills: "список умений" }
    : { level: "level", type: "type", hp: "health", armor: "armor", mana: "mana", skills: "ability list" };
  const unknown = [
    !person.level && fields.level,
    (!person.type || person.type === "Unspecified") && fields.type,
    !person.hp && fields.hp,
    person.armor == null && fields.armor,
    !person.skills.length && fields.skills,
  ].filter(Boolean);
  return <>
    {!!unknown.length && <small className={styles.note}>
      {ru ? "Нет подтверждённых данных" : "No verified data"} · {unknown.join(", ")}
    </small>}
    {person.baseline && <small className={styles.note}>
      <a target="_blank" rel="noreferrer" href={`https://foreverdungeons.com/dungeons/${person.baseline}/`}>
        {ru ? "Архивные данные" : "Historical data"} ↗
      </a> · {person.historical?.map(key => fields[key]).join(", ")}.
      {" "}{ru ? "Для текущей версии нет подтверждённых данных." : "No verified data for the current version."}
    </small>}
  </>;
}

export function UnitFacts({ name, lang }: { name: string; lang: Lang }) {
  const people = useContext(Intel)[name];
  const ru = lang === "ru";
  if (!people) return null;
  return <>
  <DungeonThreats name={name} lang={lang} />
  <details className={styles.facts}>
    <summary>{ru ? "Характеристики и умения" : "Stats and abilities"}</summary>
    {people.map(p => <div key={p.url}>
      <a target="_blank" rel="noreferrer" href={`https://azeroth.wiki/forever/creatures/${p.url}`}>{instanceName(p.unit, lang)} ↗</a>
      <div>{[
        p.type && p.type !== "Unspecified" && (ru ? types[p.type] : p.type),
        p.level && (ru ? "Ур. " : "Lvl ") + p.level,
        p.hp && (ru ? "Здоровье " + p.hp.replaceAll(",", " ") : "Health " + p.hp),
        p.mana && (ru ? "Мана " + p.mana.replaceAll(",", " ") : "Mana " + p.mana),
        p.armor != null && (ru ? "Броня " : "Armor ") + p.armor.toLocaleString(lang),
      ].filter(Boolean).join(" · ")}</div>
      <MissingFacts person={p} ru={ru} />
      {p.skills.map(s => <details key={s.id}>
        <summary>{s.name[lang]}</summary>
        <Cast spell={s} lang={lang} />
      </details>)}
    </div>)}
  </details></>;
}

export function Roster({ value, children }: { value: Records; children: React.ReactNode }) {
  return <Intel.Provider value={value}>{children}</Intel.Provider>;
}

function Cast({ spell, lang }: { spell: Spell; lang: Lang }) {
  const ru = lang === "ru";
  const seconds = (ms: number) => (ms / 1000).toLocaleString(lang) + (ru ? " с" : " s");
  return <span className={styles.cast}>
    {spell.description?.[lang] || (ru ? "Эффект · нет подтверждённых данных" : "Effect · no verified data")}
    <small>{[
      spell.range && spell.range + (ru ? " ярд." : " yd"),
      spell.castTime === 0 ? (ru ? "Мгновенно" : "Instant") : spell.castTime && spell.castTime > 0 && (ru ? "Время применения " : "Cast time ") + seconds(spell.castTime),
      !!spell.cooldown && (ru ? "Восстановление " : "Cooldown ") + seconds(spell.cooldown),
    ].filter(Boolean).join(" · ")}</small>
  </span>;
}

export function SpellTip({ name, ability, lang }: { name: string; ability: string; lang: Lang }) {
  const spells = useContext(Intel)[name]?.flatMap(p => p.skills).filter(s => s.name.en === ability);
  return spells?.filter((s, i, all) => all.findIndex(other => other.id === s.id) === i).map(s => <Cast key={s.id} spell={s} lang={lang} />);
}

export function AbilityTip({ name, ability, lang, advice, icon, label }: {
  name: string; ability: string; lang: Lang; advice: string; icon: string; label?: string;
}) {
  const title = label ?? instanceName(ability, lang);
  return <AtlasTooltip focusable content={<div className={styles.tip}>
    <strong>{title}</strong>
    <SpellTip name={name} ability={ability} lang={lang} />
    <p>{advice}</p>
  </div>}>
    <span aria-label={title}><AbilityIcon src={icon} /></span>
  </AtlasTooltip>;
}
