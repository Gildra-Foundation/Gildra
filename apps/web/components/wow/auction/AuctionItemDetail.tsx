"use client";
import { memo, useEffect, useRef, useState } from "react";
import { AtlasButton } from "@gildra/atlas-ui/AtlasButton";
import { AtlasDialog } from "@gildra/atlas-ui/AtlasDialog";
import { AtlasMoney } from "@gildra/atlas-ui/AtlasMoney";
import { AtlasSkeleton } from "@gildra/atlas-ui/AtlasState";
import { X } from "lucide-react";
import type { AuctionMarketItem, AuctionMarketView, AuctionRegion, AuctionResult } from "@/lib/wow/auctionBrowser";
import { ladderCost, type AuctionLadderStep } from "@/lib/wow/auctionMarketSummary";
import { auctionCopy } from "./auctionCopy";
import { AuctionDepthChart } from "./AuctionDepthChart";
import { AuctionListings } from "./AuctionListings";
import { AuctionItemLabel, qualityStyle } from "./AuctionMarketParts";
import { AuctionQuantity } from "./AuctionQuantity";
import { auctionErrorMessage } from "./auctionErrors";
import { useAuctionData } from "./useAuctionData";
import styles from "./auction.module.css";

export function BuyCost({ ladder, quantity, lang }: { ladder: readonly AuctionLadderStep[]; quantity: number; lang: "ru" | "en" }) {
  const c = auctionCopy[lang], cost = ladderCost(ladder, quantity);
  if (!quantity || !cost.bought) return null;
  return <dl className={styles.buyCost} aria-live="polite">
    <div><dt>{c.total}</dt><dd><AtlasMoney value={cost.total} locale={lang} /></dd></div>
    <div><dt>{c.average}</dt><dd><AtlasMoney value={cost.average} locale={lang} /></dd></div>
    {cost.bought < quantity ? <div><dt>{c.shortfall}</dt><dd>{cost.bought.toLocaleString(lang)} {c.units}</dd></div>
      : <div><dt>{c.upTo}</dt><dd><AtlasMoney value={cost.highest} locale={lang} /></dd></div>}
  </dl>;
}

const Ladder = memo(function Ladder({ ladder, lang }: { ladder: readonly AuctionLadderStep[]; lang: "ru" | "en" }) {
  const c = auctionCopy[lang];
  const rows = ladder.slice(0, 12).map(([price, qty], index, all) => ({ price, qty, total: all.slice(0, index + 1).reduce((sum, [, n]) => sum + n, 0) }));
  return <table className={styles.ladder}>
    <caption className={styles.ladderTitle}>{c.priceLevels}</caption>
    <thead><tr><th scope="col" data-numeric>{c.unit}</th><th scope="col" data-numeric>{c.quantity}</th><th scope="col" data-numeric>{c.cumulative}</th></tr></thead>
    <tbody>{rows.map(({ price, qty, total }) => <tr key={price}><td data-numeric><AtlasMoney value={price} locale={lang} /></td><td data-numeric>{qty.toLocaleString(lang)}</td><td data-numeric>{total.toLocaleString(lang)}</td></tr>)}</tbody>
  </table>;
});

function RealmLots({ itemId, region, realm, lang }: { itemId: number; region: AuctionRegion; realm: string; lang: "ru" | "en" }) {
  const c = auctionCopy[lang], [page, setPage] = useState(1);
  const url = `/api/wow/auction?${new URLSearchParams({ region, realm, market: "realm", q: String(itemId), lang, sort: "price", page: String(page) })}`;
  const lots = useAuctionData<AuctionResult>(url);
  return <section className={styles.detailLots} aria-label={c.listings}>
    <h3 className={styles.ladderTitle}>{c.listings}</h3>
    {lots.data ? <AuctionListings data={lots.data} lang={lang} query={{ region, realm }} onPage={setPage} />
      : lots.error ? <div className={styles.stateBox} role="alert"><p className={styles.stateText}>{auctionErrorMessage(lots.error, lang)}</p><AtlasButton size="sm" onClick={lots.retry}>{c.retry}</AtlasButton></div>
      : <AtlasSkeleton variant="rows" count={3} label={c.loading} />}
  </section>;
}

/** The item's own view: price summary, what a quantity costs, the depth of the market and its cheapest levels.
 *  `beside`: a panel next to the list; otherwise a dialog over it. */
export function AuctionItemDetail({ beside, itemId, market, region, realm, lang, preview, picked, onToggle, onClose }: {
  beside: boolean; itemId: number; market: "commodities" | "realm"; region: AuctionRegion; realm: string; lang: "ru" | "en";
  preview?: AuctionMarketItem; picked: boolean; onToggle: (item: AuctionMarketItem) => void; onClose: () => void;
}) {
  const c = auctionCopy[lang], [quantity, setQuantity] = useState(20);
  const url = `/api/wow/auction?${new URLSearchParams({ action: "market", region, lang, items: String(itemId), ...(market === "realm" && realm ? { realm } : {}) })}`;
  const result = useAuctionData<AuctionMarketView>(url);
  const item = result.data?.items.find(row => row.itemId === itemId && row.market === market);
  const shown = item ?? preview;
  // Only the label survives a region change. Prices always come from the current request.
  const [lastName, setLastName] = useState<string>();
  if (item?.name && item.name !== lastName) setLastName(item.name);
  const name = shown?.name ?? lastName ?? `#${itemId}`;
  const reference = `https://www.wowhead.com/${lang === "ru" ? "ru/" : ""}item=${itemId}`;
  /* The panel takes the focus when it opens beside the list, so the keyboard reads on from the item; Escape closes it. */
  const panel = useRef<HTMLElement>(null);
  useEffect(() => { if (beside) panel.current?.focus({ preventScroll: true }); }, [beside]);
  const body = <>
      <header className={styles.detailHead}>
        {shown ? <AuctionItemLabel item={shown} lang={lang} size={40} /> : <span className={styles.detailName}>{name}</span>}
        <button type="button" className={styles.detailClose} onClick={onClose} aria-label={c.closeItem}><X size={18} aria-hidden="true" /></button>
      </header>
      {item ? <dl className={styles.detailStats}>
        <div><dt>{c.minPrice}</dt><dd><AtlasMoney value={item.minPrice} locale={lang} /></dd></div>
        <div><dt>{c.median}</dt><dd><AtlasMoney value={item.medianPrice} locale={lang} /></dd></div>
        <div><dt>{c.available}</dt><dd className={styles.quantity}>{item.quantity.toLocaleString(lang)}</dd></div>
      </dl> : null}
      {result.error ? <div className={styles.stateBox} role="alert"><p className={styles.stateText}>{auctionErrorMessage(result.error, lang)}</p><AtlasButton size="sm" onClick={result.retry}>{c.retry}</AtlasButton></div>
        : market === "realm" ? (!realm && <p role="status">{c.realmNeeded}</p>)
        : result.loading ? <AtlasSkeleton variant="lines" count={4} label={c.loading} />
        : !item?.quantity ? <div className={styles.stateBox}>
            <p className={styles.stateText} role="status">{c.noLots(region.toUpperCase())}</p>
            <AtlasButton size="sm" onClick={onClose}>{c.backToList}</AtlasButton>
          </div>
        : !item.ladder?.length ? <p role="status">{c.noPrices}</p>
        : <>
            <div className={styles.buyRow}><AuctionQuantity id={`auction-buy-${itemId}`} value={quantity} onChange={setQuantity} lang={lang} /><BuyCost ladder={item.ladder} quantity={quantity} lang={lang} /></div>
            <AuctionDepthChart ladder={item.ladder} median={item.medianPrice} lang={lang} marker={quantity} />
            <Ladder ladder={item.ladder} lang={lang} />
        </>}
      {market === "realm" && realm ? <RealmLots key={`${region}:${realm}`} itemId={itemId} region={region} realm={realm} lang={lang} /> : null}
      <footer className={styles.detailActions}>
        <a href={reference} target="_blank" rel="noreferrer">{c.wowhead}</a>
        {shown ? <AtlasButton size="sm" onClick={() => onToggle(shown)}>{picked ? c.removeCompare : c.addCompare}</AtlasButton> : null}
      </footer>
  </>;
  if (beside) return <aside ref={panel} tabIndex={-1} aria-label={name} className={`${styles.detail} ${styles.detailPanel}`} style={qualityStyle(shown?.qualityId)}
    onKeyDown={event => { if (event.key === "Escape" && !event.defaultPrevented) { event.preventDefault(); onClose(); } }}>{body}</aside>;
  return <AtlasDialog open onClose={onClose} label={name} className={styles.detailDialog}><div className={styles.detail} style={qualityStyle(shown?.qualityId)}>{body}</div></AtlasDialog>;
}
