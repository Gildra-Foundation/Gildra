import Image from "next/image";
import { auctionCategories, auctionCategoryGroups, auctionIconUrl, type AuctionCategoryKey } from "@/lib/wow/auctionMarketCategories";
import { auctionCopy } from "./auctionCopy";
import { categorySearch, type AuctionView } from "./auctionState";
import styles from "./auction.module.css";

/** What the auction sells, grouped as in the game: a list in the rail, one strip on a phone. Real links; the tool
 *  answers a plain click itself (`onPick`). */
export function AuctionCategories({ lang, active, hidden, onPick, region, realm }: {
  lang: "ru" | "en"; active: AuctionCategoryKey | null; hidden?: boolean; onPick?: (key: AuctionCategoryKey) => void;
  region?: AuctionView["region"]; realm?: string;
}) {
  const c = auctionCopy[lang], path = `${lang === "ru" ? "/ru" : ""}/wow/auction`;
  return <nav id="auction-categories" className={styles.categories} aria-label={c.categoriesLabel} hidden={hidden}>
    {auctionCategoryGroups.map(group => <div key={group} className={styles.categoryGroup}>
      <p className={styles.groupTitle} id={`auction-group-${group}`}>{c.groups[group]}</p>
      <ul className={styles.categoryList} aria-labelledby={`auction-group-${group}`}>{auctionCategories.filter(item => item.group === group).map(item => <li key={item.key}>
        <a className={styles.category} href={path + categorySearch(item.key, region, realm)} aria-current={active === item.key || undefined}
          onClick={onPick ? event => { if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return; event.preventDefault(); onPick(item.key); } : undefined}>
          <Image src={auctionIconUrl(item.icon)} alt="" width={24} height={24} unoptimized />
          <span>{c.categories[item.key]}</span>
        </a>
      </li>)}</ul>
    </div>)}
  </nav>;
}
