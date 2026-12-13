"use client";
import { createContext, useContext } from "react";
import type { Lang } from "@/lib/i18n-paths";
import { instanceName } from "./instanceLocalization";
import styles from "./intel.module.css";

type Text = Record<Lang, string>;
type Spell = { id: number; name: Text; description?: Text | null; range?: string; castTime?: number; cooldown?: number };
type Person = { unit: string; url: string; type: string | null; level: string; hp: string; armor: number | null; skills: Spell[] };
export type Records = Record<string, Person[]>;
export const Intel = createContext<Records>({});
const types: Record<string, string> = {
  Humanoid: "Гуманоид", Undead: "Нежить", Beast: "Животное", Elemental: "Элементаль",
  Demon: "Демон", Dragonkin: "Дракон", Mechanical: "Механизм", Giant: "Великан",
};

export function UnitFacts({ name, lang }: { name: string; lang: Lang }) {
  const people = useContext(Intel)[name];
  const ru = lang === "ru";
  if (!people) return null;
  return <details className={styles.facts}>
    <summary>{ru ? "Характеристики и умения" : "Stats and abilities"}</summary>
    {people.map(p => <div key={p.url}>
      <a target="_blank" rel="noreferrer" href={`https://azeroth.wiki/forever/creatures/${p.url}`}>{instanceName(p.unit, lang)} ↗</a>
      <div>{[
        p.type && (ru ? types[p.type] : p.type),
        p.level && (ru ? "Ур. " : "Lvl ") + p.level,
        p.hp && (ru ? "Здоровье " + p.hp.replaceAll(",", " ") : "Health " + p.hp),
        p.armor != null && (ru ? "Броня " : "Armor ") + p.armor,
      ].filter(Boolean).join(" · ") || (ru ? "Характеристики пока неизвестны" : "Stats unavailable")}</div>
    </div>)}
  </details>;
}
