import "server-only";
import { getCatalogPage, type CatalogRecord } from "@/lib/api/client";
import { nameKey } from "@/components/database/recordSections";
import { withDeadline } from "@/lib/withDeadline";

type Names = ReadonlyMap<string, CatalogRecord[]>;
type Locale = "en_US" | "ru_RU";
const kept = new Map<string, { names: Names; at: number }>();
const loading = new Map<string, Promise<Names>>();
const TTL_MS = 6 * 3600_000;
const FIRST_READ_MS = 4000;

async function readNames(locale: Locale, product: string): Promise<Names> {
  const names = new Map<string, CatalogRecord[]>();
  let cursor = "";
  for (let page = 0; page < 40; page += 1) {
    const result = await getCatalogPage({ locale, product, dataset: "encounters", limit: 100, cursor, fresh: true, timeoutMs: 8000 });
    for (const record of result.data) {
      const key = nameKey(record.name ?? "");
      if (key) names.set(key, [...(names.get(key) ?? []), record]);
    }
    if (!result.pagination.hasMore || !result.pagination.nextCursor) return names;
    cursor = result.pagination.nextCursor;
  }
  throw new Error("Encounter names page limit exceeded");
}

/**
 * Boss encounters that carry exactly this name. The thousand-odd encounters of an edition are read once and
 * kept for six hours: a text search per creature page cost the catalog half a second each (2026-12-22).
 * An older list answers while a new one is read; a first read that is slow or fails is an empty list.
 */
export async function encountersNamed(name: string, locale: Locale, product: string): Promise<CatalogRecord[]> {
  const wanted = nameKey(name);
  if (!wanted) return [];
  const key = `${locale}|${product}`;
  const known = kept.get(key);
  if (known && Date.now() - known.at < TTL_MS) return known.names.get(wanted) ?? [];
  let read = loading.get(key);
  if (!read) {
    read = withDeadline(readNames(locale, product), 120_000, "Encounter names")
      .then((names) => { kept.set(key, { names, at: Date.now() }); return names; })
      .finally(() => loading.delete(key));
    read.catch((error: unknown) => console.error("encounter names unavailable", error instanceof Error ? error.message : error));
    loading.set(key, read);
  }
  if (known) return known.names.get(wanted) ?? [];
  const names = await Promise.race([read.catch(() => null), new Promise<null>((resolve) => setTimeout(() => resolve(null), FIRST_READ_MS))]);
  return names?.get(wanted) ?? [];
}
