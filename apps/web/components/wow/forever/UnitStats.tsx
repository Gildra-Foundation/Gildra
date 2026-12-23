import { AtlasHidden } from "@gildra/atlas-ui/AtlasHidden";
import { ChevronsUp, Droplet, Heart, Shield } from "lucide-react";
import type { Lang } from "@/lib/i18n-paths";
import { dungeonCopy } from "../shared/dungeons/dungeonCopy";
import { unitStats, type Person } from "./unitStats";
import styles from "./encounters.module.css";

/** Level, health, armour and mana of a creature on one line. */
export function UnitStats({ person, lang, name }: { person: Person; lang: Lang; name?: string }) {
  const copy = dungeonCopy[lang];
  const stats = unitStats(person, lang);
  const values = [
    [copy.levelPrefix, stats.level, ChevronsUp], [copy.maxHealth, stats.health, Heart],
    [copy.armor, stats.armor, Shield], [copy.mana, stats.mana, Droplet],
  ] as const;
  const kind = [stats.type, copy.creatureRanks[person.rank as keyof typeof dungeonCopy.en.creatureRanks]].filter(Boolean).join(" · ");
  return <p className={styles.stats} data-npc-id={person.npcId}>
    {name ? <strong>{name}</strong> : null}
    {kind ? <span>{kind}</span> : null}
    {values.map(([label, value, Icon]) => value ? <span key={label} title={label.trim()}><Icon aria-hidden="true" /><AtlasHidden>{label} </AtlasHidden>{value}</span> : null)}
  </p>;
}
