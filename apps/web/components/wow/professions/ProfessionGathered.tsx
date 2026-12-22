import { MaterialPlaque } from "@/components/classic/material/MaterialPlaque";
import { AtlasMoney } from "@gildra/atlas-ui/AtlasMoney";
import { professionIconUrl } from "@/lib/wow/professions/leveling";
import type { ProfessionItem, ProfessionPrices } from "@/lib/wow/professions/types";
import { PROFESSION_KIT } from "./hub/professionKit";
import { ProfessionItemLabel, ProfessionRank } from "./ProfessionParts";
import { professionsCopy } from "./professionsCopy";
import { THIN_PLAQUE } from "./thinPlaque";
import styles from "./professions.module.css";

/** Prices of what the profession gathers, one row per item: both qualities stand side by side. On a gathering page it is the one painted plaque. */
export function ProfessionGathered({ lang, ids, items, prices, plaque = false }: { plaque?: boolean; lang: "en" | "ru"; ids: number[]; items: Record<string, ProfessionItem>; prices: ProfessionPrices }) {
  const c = professionsCopy[lang];
  const rows = ids.map((id) => ({ id, item: items[id], ranks: items[id]?.ranks ?? [id] }));
  const columns = Math.max(...rows.map((row) => row.ranks.length));
  const cells = Array.from({ length: columns }, (_, index) => index);
  const table = <table className={styles.gathered} aria-label={c.gatheredLabel}>
      <thead><tr><th scope="col">{c.item}</th>
        {cells.flatMap((index) => [
          <th key={`min${index}`} scope="col" className={index ? styles.second : undefined}>{columns > 1 ? <ProfessionRank rank={index + 1} lang={lang} /> : null} {c.min}</th>,
          <th key={`median${index}`} scope="col">{c.median}</th>, <th key={`listed${index}`} scope="col">{c.listed}</th>,
        ])}
      </tr></thead>
      <tbody>{rows.map(({ id, item, ranks }) => <tr key={id}>
        <th scope="row"><ProfessionItemLabel lang={lang} name={item?.name[lang] ?? null} icon={professionIconUrl(item?.icon)} quality={item?.quality ?? null} rank={null} /></th>
        {cells.flatMap((index) => {
          const price = prices[ranks[index]], second = index ? styles.second : undefined;
          return price ? [
            <td key={`min${index}`} className={second}>{ranks.length > 1 ? <span className={styles.cellRank}><ProfessionRank rank={index + 1} lang={lang} /></span> : null}<AtlasMoney value={price.min} locale={lang} /></td>,
            <td key={`median${index}`}><AtlasMoney value={price.median} locale={lang} /></td>, <td key={`listed${index}`}>{price.quantity.toLocaleString(lang)}</td>,
          ] : ["min", "median", "listed"].map((key) => <td key={`${key}${index}`} />);
        })}
      </tr>)}</tbody>
    </table>;
  return plaque ? <MaterialPlaque kit={PROFESSION_KIT} className={styles.plaque} style={THIN_PLAQUE}><div className={styles.plaqueBody}>{table}</div></MaterialPlaque> : <div className={styles.panel}>{table}</div>;
}
