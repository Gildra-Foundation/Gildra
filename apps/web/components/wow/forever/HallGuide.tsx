import { dungeonTheme } from "./dungeonThemes";
import { DungeonPulls, dungeonPulls } from "./DungeonPulls";
import { AtlasAnchorNav, AtlasSection } from "@/components/atlas";
import type { Lang } from "@/lib/i18n-paths";
import { dungeonGuideCopy } from "./dungeonGuideCopy";
import { ForeverFrame } from "./ForeverFrame";
import { ForeverPanel } from "./shared";
import { instanceArt } from "./instanceArt";
import { InstanceMaps } from "./InstanceMaps";
import { DungeonEncounters } from "./DungeonEncounters";
import { pullModel } from "./map/pullModel";
import { hallGuideCopy } from "./hallGuideCopy";
import { hallBosses as bosses, hallTrash } from "./hallOfThanes";
import { newDungeons } from "./instanceData";
import { InstanceEnemies } from "./InstanceEnemies";
import { InstanceHeading } from "./InstanceHeading";
import { InstanceLoot, hasInstanceLoot } from "./InstanceLoot";

const hall = newDungeons.find(dungeon => dungeon.slug === "hall-of-thanes")!;

/** Hall of Thanes: its own guide — encounter areas on the map with the fight beside it. */
export function HallGuide({ lang }: { lang: Lang }) {
  const t = hallGuideCopy[lang];
  const c = dungeonGuideCopy[lang];
  const painting = instanceArt(hall.slug);
  const route = pullModel(hall.slug, { bosses, trash: hallTrash }, lang);
  const pulls = dungeonPulls["hall-of-thanes"];
  return <ForeverFrame lang={lang} page="dungeons" dungeon={hall.slug} art={painting?.src} artPosition={painting?.position}>
    <InstanceHeading lang={lang} dungeon={hall} lede={t.entrance} players={5} />
    <AtlasAnchorNav label={c.sections} items={[
      { href: "#map", label: c.map },
      { href: "#pulls", label: c.pulls },
      { href: "#bosses", label: t.encounters },
      { href: "#enemies", label: c.enemies },
      ...(hasInstanceLoot("hall-of-thanes") ? [{ href: "#loot", label: c.loot }] : []),
    ]} />
    <AtlasSection id="map" title={t.map}><ForeverPanel><InstanceMaps corner={dungeonTheme(hall.slug)!.corner} {...route} lang={lang} name={hall.name} /></ForeverPanel></AtlasSection>
    {pulls && <AtlasSection id="pulls" title={c.pulls}>
      <ForeverPanel><DungeonPulls pulls={pulls} lang={lang} /></ForeverPanel>
    </AtlasSection>}
    <AtlasSection id="bosses" title={t.encounters}>
      <ForeverPanel><DungeonEncounters bosses={bosses} lang={lang} /></ForeverPanel>
    </AtlasSection>
    <AtlasSection id="enemies" title={t.trash}>
      <InstanceEnemies enemies={hallTrash} lang={lang} />
    </AtlasSection>
    <InstanceLoot slug="hall-of-thanes" lang={lang} />
  </ForeverFrame>;
}
