"use client";
import { AtlasButton } from "@gildra/atlas-ui/AtlasButton";
import { AtlasMoney } from "@gildra/atlas-ui/AtlasMoney";
import { type AuctionResult, type AuctionQuery } from "@/lib/wow/auctionBrowser";
import { auctionCopy } from "./auctionCopy";
import { AuctionItem } from "./AuctionItem";
import styles from "./auction.module.css";

/** The lots of one result page: the item on the left, its buyout and the current bid on the right; paging below. */
export function AuctionListings({ data, lang, onPage, query }: { data: AuctionResult; lang: "ru" | "en"; onPage: (page: number) => void; query: Pick<AuctionQuery, "region" | "realm"> }) {
  const c = auctionCopy[lang];
  const realm = data.market === "realm";
  return <>
    {data.stale ? <p className={styles.warning} role="status">{c.stale}</p> : null}
    {data.searchTruncated ? <p className={styles.warning} role="status">{c.partial}</p> : null}
    {!data.rows.length ? <p className={styles.empty} role="status">{realm ? c.emptyHint : c.emptyHintRegion}</p> : <ul className={styles.lots}>{data.rows.map(row => {
      const meta = [row.quantity > 1 ? `×${row.quantity.toLocaleString(lang)}` : null, row.petLevel ? `${c.petLevel} ${row.petLevel}` : null, row.timeLeft ? c.times[row.timeLeft as keyof typeof c.times] ?? null : null].filter((part): part is string => Boolean(part));
      const price = realm ? row.buyout : row.unitPrice;
      return <li key={row.id} className={styles.lotRow}>
        <AuctionItem row={row} lang={lang} region={query.region} realm={query.realm} market={data.market} meta={meta} />
        <span className={styles.lotPrice}>
          {price === null ? <span className={styles.lotNote}>{c.noBuyout}</span> : <AtlasMoney value={price} locale={lang} />}
          {realm && row.bid !== null ? <span className={styles.lotNote}>{c.bid} <AtlasMoney value={row.bid} locale={lang} /></span> : null}
          {realm && row.quantity > 1 && row.unitPrice !== null ? <span className={styles.lotNote}>{c.unit} <AtlasMoney value={row.unitPrice} locale={lang} /></span> : null}
        </span>
      </li>;
    })}</ul>}
    {data.pages > 1 ? <nav className={styles.pagination} aria-label={c.page}>
      <AtlasButton size="sm" disabled={data.page <= 1} onClick={() => onPage(data.page - 1)}>{c.prev}</AtlasButton>
      <span>{c.page} {data.page.toLocaleString(lang)} {c.of} {data.pages.toLocaleString(lang)}</span>
      <AtlasButton size="sm" disabled={data.page >= data.pages} onClick={() => onPage(data.page + 1)}>{c.next}</AtlasButton>
    </nav> : null}
  </>;
}
