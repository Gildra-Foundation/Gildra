"use client";
import { memo } from "react";
import { ArrowDown, ArrowUp } from "lucide-react";
import { AtlasSelect } from "@gildra/atlas-ui/AtlasField";
import { AtlasMoney } from "@gildra/atlas-ui/AtlasMoney";
import type { AuctionMarketItem } from "@/lib/wow/auctionBrowser";
import type { AuctionSortKey } from "@/lib/wow/auctionMarketSummary";
import { auctionCopy } from "./auctionCopy";
import { AuctionItemLabel, rankedName } from "./AuctionMarketParts";
import styles from "./auction.module.css";

type SortHandler = (key: AuctionSortKey | "", dir?: "asc" | "desc") => void;

/** Phones show no column heads, so sorting is one select beside the title. */
export function AuctionSort({ lang, sort, dir, onSort }: { lang: "ru" | "en"; sort: AuctionSortKey | ""; dir: "asc" | "desc"; onSort: SortHandler }) {
  const c = auctionCopy[lang];
  const options: [AuctionSortKey, "asc" | "desc", string][] = [["min", "asc", `${c.minPrice} ↑`], ["min", "desc", `${c.minPrice} ↓`], ["median", "asc", `${c.median} ↑`], ["median", "desc", `${c.median} ↓`], ["quantity", "desc", `${c.available} ↓`], ["quantity", "asc", `${c.available} ↑`], ["name", "asc", `${c.item} ↑`], ["name", "desc", `${c.item} ↓`]];
  return <AtlasSelect className={styles.mobileSort} aria-label={c.sortBy} value={sort ? `${sort}:${dir}` : ""} onChange={event => { const [key, order] = event.target.value.split(":") as [AuctionSortKey | "", "asc" | "desc"]; onSort(key, order); }}>
    <option value="">{c.newestFirst}</option>
    {options.map(([key, order, text]) => <option key={`${key}:${order}`} value={`${key}:${order}`}>{text}</option>)}
  </AtlasSelect>;
}

/**
 * One row per item: the cheapest unit, the median unit (half of all listed units cost less) and the units listed.
 * Column heads sort; the box on the left puts an item on the compare tray; the name opens the item.
 */
export function AuctionMarketTable({ items, lang, sort, dir, onSort, selected, onToggle, onOpen, mixed, label, opened, beside }: {
  items: readonly AuctionMarketItem[]; lang: "ru" | "en"; sort: AuctionSortKey | ""; dir: "asc" | "desc";
  onSort: SortHandler; selected: readonly number[]; onToggle: (item: AuctionMarketItem) => void;
  onOpen: (item: AuctionMarketItem) => void; mixed: boolean; label: string;
  /** "market:id" of the item on screen, and whether it stands beside the list (otherwise it is a dialog). */
  opened: string | null; beside: boolean;
}) {
  const c = auctionCopy[lang];
  const head = (key: AuctionSortKey, text: string, numeric = true) => {
    const active = sort === key;
    return <th scope="col" data-numeric={numeric || undefined} aria-sort={active ? (dir === "asc" ? "ascending" : "descending") : undefined}>
      <button type="button" className={styles.sortButton} data-active={active || undefined} onClick={() => onSort(key)}>
        <span>{text}</span>{active ? dir === "asc" ? <ArrowUp size={13} aria-hidden="true" /> : <ArrowDown size={13} aria-hidden="true" /> : null}
      </button>
    </th>;
  };
  return <table className={styles.marketTable} aria-label={label}>
    <thead><tr>
      <th scope="col" className={styles.pickCell}><span className={styles.srOnly}>{c.select}</span></th>
      {head("name", c.item, false)}{head("min", c.minPrice)}{head("median", c.median)}{head("quantity", c.available)}
    </tr></thead>
    <tbody>{items.map(item => { const key = `${item.market}:${item.itemId}`; return <MarketRow key={key} item={item} lang={lang} picked={selected.includes(item.itemId)} mixed={mixed} onToggle={onToggle} onOpen={onOpen} opened={opened === key} beside={beside} />; })}</tbody>
  </table>;
}

/** One market row. Memoised: picking an item for the comparison re-renders its own row only
 *  (the browser passes handlers with a stable identity). */
const MarketRow = memo(function MarketRow({ item, lang, picked, mixed, onToggle, onOpen, opened, beside }: {
  item: AuctionMarketItem; lang: "ru" | "en"; picked: boolean; mixed: boolean; opened: boolean; beside: boolean;
  onToggle: (item: AuctionMarketItem) => void; onOpen: (item: AuctionMarketItem) => void;
}) {
  const c = auctionCopy[lang], name = rankedName(item, lang);
  return <tr className={styles.marketRow} data-selected={picked || undefined} data-opened={opened || undefined}>
    <td className={styles.pickCell}>
      <label className={styles.pickHit}><input type="checkbox" className={styles.pick} checked={picked} onChange={() => onToggle(item)} aria-label={`${c.select}: ${name}`} /></label>
    </td>
    <th scope="row" className={styles.marketItem}>
      <button type="button" className={styles.itemOpen} data-item-open={`${item.market}:${item.itemId}`} onClick={() => onOpen(item)} aria-haspopup={beside ? undefined : "dialog"} aria-expanded={beside ? opened : undefined}>
        <AuctionItemLabel item={item} lang={lang} size={28} />
        {mixed && item.market === "realm" ? <span className={styles.marketTag}>{c.realmLots}</span> : null}
      </button>
    </th>
    <td data-numeric className={styles.minCell}><AtlasMoney value={item.minPrice} locale={lang} /></td>
    <td data-numeric data-label={c.median} className={styles.medianCell}><AtlasMoney value={item.medianPrice} locale={lang} /></td>
    <td data-numeric data-label={c.available} className={styles.quantity}>{item.quantity.toLocaleString(lang)}</td>
  </tr>;
});
