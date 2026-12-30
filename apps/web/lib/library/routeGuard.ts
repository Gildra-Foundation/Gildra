import { apiInternalUrl } from "../env.ts";
import { LIBRARY_LOOSE_RECORDS, LIBRARY_TYPE_DATASET, libraryRecordPath, libraryRecordSlug } from "./recordPath.ts";
import { libraryProduct } from "./product.ts";
import { handOverRecord } from "./recordHandoff.ts";

type Slugs = ReadonlySet<string>;
const known = new Map<string, { slugs: Slugs; at: number }>();
const pending = new Map<string, Promise<Slugs | null>>();
const TTL = 10 * 60_000;

/** The dataset slugs of an edition, as the catalog lists them; null when it cannot be asked (closed or down). */
async function datasetSlugs(product: string): Promise<Slugs | null> {
  const cached = known.get(product);
  if (cached && Date.now() - cached.at < TTL) return cached.slugs;
  let refresh = pending.get(product);
  if (!refresh) {
    refresh = (async () => {
      try {
        const response = await fetch(`${apiInternalUrl()}/v1/library/datasets?${new URLSearchParams({ locale: "en_US", product })}`, { signal: AbortSignal.timeout(2500), cache: "no-store" });
        if (!response.ok) return cached?.slugs ?? null;
        const slugs = new Set(((await response.json()) as { data?: { slug?: string }[] }).data?.map((entry) => entry.slug ?? "").filter(Boolean));
        // An empty list is an answer the guard cannot use: every dataset would look unknown.
        if (!slugs.size) return cached?.slugs ?? null;
        known.set(product, { slugs, at: Date.now() });
        return slugs;
      } catch {
        return cached?.slugs ?? null;
      }
    })().finally(() => pending.delete(product));
    pending.set(product, refresh);
  }
  return cached?.slugs ?? refresh;
}

/**
 * /library/<dataset>… of a dataset the catalog does not have: a real HTTP 404 before the loading
 * shell streams (the page's own notFound() comes after the 200 is sent, and the address used to
 * answer 200 with the title "Nosuch — WowArcana Library"). When the catalog cannot be asked, the
 * page decides, as before.
 */
export async function unknownLibraryDataset(pathname: string, product: string | null = null, load: (product: string) => Promise<Slugs | null> = datasetSlugs): Promise<boolean> {
  const match = /^(?:\/ru)?\/library\/([^/]+)(?:\/.*)?$/.exec(pathname);
  if (!match) return false;
  let dataset: string;
  try { dataset = decodeURIComponent(match[1]); } catch { return true; }
  // The showcase's own link-preview card (/library/opengraph-image-<hash>) is not a dataset.
  if (dataset === LIBRARY_LOOSE_RECORDS || /^opengraph-image(?:-[a-z0-9]+)?$/.test(dataset)) return false;
  if (!/^[a-z0-9-]{2,64}$/.test(dataset)) return true;
  const edition = libraryProduct(product ?? undefined);
  if (!edition) return false;
  const slugs = await load(edition);
  return slugs ? !slugs.has(dataset) : false;
}

/** Record ids are UUIDs; anything else is an unknown address (the API answers 400 for it). */
export const RECORD_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type RecordAddress = { type: string; id: string; slug?: string | null; externalId: number; product?: string };

/** The record's own address when it is opened under another dataset, the shared "records" path or a stale slug. */
export function movedRecordAddress(lang: "en" | "ru", dataset: string, slug: string, record: RecordAddress, product = "wow") {
  const home = LIBRARY_TYPE_DATASET[record.type];
  const own = libraryRecordSlug(record.type, record.slug || String(record.externalId));
  let named = slug;
  try { named = decodeURIComponent(slug); } catch { /* a malformed escape is not the record's slug */ }
  return (home && home !== dataset) || named !== own ? libraryRecordPath(lang, record.type, record.id, own, product) : null;
}

async function readRecord(id: string, lang: "en" | "ru"): Promise<RecordAddress | null | undefined> {
  try {
    const response = await fetch(`${apiInternalUrl()}/v1/game/entities/${id}?locale=${lang === "ru" ? "ru_RU" : "en_US"}`, { signal: AbortSignal.timeout(2500), cache: "no-store" });
    if (!response.ok) return response.status === 404 ? null : undefined;
    const record = await response.json() as RecordAddress;
    handOverRecord(id, lang === "ru" ? "ru_RU" : "en_US", record);
    return record;
  } catch {
    return undefined;
  }
}

/**
 * What /library/<dataset>/<id>/<slug> answers before its loading shell streams: "unknown" is a real 404,
 * a path is where the record moved (308), null leaves the page to answer. An id that is no id is unknown
 * for everyone; a record is looked up only for crawlers, which index the status — a reader's page says
 * the same a moment later without a second request. When the catalog cannot be asked, the page decides.
 */
export async function libraryRecordAddress(pathname: string, product: string | null, crawler: boolean, load = readRecord): Promise<"unknown" | string | null> {
  const match = /^(\/ru)?\/library\/([^/]+)\/([^/]+)\/([^/]+)\/?$/.exec(pathname);
  if (!match) return null;
  const [, ru, dataset, id, slug] = match;
  if (!RECORD_ID.test(id)) return RECORD_ID.test(slug) && id in LIBRARY_TYPE_DATASET ? null : "unknown";
  const edition = libraryProduct(product ?? undefined);
  if (!crawler || !edition) return null;
  const lang = ru ? "ru" : "en";
  const record = await load(id, lang);
  if (record === undefined) return null;
  if (!record || (record.product ?? "wow") !== edition) return "unknown";
  return movedRecordAddress(lang, dataset, slug, record, edition);
}
