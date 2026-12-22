import Link from "next/link";
import type { ReactNode } from "react";
import { RecordIcon } from "@/components/database/CatalogRecordRow";
import type { LibraryDataset } from "@/lib/api/client";
import { LIBRARY_HIDDEN_DATASETS, libraryGroupText } from "@/components/library/libraryCopy";
import { libraryLandingCopy } from "@/components/library/libraryLandingCopy";
import styles from "./library.module.css";

/** Datasets a player can open: with records, not the client's internals. */
export const listedDatasets = (datasets: LibraryDataset[]) => datasets.filter((dataset) => dataset.entityCount > 0 && !LIBRARY_HIDDEN_DATASETS.has(dataset.slug));

export const datasetHref = (lang: "en" | "ru", slug: string, product = "wow") =>
  `${lang === "ru" ? "/ru" : ""}/library/${encodeURIComponent(slug)}${product === "wow" ? "" : `?product=${encodeURIComponent(product)}`}`;

/** Every dataset of the library with its number of records, grouped by area in columns that fill the page. */
export function LibraryDatasetGroups({ lang, datasets, product = "wow", picture = (dataset) => dataset.previewImageUrl, children }: {
  lang: "en" | "ru"; datasets: LibraryDataset[]; product?: string;
  picture?: (dataset: LibraryDataset) => string | undefined;
  /** Groups of the page's own before the datasets (`LibraryLinkGroup`). */
  children?: ReactNode;
}) {
  const formatter = new Intl.NumberFormat(libraryLandingCopy[lang].numberLocale);
  return (
    <div id="datasets" className={styles.groups}>
      {children}
      {Array.from(Map.groupBy(listedDatasets(datasets), (dataset) => dataset.group)).map(([group, entries]) => (
        <LibraryLinkGroup key={group} id={`library-group-${group}`} title={libraryGroupText[group]?.[lang] ?? group}
          links={entries.map((dataset) => ({ href: datasetHref(lang, dataset.slug, product), name: dataset.name, count: formatter.format(dataset.entityCount), icon: <RecordIcon url={picture(dataset)} symbol={dataset.iconSymbol} size={28} /> }))} />
      ))}
    </div>
  );
}

export function LibraryLinkGroup({ id, title, links }: { id: string; title: string; links: { href: string; name: string; icon: ReactNode; count?: string }[] }) {
  return (
    <section className={styles.group} aria-labelledby={id}>
      <h2 id={id}>{title}</h2>
      <ul className={styles.list}>
        {links.map((link) => <li key={link.href}><Link href={link.href} prefetch={false} className={styles.row}>{link.icon}<span>{link.name}</span>{link.count ? <b>{link.count}</b> : null}</Link></li>)}
      </ul>
    </section>
  );
}
