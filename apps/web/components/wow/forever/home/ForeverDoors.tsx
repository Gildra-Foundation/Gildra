import { p, type Lang } from "@/lib/i18n-paths";
import { instanceArt } from "../instanceArt";
import { instanceCopy, playerCount } from "../instanceCopy";
import { foreverRaids, newDungeons } from "../instanceData";
import { dungeonFacts } from "../instanceFacts";
import { instanceName } from "../instanceLocalization";
import { ForeverArtCard, ForeverArtGrid } from "./ForeverCards";
import styles from "./foreverHome.module.css";

/** The three level-60 raids as doors of the Forever hub: painting, name, place, group size; a door opens the raid in the journal. */
export function ForeverRaidCards({ lang }: { lang: Lang }) {
  const t = instanceCopy[lang];
  return <ForeverArtGrid label={t.raids} min={240} fit strip>
    {foreverRaids.map(raid => <ForeverArtCard key={raid.id} href={p(lang, `/wow/forever/raids/${raid.id}`)} instance={raid.id} art={instanceArt(raid.id)!.src} artPosition={instanceArt(raid.id)!.position}
      title={instanceName(raid.name, lang)} note={instanceName(raid.location, lang)} badge={playerCount(raid.players, lang)} sizes="(max-width: 700px) 62vw, 33vw" />)}
  </ForeverArtGrid>;
}

/** The nine new dungeons as doors of the Forever hub: painting, name, place, level band; a door opens the guide. */
export function ForeverDungeonCards({ lang }: { lang: Lang }) {
  const t = instanceCopy[lang];
  return <ForeverArtGrid className={styles.nine} label={t.newDungeons} min={140} strip>
    {newDungeons.map(dungeon => dungeonFacts(dungeon, lang)).map(d => <ForeverArtCard key={d.slug} href={p(lang, `/wow/forever/dungeons/${d.slug}`)} instance={d.slug} art={instanceArt(d.slug)!.src} artPosition={instanceArt(d.slug)!.position}
      title={d.name} note={d.location} badge={`${d.min}–${d.max}`} ratio="3 / 4" sizes="(max-width: 700px) 62vw, (max-width: 1100px) 25vw, 160px" />)}
  </ForeverArtGrid>;
}
