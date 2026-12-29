import { getCatalogTotal, type CatalogPageParams } from "@/lib/api/client";
import { formatNumber } from "@/lib/format";
import { databaseCopy } from "./databaseCopy";

export async function CatalogTotal({ params, className }: { params: CatalogPageParams; className: string }) {
  // Exact text-search totals scan every matching localization/alias row. The
  // catalog page already has a cursor and `hasMore`, so don't hold its streamed
  // response open for a count that can take several seconds on common terms.
  if (params.query?.trim()) return null;

  let total: number | undefined;
  try {
    total = await getCatalogTotal(params);
  } catch {
    total = undefined;
  }
  if (total === undefined) return null;
  const lang = params.locale === "ru_RU" ? "ru" : "en";
  return <p className={className}>{databaseCopy[lang].found}: <b>{formatNumber(total, lang)}</b></p>;
}
