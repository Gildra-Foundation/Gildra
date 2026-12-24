import { getCatalogTotal, type CatalogPageParams } from "@/lib/api/client";
import { formatNumber } from "@/lib/format";

export async function CatalogTotal({ params }: { params: CatalogPageParams }) {
  // Exact text-search totals scan every matching localization/alias row. The
  // catalog page already has a cursor and `hasMore`, so don't hold its streamed
  // response open for a count that can take several seconds on common terms.
  if (params.query?.trim()) return <>—</>;

  let total: number | undefined;
  try {
    total = await getCatalogTotal(params);
  } catch {
    total = undefined;
  }
  return <>{total === undefined ? "—" : formatNumber(total, params.locale === "ru_RU" ? "ru" : "en")}</>;
}
