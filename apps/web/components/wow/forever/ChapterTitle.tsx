import { Backpack, Footprints, Map, Route, Skull, Swords, Gem, Compass } from "lucide-react";
import styles from "./dungeonGuide.module.css";

const icons = { prepare: Backpack, map: Map, route: Route, pulls: Footprints, bosses: Skull, enemies: Swords, loot: Gem, next: Compass };
export function chapter(id: keyof typeof icons, label: string) {
  const Icon = icons[id];
  return <span className={styles.chapter}><Icon aria-hidden="true" />{label}</span>;
}
