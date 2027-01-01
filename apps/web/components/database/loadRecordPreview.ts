import type { CatalogRecord } from "@/lib/api/client";
import { catalogLocaleView } from "@/lib/catalogLocale";
import { cachedJson } from "@/lib/client/request";
import { catalogIconUrl } from "@/lib/games/wow/assets";
import type { Lang } from "@/lib/i18n-paths";
import { withVariantQuality } from "@/lib/library/recordQuality";

/**
 * The record a tooltip shows, asked for once per page life; null when it has no tooltip. The endpoint carries
 * no media URL: the tooltip borrows the row's icon, else takes the game's file of the record's icon name.
 */
export async function loadRecordPreview(id: string, lang: Lang, iconUrl?: string | null): Promise<CatalogRecord | null> {
  const record = await cachedJson<CatalogRecord | undefined>(`/api/catalog/entities/${id}?locale=${lang === "ru" ? "ru_RU" : "en_US"}`, Infinity);
  if (!record) return null;
  // The display projection can keep structured facts under an English title.
  const view = catalogLocaleView({ ...record, iconUrl: catalogIconUrl({ ...record, iconUrl: record.iconUrl || iconUrl }) }, lang);
  if (view.type === "map" && !view.tooltip?.blocks?.some(block =>
    block.type === "world_info" && Array.isArray(block.map_pictures) && block.map_pictures.length)) return null;
  return view.tooltip?.blocks?.some(block => block.type !== "name" && block.type !== "provenance")
    ? withVariantQuality(view) : null;
}
