"use client";
import Image from "next/image";
import { useState, type CSSProperties, type ReactNode } from "react";
import { ArrowDown, ArrowUp, Package } from "lucide-react";
import { AtlasButton } from "@gildra/atlas-ui/AtlasButton";
import type { RequestError } from "@/lib/client/request";
import { itemQualityColors } from "@/lib/atlas/dataPalette";
import type { AuctionMarketItem } from "@/lib/wow/auctionBrowser";
import { auctionCopy } from "./auctionCopy";
import { auctionErrorMessage } from "./auctionErrors";
import styles from "./auction.module.css";

export function qualityStyle(qualityId: number | null | undefined): CSSProperties | undefined {
  const palette = itemQualityColors[qualityId as keyof typeof itemQualityColors];
  return palette ? { "--auction-quality": palette.frame, "--auction-quality-text": palette.text } as CSSProperties : undefined;
}

/** Item icon edged in the item's quality; a missing icon becomes a quiet crate. */
export function AuctionIcon({ url, size = 40 }: { url: string | null; size?: number }) {
  const [failed, setFailed] = useState<string | null>(null);
  return <span className={styles.icon} style={{ inlineSize: size, blockSize: size }} aria-hidden="true">
    {url && failed !== url ? <Image src={url} alt="" width={size} height={size} unoptimized loading="lazy" onError={() => setFailed(url)} /> : <Package size={Math.round(size / 2)} />}
  </span>;
}

/** Crafting-quality rank as the game draws it: one to three small gems. */
function AuctionRank({ rank, lang }: { rank: number | null; lang: "ru" | "en" }) {
  if (!rank) return null;
  return <span className={styles.rank} data-rank={rank} role="img" aria-label={`${auctionCopy[lang].rank} ${rank}`}>
    {Array.from({ length: rank }, (_, index) => <svg key={index} viewBox="0 0 10 10" width="9" height="9" aria-hidden="true"><path d="M5 0 10 5 5 10 0 5Z" /></svg>)}
  </span>;
}

/** The name a screen reader hears for a row's buttons: ranks of one item must not sound the same. */
export const rankedName = (item: Pick<AuctionMarketItem, "name" | "rank">, lang: "ru" | "en") =>
  `${item.name ?? auctionCopy[lang].metadata}${item.rank ? `, ${auctionCopy[lang].rank} ${item.rank}` : ""}`;

/** Item name with its rank gems glued to the last word, so a wrapped name never leaves the gems alone on a line. */
export function AuctionItemName({ item, lang, className }: { item: Pick<AuctionMarketItem, "name" | "rank">; lang: "ru" | "en"; className?: string }) {
  const name = item.name ?? auctionCopy[lang].metadata, cut = name.lastIndexOf(" ");
  return <span className={className ?? styles.itemName}>
    {cut > 0 ? name.slice(0, cut + 1) : null}
    <span className={styles.nameTail}>{cut > 0 ? name.slice(cut + 1) : name}<AuctionRank rank={item.rank} lang={lang} /></span>
  </span>;
}

export function AuctionItemLabel({ item, lang, size = 40 }: { item: Pick<AuctionMarketItem, "name" | "iconUrl" | "qualityId" | "rank">; lang: "ru" | "en"; size?: number }) {
  return <span className={styles.itemLabel} style={qualityStyle(item.qualityId)}>
    <AuctionIcon url={item.iconUrl} size={size} />
    <AuctionItemName item={item} lang={lang} />
  </span>;
}

/** Column head that sorts the list and the comparison. */
export function AuctionSortHead({ direction, onSort, numeric = true, children }: { direction: "asc" | "desc" | null; onSort: () => void; numeric?: boolean; children: ReactNode }) {
  return <th scope="col" data-numeric={numeric || undefined} aria-sort={direction ? (direction === "asc" ? "ascending" : "descending") : undefined}>
    <button type="button" className={styles.sortButton} data-active={direction ? true : undefined} onClick={onSort}>
      <span>{children}</span>{direction ? direction === "asc" ? <ArrowUp size={13} aria-hidden="true" /> : <ArrowDown size={13} aria-hidden="true" /> : null}
    </button>
  </th>;
}

/** What went wrong and the way to ask again. */
export function AuctionError({ error, onRetry, lang }: { error: RequestError; onRetry: () => void; lang: "ru" | "en" }) {
  return <div className={styles.stateBox} role="alert"><p className={styles.stateText}>{auctionErrorMessage(error.code, lang)}</p>{error.code !== "invalid_query" && <AtlasButton size="sm" onClick={onRetry}>{auctionCopy[lang].retry}</AtlasButton>}</div>;
}
