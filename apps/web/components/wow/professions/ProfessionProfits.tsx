"use client";
import { useMemo, useState } from "react";
import { AtlasMoney } from "@gildra/atlas-ui/AtlasMoney";
import { ProfessionItemLabel, tidy } from "./ProfessionParts";
import { profitRows, professionIconUrl } from "@/lib/wow/professions/leveling";
import type { ProfessionItem, ProfessionPrices, ProfessionRecipe } from "@/lib/wow/professions/types";
import { professionsCopy } from "./professionsCopy";
import styles from "./professions.module.css";

const FIRST = 10;

/** Crafts whose product sells for more than its reagents, best first. */
export function ProfessionProfits({ lang, recipes, items, prices }: { lang: "en" | "ru"; recipes: ProfessionRecipe[]; items: Record<string, ProfessionItem>; prices: ProfessionPrices }) {
  const c = professionsCopy[lang];
  const rows = useMemo(() => profitRows(recipes, items, prices).filter((row) => row.margin > 0), [recipes, items, prices]);
  const [all, setAll] = useState(false);
  if (!rows.length) return <p className={styles.notice}>{c.noProfit}</p>;
  const shown = all ? rows : rows.slice(0, FIRST);
  return <>
    <div className={styles.panel}>
      <table className={styles.table} data-lead="last" aria-label={c.profitLabel}>
        <thead><tr><th scope="col">{c.recipe}</th><th scope="col" data-numeric>{c.cost}</th><th scope="col" data-numeric>{c.sale}</th><th scope="col" data-numeric>{c.median}</th><th scope="col" data-numeric title={c.perCraft}>{c.margin}</th></tr></thead>
        <tbody>
          {shown.map((row) => {
            const product = items[row.recipe.output!.item];
            const rank = row.recipe.output?.ranks ? row.recipe.output.ranks.indexOf(row.output) + 1 : null;
            return <tr key={row.recipe.id}>
              <th scope="row">
                <ProfessionItemLabel lang={lang} name={row.recipe.output!.qty > 1 ? `${row.recipe.name[lang]} ×${row.recipe.output!.qty}` : row.recipe.name[lang]} icon={professionIconUrl(product?.icon)} quality={product?.quality ?? null} rank={rank} />
              </th>
              <td data-numeric data-label={c.cost}><AtlasMoney value={tidy(row.cost)} locale={lang} /></td>
              <td data-numeric data-label={c.sale}><AtlasMoney value={row.sale} locale={lang} /></td>
              <td data-numeric data-label={c.median}><AtlasMoney value={row.median} locale={lang} /></td>
              <td data-numeric className={styles.profit}>+<AtlasMoney value={row.margin < 100 ? Math.round(row.margin) : Math.round(row.margin / 100) * 100} locale={lang} /></td>
            </tr>;
          })}
        </tbody>
      </table>
    </div>
    <div className={styles.tableFoot}>
      <span className={styles.note}>{c.margin}: {c.perCraft}</span>
      {rows.length > FIRST ? <button type="button" className={styles.textButton} onClick={() => setAll(!all)} aria-expanded={all}>{all ? c.showLess : c.showAll(rows.length)}</button> : null}
    </div>
  </>;
}
