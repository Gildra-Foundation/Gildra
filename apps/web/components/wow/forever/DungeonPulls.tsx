import type { Lang } from "@/lib/i18n-paths";
import { unitImage } from "./dungeonMedia";
import styles from "./dungeonGuide.module.css";

import type { Pull } from "./map/pullNotes";
export { dungeonPulls } from "./map/pullNotes";

export function DungeonPulls({ pulls, lang, roster = [] }: { roster?: { name: string; portrait?: string }[]; pulls: Pull[]; lang: Lang }) {
  return <ul className={styles.pulls}>{pulls.map(pull => <li key={pull.en}>
    <ul className={styles.routeBosses}>{pull.enemies.map(name => <li className={styles.routeBoss} key={name}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={roster.find(unit => unit.name === name)?.portrait || unitImage(name)} width={40} height={40} alt="" loading="lazy" />{name}
    </li>)}</ul>
    <p>{pull[lang]}</p>
  </li>)}</ul>;
}
