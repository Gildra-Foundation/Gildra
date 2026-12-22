import { AtlasCountUp } from "./AtlasCountUp";
import styles from "./AtlasStats.module.css";

/** A quiet row of counters under the promise of a hub. */
export function AtlasStats({ items }: { items: { value: number; label: string }[] }) {
  return <dl className={styles.stats}>{items.map(item => <div key={item.label}><dt>{item.label}</dt><dd><AtlasCountUp value={item.value} /></dd></div>)}</dl>;
}
