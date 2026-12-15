import styles from "./intel.module.css";
import type { Lang } from "@/lib/i18n-paths";
import categories from "./spellCategories.json";
import { spellCategoryCopy } from "./spellCategoryCopy";

const bySpell: Record<string, number[]> = categories;

export function SpellCategory({ id, lang }: { id: number; lang: Lang }) {
  const pair = bySpell[id];
  if (!pair) return null;
  const c = spellCategoryCopy[lang];
  const dispel: Record<number, string> = c.dispel;
  const mechanic: Record<number, string> = c.mechanic;
  const labels = [dispel[pair[0]], mechanic[pair[1]]].filter(Boolean);
  return <small className={styles.category} data-spell-category={id}>{c.effect} · {labels.join(" · ")}</small>;
}
