import type { Lang } from "@/lib/i18n-paths";
import flags from "./dungeonThreats.json";
import styles from "./intel.module.css";

const tags: Record<string, [string,string]> = {
  interrupt: ["Interruptible cast", "Можно прервать"], purge: ["Purge", "Снять усиление"],
  magic: ["Magic", "Магия"], curse: ["Curse", "Проклятие"], fear: ["Fear", "Страх"],
  poison: ["Poison", "Яд"], disease: ["Disease", "Болезнь"],
};
const defense: Record<string, [string,string]> = {
  Herod: ["Magic immunity during Whirlwind", "Невосприимчив к магии во время вихря"],
  Blazeroar: ["Fire immunity after transformation", "Невосприимчив к огню после превращения"],
  "Defias Evoker": ["Ward grants 10 s of fire immunity", "Оберег даёт невосприимчивость к огню на 10 с"],
  "Charlga Razorflank": ["Purity grants 2 s of immunity", "Чистота даёт невосприимчивость на 2 с"],
};
export function DungeonThreats({ name, lang }: { name: string; lang: Lang }) {
  const values = (flags[name as keyof typeof flags] ?? []).map(tag => tags[tag]);
  if (defense[name]) values.push(defense[name]);
  return values.length ? <div className={styles.danger}>{values.map(v => <span key={v[0]}>{v[lang === "ru" ? 1 : 0]}</span>)}</div> : null;
}
