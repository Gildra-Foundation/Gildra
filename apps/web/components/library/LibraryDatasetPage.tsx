import { invalidLibraryBounds } from "@/lib/library/levelBounds";
import { LocaleQuerySignal } from "@/components/platform/locale/useLocaleQuery";
import { libraryEditions, libraryProduct, libraryProductPath, emptyProductDataset } from "@/lib/library/product";
import { libraryListSearch } from "./libraryRecordView";
import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import { AtlasFrame, AtlasHero } from "@/components/atlas";
import { LibraryWorkspace } from "@/components/library/LibraryWorkspace";
import styles from "./libraryWorkspace.module.css";
import { CatalogTotal } from "@/components/database/CatalogTotal";
import { PageShell } from "@/components/layout/PageShell";
import { LibraryUnavailable } from "@/components/library/LibraryUnavailable";
import { LIBRARY_HIDDEN_DATASETS, libraryCopy, libraryDatasetLine, libraryGroupText } from "@/components/library/libraryCopy";
import { libraryFilters, selectedLibraryFacets } from "@/components/library/libraryRails";
import { getCatalogCategories, getCatalogEntityTypes, getCatalogPage, getCatalogProducts, getLibraryDatasets, type CatalogPage } from "@/lib/api/client";
import { libraryDatasetHead, requireCatalogSession } from "@/lib/library/server";
import { pageMetadata } from "@/lib/seo/pages";
import { familyWords } from "@/lib/seo/pageWords";
import type { Metadata } from "next";

export type LibraryDatasetFilters = { q?: string; product?: string; facet?: string | string[]; cursor?: string; minLevel?: string; maxLevel?: string; minRequiredLevel?: string; maxRequiredLevel?: string };

/** Title, description (the dataset's line for players) and EN/RU alternates of /library/<dataset>. */
export async function libraryDatasetMetadata(lang: "en" | "ru", slug: string, selectedProduct?: string): Promise<Metadata> {
  const product = libraryProduct(selectedProduct);
  if (!product) notFound();
  const head = await libraryDatasetHead(slug, lang === "ru" ? "ru_RU" : "en_US", product);
  const line = libraryDatasetLine({ slug, description: head.description }, lang);
  const what = line ? `${line.charAt(0).toLowerCase()}${line.slice(1)}` : "";
  return pageMetadata(lang, libraryProductPath(`/library/${slug}`, product), familyWords.dataset(lang, head.name, what, libraryEditions[product]),
    emptyProductDataset(head) || LIBRARY_HIDDEN_DATASETS.has(slug) ? { robots: { index: false, follow: true } } : {});
}

function optionalNumber(value?: string) { const parsed = Number(value); return value && Number.isFinite(parsed) ? parsed : undefined; }

/**
 * /library/<dataset> and the RU mirror: the dataset's heading (trail back to the
 * library, its line for players) above its workspace.
 */
export async function LibraryDatasetPage({ lang, slug, filters }: { lang: "en" | "ru"; slug: string; filters: LibraryDatasetFilters }) {
  const copy = libraryCopy[lang];
  const prefix = lang === "ru" ? "/ru" : "";
  const locale = lang === "ru" ? "ru_RU" as const : "en_US" as const;
  const product = libraryProduct(filters.product);
  if (!product) notFound();
  await requireCatalogSession(`${prefix}/library/${encodeURIComponent(slug)}${product === "wow" ? "" : `?product=${encodeURIComponent(product)}`}`);
  const unavailable = <PageShell lang={lang} frame><AtlasFrame lang={lang}><LibraryUnavailable lang={lang} href={`${prefix}/library`} /></AtlasFrame></PageShell>;
  // Settle speculative reads even when the dataset is missing or unavailable.
  const metadata = Promise.allSettled([getCatalogEntityTypes(locale, product), getCatalogProducts()]);
  let datasets;
  try {
    datasets = await getLibraryDatasets(locale, product);
  } catch (error) {
    console.error("library dataset list unavailable", error);
    return unavailable;
  }
  const dataset = datasets.find((entry) => entry.slug === slug);
  if (!dataset) notFound();
  const facets = (Array.isArray(filters.facet) ? filters.facet : filters.facet ? [filters.facet] : []).filter(Boolean);
  const available = getCatalogCategories(locale, dataset.entityType, product).then(categories => libraryFilters(dataset, categories, lang));
  // Clean stale links before running any filtered page/count queries. Unfiltered reads stay concurrent.
  if (facets.length) {
    const choices = await available.catch(() => null);
    if (!choices) return unavailable;
    const valid = selectedLibraryFacets(facets, choices);
    if (valid.length !== facets.length) {
      const search = libraryListSearch({ product, dataset: slug, facets: valid, q: filters.q ?? "",
        minLevel: optionalNumber(filters.minLevel), maxLevel: optionalNumber(filters.maxLevel),
        minRequiredLevel: optionalNumber(filters.minRequiredLevel), maxRequiredLevel: optionalNumber(filters.maxRequiredLevel) }, "");
      redirect(`${prefix}/library/${encodeURIComponent(slug)}${search ? `?${search}` : ""}`);
    }
  }
  const catalogParams = { locale, product, dataset: dataset.slug, facets, query: filters.q, cursor: filters.cursor, minItemLevel: optionalNumber(filters.minLevel), maxItemLevel: optionalNumber(filters.maxLevel), minRequiredLevel: optionalNumber(filters.minRequiredLevel), maxRequiredLevel: optionalNumber(filters.maxRequiredLevel) };
  // A filtered list the catalog cannot answer (a slow facet query) leaves the page and its filters in place;
  // only a failure of the plain list closes the page.
  const narrowed = facets.length > 0 || [filters.q, filters.cursor, filters.minLevel, filters.maxLevel, filters.minRequiredLevel, filters.maxRequiredLevel].some((value) => value?.trim());
  const invalidBounds = invalidLibraryBounds(filters);
  let listFailed = false;
  let catalog, choices, entityTypes, products;
  try {
    [catalog, choices, entityTypes, products] = await Promise.all([
      invalidBounds ? { data: [], pagination: { hasMore: false } } : getCatalogPage({ ...catalogParams, includeTotal: false }).catch((error): CatalogPage => {
        if (!narrowed) throw error;
        console.error("library filtered list unavailable", error);
        listFailed = true;
        return { data: [], pagination: { hasMore: false } };
      }),
      available,
      metadata.then(([types]) => { if (types.status === "rejected") throw types.reason; return types.value; }),
      metadata.then(([, products]) => { if (products.status === "rejected") throw products.reason; return products.value; }),
    ]);
  } catch (error) {
    console.error("library dataset unavailable", error);
    return unavailable;
  }
  const levels = { minLevel: filters.minLevel ?? "", maxLevel: filters.maxLevel ?? "", minRequiredLevel: filters.minRequiredLevel ?? "", maxRequiredLevel: filters.maxRequiredLevel ?? "" };
  const near = datasets.filter((entry) => entry.group === dataset.group && entry.entityCount > 0 && !LIBRARY_HIDDEN_DATASETS.has(entry.slug));
  const siblings = near.length > 1 ? {
    title: libraryGroupText[dataset.group]?.[lang] ?? copy.datasetsTitle,
    links: near.map((entry) => ({ slug: entry.slug, name: entry.name, href: `${prefix}${libraryProductPath(`/library/${encodeURIComponent(entry.slug)}`, product)}` })),
  } : undefined;
  return (
    <PageShell lang={lang} frame>
      <AtlasFrame lang={lang} scene="archive" dataAttributes={{ "data-library-root": true }}>
        <LocaleQuerySignal key={JSON.stringify([product, filters])} />
        <AtlasHero
          eyebrow={libraryEditions[product]}
          breadcrumbs={[{ label: copy.wow, href: prefix || "/" }, { label: copy.library, href: `${prefix}/library${product === "wow" ? "" : `?product=${encodeURIComponent(product)}`}` }, { label: dataset.name }]}
          breadcrumbsLabel={copy.breadcrumbsLabel}
          title={dataset.name}
          lede={libraryDatasetLine(dataset, lang) || undefined}
        />
        <LibraryWorkspace
          lang={lang}
          dataset={dataset}
          totalCount={invalidBounds || listFailed || !narrowed ? undefined : <Suspense fallback={null}><CatalogTotal className={styles.found} params={{ ...catalogParams, cursor: undefined }} /></Suspense>}
          catalog={catalog}
          entityType={entityTypes.find((entry) => entry.type === dataset.entityType)}
          products={products}
          query={filters.q ?? ""}
          selectedProduct={product}
          selectedFacets={facets}
          cursor={filters.cursor ?? ""}
          levels={levels}
          filters={choices}
          siblings={siblings}
          failed={listFailed}
        />
      </AtlasFrame>
    </PageShell>
  );
}
