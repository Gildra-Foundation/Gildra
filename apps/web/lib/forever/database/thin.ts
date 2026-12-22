import { LIBRARY_INTERNAL_NAME } from "@/lib/library/internalName";
import { helperRecordSlug } from "@/lib/library/recordSeo";
import type { ForeverRecord } from "./contract";

const filled = (value: unknown) => Array.isArray(value) ? value.length > 0 : Boolean(value);

/**
 * A record whose page would hold a name, an icon and nothing a player could use: no text, no stats, no
 * place, no link to another record, not worn, no level or cost. It opens by link and in the library's search,
 * but stays out of search engines and of the sitemap (app/sitemaps/forever), as do the client's own helpers.
 */
export function foreverThin(record: ForeverRecord) {
  const slug = record.name.en.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  if (LIBRARY_INTERNAL_NAME.test(record.name.en) || helperRecordSlug(slug, record.type === "npc" ? "creature" : record.type)) return true;
  return ![record.description?.en, record.effects, record.attributes, record.relations, record.locations, record.slotId, record.requiredLevel, record.facts.cost, record.type === "spell" && record.category].some(filled);
}
