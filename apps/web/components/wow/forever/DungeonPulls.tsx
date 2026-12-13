import { instanceName } from "./instanceLocalization";
import { DungeonPortrait } from "./DungeonPortrait";
import type { Lang } from "@/lib/i18n-paths";
import { unitImage } from "./dungeonMedia";
import styles from "./dungeonGuide.module.css";

import type { Pull } from "./map/pullNotes";
export { dungeonPulls } from "./map/pullNotes";

export function DungeonPulls({ pulls, lang, roster = [] }: { roster?: { name: string; portrait?: string }[]; pulls: Pull[]; lang: Lang }) {
  return <ul className={styles.pulls} data-forever-cascade="">{pulls.map(pull => <li key={pull.en}>
    <ul className={styles.routeBosses}>{pull.enemies.map(name => <li className={styles.routeBoss} key={name}>
      <DungeonPortrait src={roster.find(unit => unit.name === name)?.portrait || unitImage(name)} size={40} shape="circle" />{instanceName(name, lang)}
    </li>)}</ul>
    <p>{pull[lang]}</p>
  </li>)}</ul>;
}
