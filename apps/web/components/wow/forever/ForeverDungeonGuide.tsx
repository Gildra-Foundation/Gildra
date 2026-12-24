import { notFound } from "next/navigation";
import { AtlasAnchorNav, AtlasSection } from "@/components/atlas";
import type { Lang } from "@/lib/i18n-paths";
import { DungeonNext } from "./DungeonNext";
import { DungeonPreparation } from "./DungeonPreparation";
import { DungeonQuests } from "./DungeonQuests";
import { DungeonRoute } from "./DungeonRoute";
import { EncounterRow, EnemyList, EnemyRow, type EncounterSkill } from "./Encounters";
import { EncounterStage } from "./EncounterStage";
import { ForeverFrame } from "./ForeverFrame";
import { InstanceHeading } from "./InstanceHeading";
import { InstanceLoot, guideItems, hasInstanceLoot } from "./InstanceLoot";
import { InstanceMaps } from "./InstanceMaps";
import { Roster } from "./DungeonIntel";
import { UnitStats } from "./UnitStats";
import { dungeonCopy } from "../shared/dungeons/dungeonCopy";
import { mapCopy } from "../shared/dungeons/foreverMap/mapCopy";
import { dungeonGuideCopy } from "./dungeonGuideCopy";
import { dungeonGuides } from "./dungeonGuides";
import type { DungeonGuide, Stop } from "./guide.types";
import intel from "./dungeonIntel.json";
import { unitImage } from "./dungeonMedia";
import vignettes from "./dungeonVignettes.json";
import { bossName } from "./encounterNames";
import { hallGuideCopy } from "./hallGuideCopy";
import { hallBosses, hallTrash } from "./hallOfThanes";
import { instanceArt } from "./instanceArt";
import { newDungeons, returningDungeonDetails } from "./instanceData";
import { instanceName } from "./instanceLocalization";
import { countsOnly, lootFrequency } from "./lootFrequency";
import { flag } from "./map/layers";
import { pullModel } from "./map/pullModel";
import { routeChoices, routeHeading } from "./routeChoices";
import type { Records } from "./unitStats";
import styles from "./dungeonGuide.module.css";

const people = intel as Records;
// Same creature slugs as the journal entries in dungeonIntel.
const aliases: Record<string, string> = { "Ravasaur Hunters": "Izha'Rel and Tor'Rel", "Handler Ashka": "War Handler Ashka", "Overseer Mugg": "Overlord Mugg" };
const lootKey = (name: string) => (aliases[name] ?? name).toLowerCase().replace(/[^a-z0-9]/g, "");
const unitSkills = (unit?: Stop["units"][number]): EncounterSkill[] => (unit?.skills ?? []).map(skill => ({ key: skill.ability, name: skill.label, text: skill.advice, icon: skill.icons.find(Boolean) }));

/** The one page of every Forever dungeon: heading, map with pulls, bosses, enemies, loot, quests, preparation. */
export async function ForeverDungeonGuide({ lang, slug }: { lang: Lang; slug: string }) {
  const guide: DungeonGuide = slug === "hall-of-thanes" ? {
    entrance: { ru: hallGuideCopy.ru.entrance, en: hallGuideCopy.en.entrance },
    bosses: hallBosses, trash: hallTrash, map: "", sources: [],
  } : dungeonGuides[slug];
  const dungeon = [...newDungeons, ...returningDungeonDetails].find(item => item.slug === slug);
  if (!guide || !dungeon) notFound();
  const c = dungeonGuideCopy[lang];
  const t = dungeonCopy[lang];
  const { credit, ...route } = pullModel(slug, guide, lang);
  const drops = await guideItems(slug, lang);
  const bosses = guide.bosses.map((boss, i) => {
    const pull = route.stops.findIndex(stop => stop.encounter === i + 1);
    const other = route.otherBosses.find(row => row.encounter === i + 1);
    const unit = route.stops[pull]?.units.find(row => row.name === boss.name) ?? other?.unit;
    const plan = [...(route.stops[pull]?.notes ?? other?.plan ?? []), vignettes[boss.name as keyof typeof vignettes]?.[lang], ...(boss.preparation ?? []).map(note => note[lang])];
    return {
      name: boss.name, label: bossName(boss, lang), portrait: boss.portrait || unitImage(boss.name), pull: pull + 1,
      notes: [...new Set(plan.filter((note): note is string => Boolean(note)))], skills: unitSkills(unit),
      items: drops.filter(drop => lootKey(drop.boss) === lootKey(boss.name)).map(({ id, name, icon, url, external, quality, rate }) => ({
        id, name: name[lang], icon, href: external ? undefined : url, quality, rate: rate && !countsOnly(rate) ? lootFrequency(rate, lang) : undefined,
      })),
    };
  });
  const enemies = new Map<string, { unit: Stop["units"][number]; pulls: number[] }>();
  const remember = (unit: Stop["units"][number], pull?: number) => {
    if (guide.bosses.some(boss => boss.name === unit.name)) return;
    const row = enemies.get(unit.name) ?? { unit, pulls: [] };
    if (pull) row.pulls.push(pull);
    enemies.set(unit.name, row);
  };
  route.stops.forEach((stop, i) => stop.units.forEach(unit => remember(unit, i + 1)));
  route.unplaced.forEach(unit => remember(unit));
  const dangerous = [...enemies.values()].filter(({ unit }) => unit.skills.length || people[unit.name]?.some(person => person.skills.length));
  const steps = (guide.route ?? []).map(step => {
    const index = route.stops.findIndex(stop => stop.encounter && step.bosses.includes(guide.bosses[stop.encounter - 1].name));
    return { ...step, pull: index + 1, floor: route.stops[index]?.floor };
  });
  const option = routeChoices[slug];
  const target = guide.bosses.findIndex(boss => boss.name === option?.boss);
  const painting = instanceArt(slug);
  const pullLink = (pull: number) => <a key={pull} href={`#pull-${pull}`}>{mapCopy[lang].pull} {pull}</a>;
  return <ForeverFrame lang={lang} page="dungeons" dungeon={slug} art={painting?.src} artPosition={painting?.position}>
    <InstanceHeading floors={route.stops.map(stop => stop.floor)} lang={lang} dungeon={dungeon} />
    <AtlasAnchorNav label={c.sections} items={[
      { href: "#map", label: c.map },
      { href: "#bosses", label: c.bosses },
      ...(dangerous.length ? [{ href: "#enemies", label: c.enemies }] : []),
      ...(hasInstanceLoot(slug) ? [{ href: "#loot", label: c.loot }] : []),
      { href: "#quests", label: c.quests },
      { href: "#prepare", label: t.beforeTheRun },
    ]} />
    <AtlasSection id="map" title={c.map} titleHidden>
      <Roster value={Object.fromEntries([...new Set([...bosses.map(boss => boss.name), ...enemies.keys()])].map(name => [name, people[name]]))}>
        <InstanceMaps flags={(lang === "en" ? route : pullModel(slug, guide, "en")).stops.map(flag)} slug={slug} {...route} name={instanceName(dungeon.name, lang)} lang={lang} />
      </Roster>
      {credit ? <p className={styles.credit}><a href={`https://sreyesmaps.com/mapas/${credit}`} target="_blank" rel="noreferrer">© Santiago Reyes</a></p> : null}
      {steps.length || option ? <section id="route" className={styles.route}>
        <h3>{c.route}</h3>
        {option && target >= 0 ? <p><strong>{routeHeading[lang]}:</strong> {option[lang]} <a href={`#encounter-${target + 1}`}>{bosses[target].label}</a></p> : null}
        {steps.length ? <DungeonRoute steps={steps} bosses={bosses} lang={lang} /> : null}
      </section> : null}
    </AtlasSection>
    <AtlasSection id="bosses" title={c.bosses}>
      <EncounterStage label={c.bosses} bosses={bosses.map((boss, i) => ({ name: boss.label, loot: boss.items.length > 0, row: <EncounterRow order={i + 1} lang={lang}
        name={boss.label} alias={lang === "ru" ? boss.name : undefined} portrait={boss.portrait} notes={boss.notes} skills={boss.skills} items={boss.items}
        facts={(people[boss.name] ?? []).map(person => <UnitStats key={person.npcId + person.unit} person={person} lang={lang} name={people[boss.name].length > 1 ? person.unitName?.[lang] ?? instanceName(person.unit, lang) : undefined} />)}
        links={boss.pull ? pullLink(boss.pull) : undefined} /> }))} />
    </AtlasSection>
    {dangerous.length ? <AtlasSection id="enemies" title={c.enemies}>
      <EnemyList>{dangerous.map(({ unit, pulls }) => <EnemyRow key={unit.name} name={unit.label} portrait={unit.portrait} skills={unitSkills(unit)}
        links={pulls.slice(0, 4).map(pullLink)} facts={people[unit.name]?.[0] ? <UnitStats person={people[unit.name][0]} lang={lang} /> : undefined} />)}</EnemyList>
    </AtlasSection> : null}
    <InstanceLoot items={drops} slug={slug} lang={lang} />
    <AtlasSection id="quests" title={c.quests}><DungeonQuests slug={slug} lang={lang} /></AtlasSection>
    <DungeonPreparation slug={slug} guide={guide} lang={lang} />
    <DungeonNext slug={slug} total={route.stops.length} lang={lang} />
  </ForeverFrame>;
}
