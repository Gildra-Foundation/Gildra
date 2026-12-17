import hall from "./shared/forever.module.css";
import { dungeonIndex } from "./dungeonIndex";
import { dungeonGuides } from "./dungeonGuides";
import { hallBosses, hallTrash } from "./hallOfThanes";
import { pullModel } from "./map/pullModel";
import { RaidCatalog } from "./raids/RaidCatalog";
import { AtlasSection } from "@/components/atlas";
import { p, type Lang } from "@/lib/i18n-paths";
import { ForeverFrame } from "./ForeverFrame";
import { ForeverArtCard, ForeverArtGrid, ForeverHero } from "./shared";
import { instanceCopy, playerCount } from "./instanceCopy";
import { foreverRaids, newDungeons } from "./instanceData";
import { ForeverDungeonCatalog } from "./ForeverDungeonCatalog";
import { instanceArt, instanceDoorPosition } from "./instanceArt";
import { allDungeons, dungeonFacts } from "./instanceFacts";
import { instanceName } from "./instanceLocalization";
import styles from "./foreverInstances.module.css";

export function ForeverInstances({ lang, kind }: { lang: Lang; kind: "raids" | "dungeons" }) {
  const t = instanceCopy[lang];
  if (kind === "raids") return <RaidCatalog lang={lang} />;
  const dungeons = allDungeons.map(dungeon => {
    const guide = dungeon.slug === "hall-of-thanes" ? { bosses: hallBosses, trash: hallTrash } : dungeonGuides[dungeon.slug];
    const { stops } = pullModel(dungeon.slug, guide, lang);
    return { ...dungeonFacts(dungeon, lang), ...dungeonIndex(dungeon.slug, lang, guide, stops), total: stops.length };
  });
  return <ForeverFrame lang={lang} className={hall.catalog} page={kind}>
    <ForeverHero lang={lang} className={styles.gateHero} trail={[{ label: t[kind] }]} title={t[kind]} lede={t.dungeonLede}
      stats={[{ value: dungeons.length, label: t.dungeons }, { value: dungeons.reduce((sum, dungeon) => sum + dungeon.bosses, 0), label: t.bosses }, { value: `${dungeons[0].min}–60`, label: t.level }]} />
    <AtlasSection><ForeverDungeonCatalog lang={lang} dungeons={dungeons} /></AtlasSection>
  </ForeverFrame>;
}

/** The three level-60 raids as doors of the Forever hub: painting, name, place, group size; a door opens the raid in the journal. */
export function ForeverRaidCards({ lang }: { lang: Lang }) {
  const t = instanceCopy[lang];
  return <ForeverArtGrid label={t.raids} min={240} fit strip>
    {foreverRaids.map(raid => <ForeverArtCard key={raid.id} href={p(lang, `/wow/forever/raids/${raid.id}`)} instance={raid.id} art={instanceArt(raid.id)!.src} artPosition={instanceDoorPosition(raid.id)}
      title={instanceName(raid.name, lang)} note={instanceName(raid.location, lang)} badge={playerCount(raid.players, lang)} sizes="(max-width: 700px) 62vw, 33vw" />)}
  </ForeverArtGrid>;
}

/** The nine new dungeons as doors of the Forever hub: painting, name, place, level band; a door opens the guide. */
export function ForeverDungeonCards({ lang }: { lang: Lang }) {
  const t = instanceCopy[lang];
  return <ForeverArtGrid className={styles.nine} label={t.newDungeons} min={140} strip>
    {newDungeons.map(dungeon => dungeonFacts(dungeon, lang)).map(d => <ForeverArtCard key={d.slug} href={p(lang, `/wow/forever/dungeons/${d.slug}`)} instance={d.slug} art={instanceArt(d.slug)!.src} artPosition={instanceDoorPosition(d.slug)}
      title={d.name} note={d.location} badge={`${d.min}–${d.max}`} ratio="3 / 4" sizes="(max-width: 700px) 62vw, (max-width: 1100px) 25vw, 160px" />)}
  </ForeverArtGrid>;
}
