import { DungeonPulls, dungeonPulls } from "./DungeonPulls";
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
import { InstanceLoot, hasInstanceLoot } from "./InstanceLoot";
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

export function ForeverDungeonGuide({ lang, slug }: { lang: Lang; slug: string }) {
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
  const pulls = dungeonPulls[slug];
  return <ForeverFrame lang={lang} page="dungeons" dungeon={slug} art={painting?.src} artPosition={painting?.position}>
    <InstanceHeading lang={lang} dungeon={dungeon} />
    <AtlasAnchorNav label={c.sections} items={[
      { href: "#prepare", label: c.preparation },
      { href: "#map", label: c.map },
      ...(guide.route?.length ? [{ href: "#route", label: c.route }] : []),
      ...(pulls ? [{ href: "#pulls", label: c.pulls }] : []),
      { href: "#bosses", label: t.encounters },
      ...(guide.trash?.length ? [{ href: "#enemies", label: c.enemies }] : []),
      ...(hasInstanceLoot(slug) ? [{ href: "#loot", label: c.loot }] : []),
    ]} />
    <DungeonPreparation slug={slug} guide={guide} lang={lang} />
    <AtlasSection id="map" title={c.map}>
      <ForeverPanel><InstanceMaps slug={slug} {...route} name={instanceName(dungeon.name, lang)} lang={lang} /></ForeverPanel>
      {!!guide.route?.length && <ForeverPanel as="section" id="route" className={styles.routePanel} title={c.route} aria-label={c.route}>
        <DungeonRoute steps={guide.route} bosses={bosses} lang={lang} />
      </ForeverPanel>}
    </AtlasSection>
    {pulls && <AtlasSection id="pulls" title={c.pulls}>
      <ForeverPanel><DungeonPulls roster={[...encounters, ...(guide.trash ?? [])]} pulls={pulls} lang={lang} /></ForeverPanel>
    </AtlasSection>}
    <AtlasSection id="bosses" title={t.encounters}>
      <ForeverPanel><DungeonEncounters bosses={encounters} lang={lang} /></ForeverPanel>
    </AtlasSection>
    {!!guide.trash?.length && <AtlasSection id="enemies" title={t.trash}><InstanceEnemies enemies={guide.trash} lang={lang} /></AtlasSection>}
    <InstanceLoot slug={slug} lang={lang} />
  </ForeverFrame>;
}
