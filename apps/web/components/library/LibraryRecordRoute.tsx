import type { Metadata, ResolvingMetadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { catalogLocaleView } from "@/lib/catalogLocale";
import { EntityDetailPage } from "@/components/database/EntityDetailPage";
import { LibraryModelSlot } from "@/components/library/model/LibraryModelSlot";
import { getCatalogEntity, getCatalogEntityTypes, getCatalogRelationships, getLibraryDatasets } from "@/lib/api/client";
import { catalogReadable, requireCatalogSession } from "@/lib/library/server";
import { LIBRARY_HIDDEN_DATASETS, LIBRARY_LOOSE_RECORDS, LIBRARY_TYPE_DATASET, libraryRecordPath } from "@/lib/library/recordPath";
import { movedRecordAddress, RECORD_ID } from "@/lib/library/routeGuard";
import { isInternalRecord } from "@/lib/library/internalName";
import type { Lang } from "@/lib/i18n-paths";
import { recordFacts } from "@/components/database/TooltipContent";
import { playerText } from "@/lib/gameText";
import { recordWords } from "@/lib/library/recordSeo";
import { internalRecordSlug } from "@/lib/library/recordSitemap";
import { pageOpenGraph } from "@/lib/seo/metadata";

export type LibraryRecordParams = Promise<{ dataset: string; id: string; slug: string }>;
export type LibraryRecordSearch = Promise<{ product?: string }> | undefined;

const site = { en: "WowArcana Library", ru: "Библиотека WowArcana" } as const;

const HOME_DATASETS: ReadonlySet<string> = new Set(Object.values(LIBRARY_TYPE_DATASET));

const locale = (lang: Lang) => (lang === "ru" ? "ru_RU" as const : "en_US" as const);

/** The record of the address, or null: unknown id, another edition. */
async function routeRecord(lang: Lang, dataset: string, id: string, product: string) {
  if (!RECORD_ID.test(id)) return null;
  // The home dataset of a type holds every record of the type, so the type alone answers whether the record is in
  // it: the read is then the same one the page of the other language makes for its twin. A subset (weapons) is asked.
  const home = HOME_DATASETS.has(dataset);
  const entity = await getCatalogEntity(id, locale(lang), home || dataset === LIBRARY_LOOSE_RECORDS ? "" : dataset).then((record) => record ? catalogLocaleView(record, lang) : null);
  if (!entity || entity.product !== product || (home && LIBRARY_TYPE_DATASET[entity.type] !== dataset)) return null;
  return entity;
}

const productQuery = (product: string) => (product === "wow" ? "" : `?product=${encodeURIComponent(product)}`);

/** Where a truncated old address (`/library/<dataset>/<type>/<id>`) moved, if this is one. */
function legacyRecordAddress(lang: Lang, id: string, slug: string, product: string) {
  if (RECORD_ID.test(id) || !RECORD_ID.test(slug) || !(id in LIBRARY_TYPE_DATASET)) return null;
  return `${lang === "ru" ? "/ru" : ""}/library/${LIBRARY_TYPE_DATASET[id]}/${encodeURIComponent(slug)}/record${productQuery(product)}`;
}

export async function libraryRecordMetadata(lang: Lang, params: LibraryRecordParams, searchParams: LibraryRecordSearch, parent: ResolvingMetadata): Promise<Metadata> {
  if (!(await catalogReadable())) return { title: site[lang] };
  const [{ id, dataset, slug }, filters] = await Promise.all([params, searchParams]);
  const product = filters?.product ?? "wow";
  // The address is settled before the metadata: a crawler that waits for it (next.config htmlLimitedBots)
  // gets the real 404 or 308 instead of a 200 that says so later in the page.
  const legacy = legacyRecordAddress(lang, id, slug, product);
  if (legacy) permanentRedirect(legacy);
  const [entity, twin] = await Promise.all([
    routeRecord(lang, dataset, id, product),
    RECORD_ID.test(id) ? getCatalogEntity(id, locale(lang === "ru" ? "en" : "ru")).then((record) => record ? catalogLocaleView(record, lang === "ru" ? "en" : "ru") : null).catch(() => null) : null,
  ]);
  if (!entity) notFound();
  const moved = movedRecordAddress(lang, dataset, slug, entity, product);
  if (moved) permanentRedirect(moved);
  const type = entity.type;
  const name = entity.name || `${type.replaceAll("_", " ")} #${entity.externalId}`;
  const canonical = libraryRecordPath(lang, type, id, entity.slug || entity.externalId, product);
  const other = libraryRecordPath(lang === "ru" ? "en" : "ru", type, id, twin?.slug || entity.slug || entity.externalId, product);
  const en = lang === "en" ? canonical : other;
  const ru = lang === "ru" ? canonical : other;
  // A Russian page whose record has no Russian name of its own (the game left it untranslated) is not
  // a page of its own: it stays out of the index and the English page names no Russian twin. The
  // record sitemap lists the same Russian pages (API sitemap-entries `slugRu`).
  const russian = lang === "ru" ? entity : twin;
  const ruOwn = Boolean(russian?.name) && !russian?.localeFallback;
  // A record the lists leave out (the client's bookkeeping, a dataset hidden from players) opens by
  // link but is not a page for search engines; the record sitemaps leave the same records out.
  const unlisted = LIBRARY_HIDDEN_DATASETS.has(dataset) || isInternalRecord(entity.name, type, entity.externalId)
    || internalRecordSlug((lang === "en" ? entity : twin)?.slug ?? "", type);
  const { title, description } = recordWords({ ...entity, name, description: playerText(entity.resolvedDescription || entity.description || "", lang) }, lang, recordFacts(entity, lang));
  return {
    title,
    description,
    ...((lang === "ru" && !ruOwn) || unlisted ? { robots: { index: false, follow: true } } : {}),
    alternates: { canonical, languages: ruOwn ? { en, ru, "x-default": en } : { en, "x-default": en } },
    // The dataset's preview card (app/**/library/[dataset]/opengraph-image.tsx): a page's own object would drop it.
    openGraph: { ...pageOpenGraph(lang, { title, description, path: canonical }), images: (await parent).openGraph?.images },
  };
}

/**
 * One library record (`/library/<dataset>/<id>/<slug>` and the /ru twin). A
 * type with its own dataset lives only there, so another dataset of the same
 * type (weapons for an item) or the shared "records" path moves permanently to
 * it, as does a stale slug. The old `/library/<dataset>/<type>/<id>/<slug>`
 * answers 308 from its own route handler; a truncated old address
 * (`/library/<dataset>/<type>/<id>`) lands here and moves too.
 */
export async function LibraryRecordRoute({ lang, params, searchParams }: { lang: Lang; params: LibraryRecordParams; searchParams: LibraryRecordSearch }) {
  const [routeParams, filters] = await Promise.all([params, searchParams]);
  const { dataset: datasetSlug, id, slug } = routeParams;
  const product = filters?.product ?? "wow";
  const legacy = legacyRecordAddress(lang, id, slug, product);
  if (legacy) permanentRedirect(legacy);
  const here = `${lang === "ru" ? "/ru" : ""}/library/${encodeURIComponent(datasetSlug)}/${encodeURIComponent(id)}/${encodeURIComponent(slug)}${productQuery(product)}`;
  await requireCatalogSession(here);
  const loose = datasetSlug === LIBRARY_LOOSE_RECORDS;
  const [entity, datasets, entityTypes, relationships] = await Promise.all([
    routeRecord(lang, datasetSlug, id, product),
    getLibraryDatasets(locale(lang), product),
    getCatalogEntityTypes(locale(lang), product),
    getCatalogRelationships(id, locale(lang), 100).catch(() => []),
  ]);
  const dataset = loose ? undefined : datasets.find((entry) => entry.slug === datasetSlug);
  if (!entity || (!loose && (!dataset || dataset.entityType !== entity.type))) notFound();
  const type = entity.type;
  const ownSlug = entity.slug || String(entity.externalId);
  const moved = movedRecordAddress(lang, datasetSlug, slug, entity, product);
  if (moved) permanentRedirect(moved);
  const model = dataset
    ? await LibraryModelSlot({ dataset: dataset.slug, type: entity.type, id: entity.id, externalId: entity.externalId, name: entity.name || String(entity.externalId), lang })
    : null;
  return (
    <EntityDetailPage entity={entity} entityType={entityTypes.find((entry) => entry.type === entity.type)} relationships={relationships} lang={lang}
      libraryDataset={dataset ? { slug: dataset.slug, name: dataset.name } : undefined} model={model}
      canonicalPath={libraryRecordPath(lang, type, id, ownSlug, product)} />
  );
}
