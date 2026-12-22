"use client";
import { createContext, Fragment, useContext, type ReactNode } from "react";
import type { Lang } from "@/lib/i18n-paths";
import { dungeonCopy } from "../shared/dungeons/dungeonCopy";
import type { PartyRole } from "../shared/dungeons/useDungeonSave";
import { AbilityIcon } from "./DungeonIcon";
import { DungeonThreats } from "./DungeonThreats";
import { instanceName } from "./instanceLocalization";
import type { Stop } from "./map/pullModel";
import { unitAbilities } from "./map/unitAbilities";
import { GuideValue } from "./shared/GuideValue";
import { SpellCategory } from "./SpellCategory";
import { UnitStats } from "./UnitStats";
import { unitStats, type Pace, type Records, type Spell } from "./unitStats";
import styles from "./intel.module.css";

const Intel = createContext<Records>({});
export function Roster({ value, children }: { value: Records; children: ReactNode }) {
  return <Intel.Provider value={value}>{children}</Intel.Provider>;
}

/** An enemy of the open pull: its numbers and its abilities, the ones for the reader's role first. */
export function UnitFacts({ unit, lang, role }: { unit: Stop["units"][number]; lang: Lang; role: PartyRole }) {
  const people = useContext(Intel)[unit.name] ?? [];
  const copy = dungeonCopy[lang];
  const spells = [...new Map(people.flatMap(person => person.skills).map(spell => [spell.id, spell])).values()];
  return <div className={styles.facts}>
    {people.map(person => {
      const { melee } = unitStats(person, lang);
      return <Fragment key={person.url}>
        <UnitStats person={person} lang={lang} name={people.length > 1 ? person.unitName?.[lang] ?? instanceName(person.unit, lang) : undefined} />
        {melee && <p className={styles.melee}>{copy.beforeArmor} <GuideValue>{melee}</GuideValue></p>}
      </Fragment>;
    })}
    <DungeonThreats name={unit.name} lang={lang} />
    {unitAbilities(unit, spells, lang, role).map(({ title, icon, advice, spells, match }) => {
      const heading = <><AbilityIcon src={icon} /><span>{title}</span></>;
      return <section key={title} className={styles.ability} data-match={match || undefined}>
        {spells.length ? <details>
          <summary className={styles.spell}>{heading}</summary>
          {spells.map(spell => <Cast key={spell.id} spell={spell} lang={lang} />)}
        </details> : <strong className={styles.spell}>{heading}</strong>}
        {advice.map(text => <p key={text}>{text}</p>)}
      </section>;
    })}
  </div>;
}

function pace({ interval, targets, debuff, interrupts }: Pace, lang: Lang) {
  const copy = dungeonCopy[lang];
  return [
    interval && `${copy.observedInterval} ≈ ${interval}${copy.secondsSuffix}`,
    targets && `${copy.observedTargets} ${targets.toLocaleString(lang)}`,
    debuff && `${copy.observedDebuff} ≈ ${debuff >= 60 && debuff % 60 === 0 ? debuff / 60 + copy.minutesUnit : debuff + copy.secondsSuffix}`,
    interrupts && `${copy.observedInterrupts} ${interrupts.count} / ${interrupts.total}`,
  ];
}

function Cast({ spell, lang }: { spell: Spell; lang: Lang }) {
  const copy = dungeonCopy[lang];
  const schools: Record<number, string> = copy.schools;
  const seconds = (ms: number) => (ms / 1000).toLocaleString(lang) + copy.secondsSuffix;
  const hits = spell.damageSample;
  const facts = [
    schools[spell.schoolMask],
    spell.range && spell.range + copy.yardsSuffix,
    spell.castTime === 0 && spell.channelMs === undefined && copy.instant,
    !!spell.castTime && copy.castTime + seconds(spell.castTime),
    spell.channelMs !== undefined && copy.channel + (spell.channelMs ? " " + seconds(spell.channelMs) : ""),
    !!spell.cooldown && copy.cooldown + seconds(spell.cooldown),
    hits && `${copy.observedDamage} ${hits.min === hits.max ? hits.min.toLocaleString(lang) : `${hits.min.toLocaleString(lang)}–${hits.max.toLocaleString(lang)}`}`,
    ...(spell.pace ? pace(spell.pace, lang) : []),
  ].filter(Boolean);
  return <div className={styles.cast} data-fact-spell={spell.id}>
    {spell.description?.[lang] ? <p>{spell.description[lang]}</p> : null}
    <SpellCategory id={spell.id} lang={lang} />
    <small>{facts.map((fact, index) => <Fragment key={index}>{index > 0 && " · "}<GuideValue>{fact}</GuideValue></Fragment>)}</small>
  </div>;
}
