"use client";
import { SpellCategory } from "./SpellCategory";
import { GuideValue } from "./shared/GuideValue";
import { dungeonCopy, dungeonText } from "../shared/dungeons/dungeonCopy";
import { ChevronsUp, Droplet, Heart, Shield } from "lucide-react";
import { unitAbilities } from "./map/unitAbilities";
import type { Stop } from "./map/pullModel";
import type { PartyRole } from "../shared/dungeons/useDungeonSave";
import { archiveEvidence, conflictingLevels } from "./creatureEvidence";
import { AbilityIcon } from "./DungeonIcon";
import { DungeonThreats } from "./DungeonThreats";
import { createContext, Fragment, useContext } from "react";
import type { Lang } from "@/lib/i18n-paths";
import { instanceName } from "./instanceLocalization";
import starts from "./castStarts.json";
import styles from "./intel.module.css";

function StartedCasts({ npc, lang }: { npc: number; lang: Lang }) {
  const rows = starts[String(npc) as keyof typeof starts];
  if (!rows) return null;
  const c = dungeonCopy[lang];
  return <details>
    <summary>{c.startsOnly}</summary>
    <small>{c.startsNote}</small>
    {rows.map(({ id, name, starts, build, icon }) =>
      <div key={id + build} data-cast-start={id} className={styles.started}>
        <AbilityIcon src={"/images/wow/forever/" + icon} />
        <span>{name[lang]} · #{id}<br /><small>{c.startedLabel} {starts} · {build}</small><SpellCategory id={id} lang={lang} /></span>
      </div>)}
  </details>;
}

type Text = Record<Lang, string>;
type HitSample = { min: number; max: number; avg: number; hits: number };
type Pace = {
  interval?: number;
  targets?: number;
  debuff?: number;
  interrupts?: { count: number; total: number };
};
type Spell = { pace?: Pace; damageSample?: HitSample; channelMs?: number; schoolMask: number; recorded?: { build: string; count: number }; id: number; name: Text; description?: Text | null; range?: string; castTime?: number; cooldown?: number };
type StatSample = { level: number; armor?: number; mana?: number };
type Census = {
  melee?: HitSample;
  slug: string;
  levels?: { level: number; armor: number; measurements: number }[];
};
type LogReadings = {
  mana?: number[];
  build: string;
  levels: { level: number; hp: number[]; melee?: { low: number; high: number; hits: number } }[];
};
type SharedCensus = {
  slug: string;
  ids: number[];
  level: number;
  armor: number;
  measurements: number;
  spell: number;
  pace: Pace;
};
type Person = { sharedCensus?: SharedCensus; levelHistory?: { levels: number[]; builds: number[] }[]; census?: Census; combatStats?: StatSample[]; observedHealth?: LogReadings; npcId: number; rank: string; tooltipLevel?: string; unitName?: Text; historical?: string[]; mana?: string; baseline?: string; unit: string; url: string; type: string | null; level: string; hp: string; armor: number | null; skills: Spell[] };
export type Records = Record<string, Person[]>;
export const Intel = createContext<Records>({});
const types: Record<string, string> = {
  Unspecified: "Без категории", Humanoid: "Гуманоид", Undead: "Нежить", Beast: "Животное", Elemental: "Элементаль",
  Demon: "Демон", Dragonkin: "Дракон", Mechanical: "Механизм", Giant: "Великан",
};

function hasArmorReadings(person: Person) {
  return person.combatStats?.some(row => row.armor !== undefined) || !!person.census?.levels?.length;
}

function CensusReadings({ data, lang }: { data: Census; lang: Lang }) {
  const copy = dungeonText(lang === "ru");
  const { melee } = data;
  return <div className={styles.readings} data-census={data.slug}>
    <small>{copy.logReadings} · <a href={`https://wowcensus.io/forever/npc/${data.slug}/`}
      target="_blank" rel="noreferrer">WoWCensus ↗</a></small>
    {data.levels?.map(row => <div data-census-level={row.level} key={row.level}>
      <strong>{copy.levelPrefix}{row.level}</strong>
      <span data-armor={row.armor}>{copy.armor}{row.armor.toLocaleString(lang)}</span>
      <small>{copy.measurements} {row.measurements.toLocaleString(lang)}</small>
    </div>)}
    {melee && <>
      <div data-melee-hits={melee.hits}>
        <strong>{copy.meleeHits} <GuideValue>{melee.min.toLocaleString(lang)}–{melee.max.toLocaleString(lang)}</GuideValue></strong>
        <span>{copy.averageHit} {melee.avg.toLocaleString(lang)}</span>
        <span>{copy.hitsLogged} {melee.hits.toLocaleString(lang)}</span>
      </div>
      <small>{copy.absorptionNote}</small>
    </>}
  </div>;
}

function LoggedStats({ log, lang }: { log: LogReadings; lang: Lang }) {
  const copy = dungeonText(lang === "ru");
  return <div className={styles.log} data-health-build={log.build}>
    <small>{copy.logReadings} · {log.build}</small>
    {log.levels.map(({ level, hp, melee }) => <div data-log-level={level} key={level}>
      <strong>{copy.levelPrefix}{level}</strong>
      <span>{copy.maxHealth} {hp.map(n => n.toLocaleString(lang)).join(" / ")}</span>
      {melee && <span data-raw-hits={melee.hits}>
        {copy.beforeArmor} <GuideValue>{melee.low.toLocaleString(lang)}
        {melee.high !== melee.low && `–${melee.high.toLocaleString(lang)}`}</GuideValue>
        {" · "}{copy.hitsLogged} {melee.hits.toLocaleString(lang)}
      </span>}
    </div>)}
    {log.mana && <span data-log-mana={log.mana.join(",")}>
      {copy.maxMana} {log.mana.map(n => n.toLocaleString(lang)).join(" / ")}
      {log.levels.length > 1 && <small> · {copy.manaAcrossLevels}</small>}
    </span>}
    <small>
      <a href="https://efficient.games" target="_blank" rel="noreferrer">Efficient Games</a>
      {" · "}<a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">CC BY 4.0</a>
    </small>
  </div>;
}

function MissingFacts({ person, ru }: { person: Person; ru: boolean }) {
  const fields: Record<string, string> = ru
    ? { level: "уровень", type: "тип", hp: "здоровье", armor: "броня", mana: "мана", skills: "список умений" }
    : { level: "level", type: "type", hp: "health", armor: "armor", mana: "mana", skills: "ability list" };
  const logs = conflictingLevels(person);
  const archive = archiveEvidence(person.historical, person.skills);
  const unknown = [
    !person.level && fields.level,
    !person.type && fields.type,
    !person.hp && !person.observedHealth && fields.hp,
    person.armor == null && !hasArmorReadings(person) && fields.armor,
    !person.skills.length && fields.skills,
  ].filter(Boolean);
  return <>
    {logs && <small className={styles.note} data-level-conflict={logs.join(",")}>
      {dungeonText(ru).levelConflict}
      {person.tooltipLevel && <> · {dungeonText(ru).tooltipLevel} {person.tooltipLevel}</>}
      {logs.some(level => !person.levelHistory?.some(row => row.levels.includes(level))) && <> · {dungeonText(ru).levelsSeen} {logs.join(", ")}</>}
      {person.levelHistory ? person.levelHistory.map(({ levels, builds }) =>
        <span className={styles.builds} key={levels[0]} data-level-history={levels.join(",")}>
          {dungeonText(ru).levelPrefix}{levels.join(", ")} · {dungeonText(ru).observedInBuilds} {builds.join(", ")}
        </span>
      ) : <><br />{dungeonText(ru).noLevelSamples}</>}
      <br />{dungeonText(ru).rangeUnconfirmed}
    </small>}
    {!!unknown.length && <small className={styles.note}>
      {dungeonText(ru).noVerifiedData} · {unknown.join(", ")}
    </small>}
    {archive.logged > 0 && <small className={styles.note} data-logged-skills={archive.logged}>
      {dungeonText(ru).loggedSkills} · <GuideValue>{archive.logged} / {person.skills.length}</GuideValue>
    </small>}
    {person.baseline && archive.fields.length > 0 && <small className={styles.note} data-archive-fields={archive.fields.join(",")}>
      <a target="_blank" rel="noreferrer" href={`https://foreverdungeons.com/dungeons/${person.baseline}/`}>
        {dungeonText(ru).historicalData} ↗
      </a> · {archive.fields.map(key => fields[key]).join(", ")}.
      {" "}{dungeonText(ru).archiveCaution}
    </small>}
  </>;
}

function CombatReadings({ rows, lang }: { rows: StatSample[]; lang: Lang }) {
  const copy = dungeonText(lang === "ru");
  return <div className={styles.readings} data-stat-version="1.60.1">
    <small>{copy.logReadings} · <a href="https://www.curseforge.com/wow/addons/mob-armor-forever/files/10193936"
      target="_blank" rel="noreferrer">ArmorDex ↗</a> · 1.60.1</small>
    {rows.map(row => <div key={row.level} data-stat-level={row.level}>
      <strong>{copy.levelPrefix}{row.level}</strong>
      {row.armor !== undefined && <span data-armor={row.armor}>{copy.armor}{row.armor.toLocaleString(lang)}</span>}
      {row.mana !== undefined && <span data-mana={row.mana}>{row.mana === 0 ? copy.noMana : copy.mana + row.mana.toLocaleString(lang)}</span>}
    </div>)}
  </div>;
}

function range(values: number[], lang: Lang) {
  if (!values.length) return;
  const min = Math.min(...values), max = Math.max(...values);
  return min === max ? min.toLocaleString(lang) : min.toLocaleString(lang) + "–" + max.toLocaleString(lang);
}

export function UnitFacts({ unit, lang, role }: { unit: Stop["units"][number]; lang: Lang; role: PartyRole }) {
  const people = useContext(Intel)[unit.name] ?? [];
  const ru = lang === "ru";
  const copy = dungeonText(ru);
  const spells = [...new Map(people.flatMap(p => p.skills).map(s => [s.id, s])).values()];
  const rows = unitAbilities(unit, spells, lang, role);
  return <div className={styles.facts}>
    {people.map(p => {
      const health = range(p.observedHealth?.levels.flatMap(row => row.hp) ?? [], lang) ?? p.hp?.replaceAll(",", ru ? " " : ",");
      const armor = range((p.combatStats ?? []).flatMap(row => row.armor ?? []), lang) ??
        range((p.census?.levels ?? []).map(row => row.armor), lang) ?? p.armor?.toLocaleString(lang);
      const mana = range(p.observedHealth?.mana ?? [], lang) ??
        range((p.combatStats ?? []).flatMap(row => row.mana ?? []), lang) ?? p.mana?.replaceAll(",", ru ? " " : ",");
      const level = range(conflictingLevels(p) ?? [], lang) ?? p.level;
      return <details key={p.url} className={styles.stats} data-npc-id={p.npcId}>
        <summary>
          {people.length > 1 && <strong>{p.unitName?.[lang] ?? instanceName(p.unit, lang)}</strong>}
          <span className={styles.kind}>{[p.type && (ru ? types[p.type] : p.type), copy.creatureRanks[p.rank as keyof typeof dungeonCopy.en.creatureRanks]].filter(Boolean).join(" · ")}</span>
          {level && <span title={copy.levelPrefix}><ChevronsUp aria-hidden="true" /><span className="sr-only">{copy.levelPrefix}</span>{level}</span>}
          {health && <span title={copy.maxHealth}><Heart aria-hidden="true" /><span className="sr-only">{copy.maxHealth}</span>{health}</span>}
          {armor && <span title={copy.armor}><Shield aria-hidden="true" /><span className="sr-only">{copy.armor}</span>{armor}</span>}
          {mana && mana !== "0" && <span title={copy.mana}><Droplet aria-hidden="true" /><span className="sr-only">{copy.mana}</span>{mana}</span>}
          {!health && !level && !armor && !mana && <span>{copy.noVerifiedData}</span>}
        </summary>
        <a target="_blank" rel="noreferrer" href={`https://azeroth.wiki/forever/creatures/${p.url}`}>Azeroth Wiki ↗</a>
        {p.combatStats && <CombatReadings rows={p.combatStats} lang={lang} />}
        {p.census && <CensusReadings data={p.census} lang={lang} />}
        {p.observedHealth && <LoggedStats log={p.observedHealth} lang={lang} />}
        <MissingFacts person={p} ru={ru} />
        {p.sharedCensus && <SharedSample data={p.sharedCensus} skills={p.skills} lang={lang} />}
        <StartedCasts npc={p.npcId} lang={lang} />
      </details>;
    })}
    {!people.length && <small className={styles.note}>{copy.noVerifiedData}</small>}
    <DungeonThreats name={unit.name} lang={lang} />
    {rows.map(({ title, icon, advice, spells, match }) => {
      const heading = <><AbilityIcon src={icon} /><span>{title}</span></>;
      return <section key={title} className={styles.ability} data-match={match || undefined}>
        {spells.length ? <details>
          <summary className={styles.spell}>{heading}</summary>
          {spells.map(s => <div key={s.id} data-fact-spell={s.id}>
            <Cast spell={s} lang={lang} />
            {s.pace && <ObservedPace sample={s.pace} lang={lang} />}
            {s.damageSample && <ObservedHits sample={s.damageSample} lang={lang} />}
          </div>)}
        </details> : <strong className={styles.staticSpell}>{heading}</strong>}
        {advice.map(text => <p key={text}>{text}</p>)}
      </section>;
    })}
  </div>;
}

export function Roster({ value, children }: { value: Records; children: React.ReactNode }) {
  return <Intel.Provider value={value}>{children}</Intel.Provider>;
}

function SharedSample({ data, skills, lang }: { data: SharedCensus; skills: Spell[]; lang: Lang }) {
  const c = dungeonCopy[lang];
  const spell = skills.find(row => row.id === data.spell);
  return <details data-shared-census={data.slug}>
    <summary>{c.groupedSample} · <GuideValue>{data.ids.join(" / ")}</GuideValue></summary>
    <small>{c.groupedCaution}</small>
    <div>{c.levelPrefix}{data.level} · {c.groupedArmor} {data.armor} · {c.groupedMeasures} {data.measurements}</div>
    {spell && <>
      <strong>{spell.name[lang]}</strong>
      <ObservedPace sample={data.pace} lang={lang} />
    </>}
    <a target="_blank" rel="noreferrer" href={`https://wowcensus.io/forever/npc/${data.slug}/`}>WoWCensus ↗</a>
  </details>;
}

function ObservedPace({ sample, lang }: { sample: Pace; lang: Lang }) {
  const c = dungeonCopy[lang];
  const { interval, targets, debuff, interrupts } = sample;
  return <span className={styles.cast} data-cast-pace>
    {interrupts && <strong>{c.observedInterrupts} <GuideValue>{interrupts.count} / {interrupts.total}</GuideValue></strong>}
    {interval && <small>{c.observedInterval} <GuideValue>≈ {interval}{c.secondsSuffix}</GuideValue></small>}
    {targets && <small>{c.observedTargets} {targets.toLocaleString(lang)}</small>}
    {debuff && <small>{c.observedDebuff} <GuideValue>≈ {debuff >= 60 && debuff % 60 === 0
      ? debuff / 60 + c.minutesUnit : debuff + c.secondsSuffix}</GuideValue></small>}
    <small>WoWCensus · {c.observedCaution}</small>
  </span>;
}

function ObservedHits({ sample, lang }: { sample: HitSample; lang: Lang }) {
  const copy = dungeonText(lang === "ru");
  const { min, max, avg, hits } = sample;
  const range = min === max ? min.toLocaleString(lang) : `${min.toLocaleString(lang)}–${max.toLocaleString(lang)}`;
  return <span className={styles.cast} data-spell-hits={hits}>
    <strong>{copy.observedDamage} <GuideValue>{range}</GuideValue></strong>
    <small>{copy.hitsLogged} {hits.toLocaleString(lang)}
      {hits > 1 && ` · ${copy.averageHit} ${avg.toLocaleString(lang)}`}</small>
    <small>WoWCensus · {copy.absorptionNote}</small>
  </span>;
}

function Cast({ spell, lang }: { spell: Spell; lang: Lang }) {
  const ru = lang === "ru";
  const copy = dungeonText(ru);
  const schools: Record<number, string> = copy.schools;
  const seconds = (ms: number) => <GuideValue>{(ms / 1000).toLocaleString(lang)}{copy.secondsSuffix}</GuideValue>;
  return <span className={styles.cast}>
    <small data-school={spell.schoolMask}>{copy.school} · {schools[spell.schoolMask]} · #{spell.id} · 1.60.1.71346</small>
    <SpellCategory id={spell.id} lang={lang} />
    {spell.recorded && <small data-cast-build={spell.recorded.build}>
      {dungeonText(ru).loggedCasts} · {spell.recorded.count.toLocaleString(lang)} · {spell.recorded.build}
    </small>}
    {spell.description?.[lang] || (dungeonText(ru).effectNoVerifiedData)}
    <small>{[
      spell.range && <GuideValue>{spell.range}{copy.yardsSuffix}</GuideValue>,
      spell.castTime === 0 && spell.channelMs === undefined && copy.instant,
      spell.castTime !== undefined && spell.castTime > 0 && <>{copy.castTime}{seconds(spell.castTime)}</>,
      spell.channelMs !== undefined && <>{copy.channel}{!!spell.channelMs && <> {seconds(spell.channelMs)}</>}</>,
      !!spell.cooldown && <>{copy.cooldown}{seconds(spell.cooldown)}</>,
    ].filter(Boolean).map((part, i) => <Fragment key={i}>{i > 0 && " · "}{part}</Fragment>)}</small>
  </span>;
}
