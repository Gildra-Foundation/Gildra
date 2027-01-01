"use client";
import { memo, useEffect, useRef, useState } from "react";
import { AtlasButton } from "@gildra/atlas-ui/AtlasButton";
import { AtlasDialog } from "@gildra/atlas-ui/AtlasDialog";
import { AtlasMoney } from "@gildra/atlas-ui/AtlasMoney";
import { AtlasSkeleton } from "@gildra/atlas-ui/AtlasState";
import { AtlasTable } from "@gildra/atlas-ui/AtlasTable";
import { X } from "lucide-react";
import type { AuctionMarketItem, AuctionMarketView, AuctionRegion, AuctionResult } from "@/lib/wow/auctionBrowser";
import { ladderCost, type AuctionLadderStep } from "@/lib/wow/auctionMarketSummary";
import { useRequest } from "@/lib/client/useRequest";
import { priceRows } from "./auctionDepth";
import { formatNumber } from "@/lib/format";
import { auctionCopy } from "./auctionCopy";
import { AuctionDepthChart } from "./AuctionDepthChart";
import { AuctionListings } from "./AuctionListings";
import { AuctionError, AuctionItemLabel, qualityStyle } from "./AuctionMarketParts";
import { AuctionQuantity } from "./AuctionQuantity";
import { auctionApi, auctionRequest } from "./auctionState";
import styles from "./auction.module.css";

function BuyCost({ ladder, quantity, lang }: { ladder: readonly AuctionLadderStep[]; quantity: number; lang: "ru" | "en" }) {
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
  const [expanded, setExpanded] = useState(false);
  const rows = priceRows(expanded ? ladder : ladder.slice(0, 12));
  const caption = rows.length === ladder.length ? c.priceLevels : `${c.priceLevels} · ${rows.length} ${c.of} ${ladder.length}`;
  return <>
    <AtlasTable className={styles.ladder} bare label={c.priceLevels} caption={caption} rows={rows} rowKey={row => String(row.price)} columns={[
    { key: "price", header: c.unit, numeric: true, cell: row => <AtlasMoney value={row.price} locale={lang} /> },
    { key: "qty", header: c.quantity, numeric: true, cell: row => formatNumber(row.qty, lang) },
    { key: "total", header: c.cumulative, numeric: true, cell: row => formatNumber(row.total, lang) },
    ]} />
    {ladder.length > 12 && <AtlasButton size="sm" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
      {expanded ? c.fewerLevels : c.allLevels}
    </AtlasButton>}
  </>;
});

function RealmLots({ itemId, region, realm, lang }: { itemId: number; region: AuctionRegion; realm: string; lang: "ru" | "en" }) {
  const c = auctionCopy[lang], [page, setPage] = useState(1);
  const lots = useRequest<AuctionResult>(auctionApi({ region, realm, market: "realm", q: String(itemId), lang, sort: "price", page: String(page) }), auctionRequest);
  return <section className={styles.detailLots} aria-label={c.listings}>
    <h3 className={styles.ladderTitle}>{c.listings}</h3>
    {lots.data ? <AuctionListings data={lots.data} lang={lang} query={{ region, realm }} onPage={setPage} />
      : lots.error ? <AuctionError error={lots.error} onRetry={lots.reload} lang={lang} />
      : <AtlasSkeleton variant="rows" count={3} label={c.loading} />}
  </section>;
}

/** The item's own view: price summary, what a quantity costs, the depth of the market and its cheapest levels.
 *  `beside`: a panel next to the list; otherwise a dialog over it. */
export function AuctionItemDetail({ beside, itemId, market, region, realm, lang, preview, picked, quantity, onQuantity, onToggle, onClose }: {
  beside: boolean; itemId: number; market: "commodities" | "realm"; region: AuctionRegion; realm: string; lang: "ru" | "en";
  quantity: number; onQuantity: (value: number) => void;
  preview?: AuctionMarketItem; picked: boolean; onToggle: (item: AuctionMarketItem) => void; onClose: () => void;
}) {
  const c = auctionCopy[lang];
  const result = useRequest<AuctionMarketView>(auctionApi({ action: "market", region, lang, items: String(itemId), ...(market === "realm" && realm ? { realm } : {}) }), auctionRequest);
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
      {result.error ? <AuctionError error={result.error} onRetry={result.reload} lang={lang} />
        : market === "realm" ? (!realm && <p role="status">{c.realmNeeded}</p>)
        : result.loading ? <AtlasSkeleton variant="lines" count={4} label={c.loading} />
        : !item?.quantity ? <div className={styles.stateBox}>
            <p className={styles.stateText} role="status">{c.noLots(region.toUpperCase())}</p>
            <AtlasButton size="sm" onClick={onClose}>{c.backToList}</AtlasButton>
          </div>
        : !item.ladder?.length ? <p role="status">{c.noPrices}</p>
        : <>
            <div className={styles.buyRow}><AuctionQuantity id={`auction-buy-${itemId}`} value={quantity} onChange={onQuantity} lang={lang} /><BuyCost ladder={item.ladder} quantity={quantity} lang={lang} /></div>
            <AuctionDepthChart ladder={item.ladder} median={item.medianPrice} lang={lang} marker={quantity} />
            {item.medianTail && <p className={styles.ladderTitle}>{c.medianTail}</p>}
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
