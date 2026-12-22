import { readFile } from "node:fs/promises";
import path from "node:path";
import { gunzipSync } from "node:zlib";
import { FOREVER_BUILD, foreverRecordPath, isForeverType, type ForeverRecord, type ForeverSummary, type ForeverType } from "@/lib/forever/database/contract";
import { foreverHasRussian } from "@/lib/forever/database/russian";
import { foreverThin } from "@/lib/forever/database/thin";
import { siteOrigin, xmlEscape, xmlResponse } from "@/lib/sitemap";

export const dynamic = "force-dynamic";

const root = path.join(process.cwd(), "data/wow/forever/database");
const readSnapshot = async (file: string) => JSON.parse(gunzipSync(await readFile(path.join(root, file))).toString("utf8")) as unknown;

// The snapshot never changes within a build: the pages left out of search are worked out once per type.
const thin = new Map<ForeverType, Promise<ReadonlySet<number>>>();
function thinRecords(type: ForeverType) {
  let ids = thin.get(type);
  if (!ids) {
    ids = (async () => {
      const found = new Set<number>();
      // One shard at a time: the records are read for this answer and let go.
      for (let shard = 0; shard < 64; shard += 1) {
        for (const record of Object.values(await readSnapshot(`${type}/${shard}.json.gz`) as Record<string, ForeverRecord>)) if (foreverThin(record)) found.add(record.id);
      }
      return found;
    })();
    ids.catch(() => thin.delete(type));
    thin.set(type, ids);
  }
  return ids;
}

/** Separate types/locales keep every sitemap below the 50,000 URL limit. */
export async function GET(_request: Request, context: { params: Promise<{ type: string; lang: string }> }) {
  const { type, lang } = await context.params;
  if (!isForeverType(type) || (lang !== "en" && lang !== "ru")) return new Response("Not found", { status: 404 });
  try {
    const [records, left] = [await readSnapshot(`${type}/index.json.gz`) as ForeverSummary[], await thinRecords(type)];
    if (records.length > 50000 || records.some(record => record.edition !== "forever" || record.build !== FOREVER_BUILD || record.type !== type)) throw new Error("Invalid sitemap snapshot");
    // A record without a Russian name has no Russian page of its own (its /ru page is `noindex`,
    // lib/forever/database/metadata.ts): the Russian file leaves it out and the English entry names no twin.
    const urls = records.flatMap(record => {
      const own = foreverHasRussian(record);
      if (left.has(record.id)) return [];
      if (lang === "ru" && !own) return [];
      const en = siteOrigin + foreverRecordPath(type, record.id, "en");
      const ru = siteOrigin + foreverRecordPath(type, record.id, "ru");
      const twin = own ? `<xhtml:link rel="alternate" hreflang="ru" href="${xmlEscape(ru)}"/>` : "";
      return [`<url><loc>${xmlEscape(lang === "en" ? en : ru)}</loc><xhtml:link rel="alternate" hreflang="en" href="${xmlEscape(en)}"/>${twin}<xhtml:link rel="alternate" hreflang="x-default" href="${xmlEscape(en)}"/></url>`];
    });
    return xmlResponse(`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">${urls.join("")}</urlset>`);
  } catch (error) {
    console.error("Forever sitemap unavailable", error);
    return new Response("Sitemap temporarily unavailable", { status: 503, headers: { "Retry-After": "3600" } });
  }
}
