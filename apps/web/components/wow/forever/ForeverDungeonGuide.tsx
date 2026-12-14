import { routeChoices, routeHeading } from "./routeChoices";
import { dungeonCopy } from "../shared/dungeons/dungeonCopy";
import { flag } from "./map/layers";
import intel from "./dungeonIntel.json";
import { Roster, type Records } from "./DungeonIntel";
import vignettes from "./dungeonVignettes.json";
import { chapter } from "./ChapterTitle";
import { DungeonNext } from "./DungeonNext";
import { dungeonPulls } from "./map/pullNotes";
import { DungeonPulls } from "./DungeonPulls";
import { notFound } from "next/navigation";
import { AtlasAnchorNav, AtlasSection } from "@/components/atlas";
import type { Lang } from "@/lib/i18n-paths";
import { ForeverFrame } from "./ForeverFrame";
import { ForeverPanel } from "./shared";
import { instanceName } from "./instanceLocalization";
import { instanceArt } from "./instanceArt";
import { dungeonGuideCopy } from "./dungeonGuideCopy";
import { DungeonPreparation } from "./DungeonPreparation";
import { hallBosses, hallTrash } from "./hallOfThanes";
import { dungeonGuides, type DungeonGuide } from "./dungeonGuides";
import { newDungeons, returningDungeonDetails } from "./instanceData";
import { InstanceLoot, guideItems, hasInstanceLoot } from "./InstanceLoot";
import { DungeonEncounters } from "./DungeonEncounters";
import { bossName } from "./encounterNames";
import { DungeonRoute } from "./DungeonRoute";
import { InstanceEnemies } from "./InstanceEnemies";
import { InstanceHeading } from "./InstanceHeading";
import { pullModel } from "./map/pullModel";
import { unitImage } from "./dungeonMedia";
import { InstanceMaps } from "./InstanceMaps";
import { hallGuideCopy } from "./hallGuideCopy";
import styles from "./dungeonGuide.module.css";

export async function ForeverDungeonGuide({ lang, slug }: { lang: Lang; slug: string }) {
  const guide: DungeonGuide = slug === "hall-of-thanes" ? {
    entrance: { ru: hallGuideCopy.ru.entrance, en: hallGuideCopy.en.entrance },
    bosses: hallBosses, trash: hallTrash, map: "", sources: [],
  } : dungeonGuides[slug];
  const dungeon = [...newDungeons, ...returningDungeonDetails].find(item => item.slug === slug);
  if (!guide || !dungeon) notFound();
  const t = hallGuideCopy[lang];
  const c = dungeonGuideCopy[lang];
  const route = pullModel(slug, guide, lang);
  const encounters = guide.bosses.map(boss => ({ ...boss, portrait: boss.portrait || unitImage(boss.name) }));
  const bosses = encounters.map(boss => ({ name: boss.name, label: bossName(boss, lang), portrait: boss.portrait }));
  const painting = instanceArt(slug);
  const drops = await guideItems(slug, lang);
  // Same creature slugs as the journal entries in dungeonIntel.
  const aliases: Record<string, string> = { "Ravasaur Hunters": "Izha'Rel and Tor'Rel", "Handler Ashka": "War Handler Ashka", "Overseer Mugg": "Overlord Mugg" };
  const key = (name: string) => (aliases[name] ?? name).toLowerCase().replace(/[^a-z0-9]/g, "");
  const journal = bosses.map((boss, i) => {
    const index = route.stops.findIndex(stop => stop.encounter === i + 1);
    const step = guide.route?.find(step => step.bosses.includes(boss.name));
    return {
      pull: index + 1, floor: route.stops[index]?.floor,
      context: vignettes[boss.name as keyof typeof vignettes]?.[lang] ?? step?.description[lang] ?? route.stops[index]?.notes[0],
      drops: drops.filter(drop => key(drop.boss) === key(boss.name)),
    };
  });
  const steps = guide.route?.length ? guide.route : route.stops.flatMap((stop, i) => {
    if (!stop.encounter) return [];
    const title = { en: `Pull ${i + 1} · Floor ${stop.floor}`, ru: `Пул ${i + 1} · Этаж ${stop.floor}` };
    const note = stop.notes[0] ?? "";
    return [{ title, description: { en: note, ru: note }, bosses: [bosses[stop.encounter - 1].name] }];
  });
  const chapters = steps.map(step => {
    const index = route.stops.findIndex(stop => stop.encounter && step.bosses.includes(bosses[stop.encounter - 1].name));
    return { ...step, pull: index + 1, floor: route.stops[index]?.floor };
  });
  const option = routeChoices[slug];
  const target = bosses.findIndex(b => b.name === option?.boss);
  const pulls = dungeonPulls[slug];
  return <ForeverFrame lang={lang} page="dungeons" dungeon={slug} art={painting?.src} artPosition={painting?.position}>
    <Roster value={Object.fromEntries([...new Set([
      ...bosses.map(b => b.name), ...(guide.trash ?? []).map(e => e.name),
      ...route.stops.flatMap(s => s.units.map(u => u.name)),
    ])].map(name => [name, (intel as Records)[name]]))}>
    <InstanceHeading floors={route.stops.map(stop => stop.floor)} lang={lang} dungeon={dungeon} />
    <AtlasAnchorNav label={c.sections} items={[
      { href: "#prepare", label: chapter("prepare", c.preparation) },
      { href: "#map", label: chapter("map", c.map) },
      ...(chapters.length ? [{ href: "#route", label: chapter("route", c.route) }] : []),
      ...(pulls ? [{ href: "#pulls", label: chapter("pulls", c.pulls) }] : []),
      { href: "#bosses", label: chapter("bosses", t.encounters) },
      ...(guide.trash?.length ? [{ href: "#enemies", label: chapter("enemies", c.enemies) }] : []),
      ...(hasInstanceLoot(slug) ? [{ href: "#loot", label: chapter("loot", c.loot) }] : []),
      { href: "#next", label: chapter("next", dungeonCopy[lang].next) },
    ]} />
    <DungeonPreparation slug={slug} guide={guide} lang={lang} />
    <AtlasSection id="map" title={chapter("map", c.map)}>
      <ForeverPanel><InstanceMaps flags={(lang === "en" ? route : pullModel(slug, guide, "en")).stops.map(flag)} slug={slug} {...route} name={instanceName(dungeon.name, lang)} lang={lang} /></ForeverPanel>
      {!!chapters.length && <ForeverPanel as="section" id="route" className={styles.routePanel} title={c.route} aria-label={c.route}>
        {option && target >= 0 && <aside className={styles.choice}>
          <strong>{routeHeading[lang]}</strong>
          <p>{option[lang]}</p>
          <a href={`#encounter-${target + 1}`}>{bosses[target].label} →</a>
        </aside>}
        <DungeonRoute steps={chapters} bosses={bosses} lang={lang} />
      </ForeverPanel>}
    </AtlasSection>
    {pulls && <AtlasSection id="pulls" title={chapter("pulls", c.pulls)}>
      <ForeverPanel><DungeonPulls positions={pulls.map(pull => route.stops.findIndex(stop => stop.notes.includes(pull[lang])) + 1)} roster={[...encounters, ...(guide.trash ?? [])]} pulls={pulls} lang={lang} /></ForeverPanel>
    </AtlasSection>}
    <AtlasSection id="bosses" title={chapter("bosses", t.encounters)}>
      <ForeverPanel><DungeonEncounters scene={painting?.src} journal={journal} bosses={encounters} lang={lang} /></ForeverPanel>
    </AtlasSection>
    {!!guide.trash?.length && <AtlasSection id="enemies" title={chapter("enemies", t.trash)}><InstanceEnemies enemies={guide.trash} lang={lang} /></AtlasSection>}
    <InstanceLoot items={drops} slug={slug} lang={lang} />
    <DungeonNext slug={slug} total={route.stops.length} lang={lang} />
    </Roster>
  </ForeverFrame>;
}
