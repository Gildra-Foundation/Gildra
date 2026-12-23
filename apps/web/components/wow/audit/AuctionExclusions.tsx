import { useMemo, useState } from "react";
import { auctionGearVariantSelectionKey } from "@/lib/wow/auctionGearExclusions";
import { auctionFormats } from "./auctionFormat";
import type { SearchResult } from "./auctionGearJob";
import { GearPlannerItem, gearPlannerItemStatDescription } from "./GearPlannerItem";
import styles from "./auctionGearOptimizer.module.css";
import tools from "./characterTools.module.css";

/** The items the player took out of the search, each with a way back. */
export function AuctionExclusions({ items, excluded, excludedVariantKeys, locale, locked, onRestore }: {
  items: SearchResult["items"]; excluded: Set<string>; excludedVariantKeys: Set<string>;
  locale: "ru" | "en"; locked: boolean; onRestore: (optionId: string) => void;
}) {
  const t = (r: string, e: string) => locale === "ru" ? r : e;
  const number = (value: number) => auctionFormats[locale].numeric.format(value);
  const [open, setOpen] = useState(false);
  const [limit, setLimit] = useState(20);
  const variants = useMemo(() => {
    const found = new Map<string, SearchResult["items"][number]>();
    for (const item of items) {
      const key = auctionGearVariantSelectionKey(item);
      if (!found.has(key) && (excluded.has(item.optionId) || excludedVariantKeys.has(key))) found.set(key, item);
    }
    return [...found];
  }, [items, excluded, excludedVariantKeys]);
  if (!variants.length) return null;
  return <details data-auction-exclusions className={`${styles.disclosure} ${styles.excludedLots}`} onToggle={event => setOpen(event.currentTarget.open)}><summary>{t("Исключения", "Exclusions")}: {number(variants.length)}</summary>
    {open ? <><ul>{variants.slice(0, limit).map(([key, item], index) => {
      const facts = gearPlannerItemStatDescription(item, locale);
      const context = [`${t("Вариант", "Variant")} ${index + 1}`, item.itemLevel !== undefined ? `${t("Уровень предмета", "Item level")} ${number(item.itemLevel)}` : "", ...facts].filter(Boolean).join(" · ");
      return <li key={key}><div className={styles.excludedItem}><GearPlannerItem item={item} locale={locale} /><span className={styles.note}>{context}</span></div><button data-excluded-restore type="button" disabled={locked} className={tools.quiet} aria-label={`${t("Вернуть вариант в подбор", "Restore variant to assembly")}: ${item.name}; ${context}`} onClick={() => onRestore(item.optionId)}>{t("Вернуть", "Restore")}</button></li>;
    })}</ul>{variants.length > limit ? <button type="button" className={tools.quiet} onClick={() => setLimit(count => count + 20)}>{t("Показать ещё 20", "Show 20 more")}</button> : null}</> : null}
  </details>;
}
