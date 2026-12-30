import { LocaleQuerySignal } from "@/components/platform/locale/useLocaleQuery";
import Link from "next/link";
import { Search } from "lucide-react";
import { AtlasButton, AtlasFrame, AtlasHero, AtlasHidden } from "@/components/atlas";
import type { CatalogProduct, CatalogRecord, LibraryDataset } from "@/lib/api/client";
import { LibraryUnavailable } from "@/components/library/LibraryUnavailable";
import { libraryCopy } from "@/components/library/libraryCopy";
import { datasetHref, LibraryDatasetGroups, listedDatasets } from "@/components/library/LibraryDatasetGroups";
import { LibrarySearchBox, type LibrarySearchSection } from "@/components/library/LibrarySearchBox";
import styles from "./library.module.css";

type Props = {
  lang: "en" | "ru";
  datasets: LibraryDataset[];
  products: CatalogProduct[];
  /** Records with icons of the larger datasets: a dataset without a picture of its own takes the first of them. */
  samples: Record<string, CatalogRecord[]>;
  selectedProduct: string;
  unavailable?: boolean;
};

/**
 * /library and /ru/library: the search over the whole library (instant
 * suggestions of sections and records, Enter for every result), the edition
 * switch, then every dataset with its number of records, grouped by area.
 */
export function LibraryLanding({ lang, datasets, products, samples, selectedProduct, unavailable = false }: Props) {
  const copy = libraryCopy[lang];
  const prefix = lang === "ru" ? "/ru" : "";
  const picture = (dataset: LibraryDataset) => dataset.previewImageUrl || samples[dataset.slug]?.[0]?.iconUrl;
  const sections: LibrarySearchSection[] = listedDatasets(datasets).map((dataset) => ({ slug: dataset.slug, name: dataset.name, href: datasetHref(lang, dataset.slug, selectedProduct), iconUrl: picture(dataset), iconSymbol: dataset.iconSymbol }));

  return (
    <AtlasFrame lang={lang} scene="archive" dataAttributes={{ "data-library-root": true }}>
      <LocaleQuerySignal key={selectedProduct} />
      <AtlasHero
        className={styles.hero}
        breadcrumbs={[{ label: copy.wow, href: prefix || "/" }, { label: copy.library }]}
        breadcrumbsLabel={copy.breadcrumbsLabel}
        title={copy.title}
        actions={unavailable ? undefined : (
          // The whole library is searched on /search; a plain GET form works without JavaScript, the field suggests as you type.
          <form id="library-search" className={styles.search} role="search" aria-label={copy.searchTitle} action={`${prefix}/search`} method="get">
            <AtlasHidden><label htmlFor="library-search-input">{copy.searchFieldLabel}</label></AtlasHidden>
            {selectedProduct !== "wow" && <input type="hidden" name="product" value={selectedProduct} />}
            <LibrarySearchBox lang={lang} id="library-search-input" placeholder={copy.searchPlaceholder} product={selectedProduct} sections={sections} required />
            <AtlasButton type="submit" variant="primary" icon={<Search aria-hidden="true" />}>{copy.searchSubmit}</AtlasButton>
          </form>
        )}
      />

      {unavailable ? <LibraryUnavailable lang={lang} /> : <>
        {products.length > 1 ? (
          <nav className={styles.editions} aria-label={copy.editions}>
            {products.map((entry) => (
              <Link key={entry.slug} href={`${prefix}/library${entry.slug === "wow" ? "" : `?product=${encodeURIComponent(entry.slug)}`}`} prefetch={false}
                aria-current={entry.slug === selectedProduct ? "page" : undefined}>{entry.name.replace(/^World of Warcraft (?=\S)/, "")}</Link>
            ))}
          </nav>
        ) : null}
        <LibraryDatasetGroups lang={lang} datasets={datasets} product={selectedProduct} picture={picture} />
      </>}
    </AtlasFrame>
  );
}
