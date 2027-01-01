import { NextResponse, type NextRequest } from "next/server";
import { rewardName } from "@/lib/platform/catalog/rewardName";
import { getCatalogEntity, getCatalogPage } from "@/lib/api/client";
import { catalogReadable, catalogSessionPresent } from "@/lib/library/server";
import { libraryRecordView, parseLibraryListQuery, rankLibrarySuggestions } from "@/components/library/libraryRecordView";
import { invalidLibraryBounds } from "@/lib/library/levelBounds";
import { catalogSearchQuery } from "@/lib/platform/catalog/searchQuery";

/**
 * Search suggestions of the library search fields: up to eight records whose
 * name matches `q` (in the whole library, or in one `dataset`), one per name
 * and type, closest names first.
 */
export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const typed = (params.get("q") ?? "").trim();
  const q = catalogSearchQuery(typed);
  const dataset = params.get("dataset") ?? "";
  const product = params.get("product") || "wow";
  const lang = params.get("lang") === "ru" ? "ru" : "en";
  // Typed text the catalog cannot match (too short, punctuation only) has no suggestions; it is not a wrong request.
  if (typed && typed.length <= 200 && !q) return NextResponse.json({ records: [] }, { headers: { "Cache-Control": "public, max-age=300" } });
  if (!q || q.length > 200 || (dataset && !/^[a-z0-9-]{2,64}$/.test(dataset)) || !/^[a-z0-9_]{2,64}$/.test(product)) {
    return NextResponse.json({ message: "Invalid suggestion query" }, { status: 400 });
  }
  const filters = dataset ? parseLibraryListQuery(params) : undefined;
  if (filters === null) return NextResponse.json({ message: "Invalid suggestion filters" }, { status: 400 });
  if (!(await catalogReadable())) return NextResponse.json({ message: "The library is closed" }, { status: 401 });
  // An unfinished range can be reversed while editing. It cannot match a record.
  if (filters && invalidLibraryBounds(filters)) return NextResponse.json({ records: [] });
  const privateRead = await catalogSessionPresent();
  try {
    // The widest page the catalog gives: dozens of same-named spells ("Fire") fold into one row before the cut.
    const page = await getCatalogPage({ locale: lang === "ru" ? "ru_RU" : "en_US", product, dataset, query: q,
      facets: filters?.facets, minItemLevel: filters?.minLevel, maxItemLevel: filters?.maxLevel,
      minRequiredLevel: filters?.minRequiredLevel, maxRequiredLevel: filters?.maxRequiredLevel,
      limit: 100, includeTotal: false, timeoutMs: 6000 });
    const records = rankLibrarySuggestions(page.data.map((entity) => libraryRecordView(entity, lang, product)), q, 8, { lang, product, filters });
    // Rank the original ID match before replacing an internal title with the localized contents.
    // Only the exact package can need one extra request, never every suggestion.
    const exact = records.find(record => record.type === "quest_reward_package" && record.externalId === Number(q));
    const details = exact ? await getCatalogEntity(exact.id, lang === "ru" ? "ru_RU" : "en_US").catch(() => null) : null;
    for (const record of records) {
      if (record.type !== "quest_reward_package") continue;
      const source = record === exact ? details : page.data.find(item => item.id === record.id);
      record.name = rewardName(source?.tooltip?.blocks) || `${record.typeLabel} #${record.externalId}`;
    }
    return NextResponse.json({ records }, {
      headers: { "Cache-Control": privateRead ? "private, no-store" : "public, max-age=300, stale-while-revalidate=3600" },
    });
  } catch (error) {
    console.error("library suggestions unavailable", error);
    return NextResponse.json({ records: [] }, { status: 502, headers: { "Cache-Control": "no-store" } });
  }
}
