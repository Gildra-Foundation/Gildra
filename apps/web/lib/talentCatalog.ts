import { getCatalogEntity, getCatalogEntityTypes, getCatalogPage, type CatalogRecord } from "@/lib/api/client";
import { catalogLocaleView } from "@/lib/catalogLocale";
import { midnightManifest } from "@/lib/midnightManifest";
import type { TalentLang } from "./talentCalculatorTypes";
import { catalogRememberedForMs, remember, type Remembered } from "./talentMemo";

/** Talent records of the site's own catalog. */
export const catalogLocale = (lang: TalentLang) => lang === "ru" ? "ru_RU" as const : "en_US" as const;

// Generated from the active Midnight catalog's `owned_by -> specialization`
// relationships. The compact ownership index keeps SSR fast while the talent
// names, descriptions and icons continue to come from the live catalog.
const pvpTalentIdsBySpec: Readonly<Record<number, readonly number[]>> = {
  62: [637, 3529, 5397, 5488, 5491, 5589, 5601, 5661, 5707],
  63: [644, 648, 5389, 5489, 5495, 5588, 5602, 5621, 5706],
  64: [66, 632, 5390, 5490, 5496, 5497, 5581, 5600, 5622, 5708],
  65: [85, 86, 87, 640, 642, 5583, 5618, 5663, 5665, 5674, 5676, 5692],
  66: [90, 91, 92, 94, 97, 844, 860, 861, 3474, 5582, 5664, 5667, 5677],
  70: [81, 752, 753, 5535, 5572, 5573, 5584, 5666, 5675],
  71: [28, 31, 33, 34, 3534, 5372, 5547, 5625, 5679, 5701],
  72: midnightManifest.furyPvpTalentIds,
  73: [24, 168, 171, 173, 175, 831, 833, 845, 5374, 5626, 5627, 5703, 5715],
  102: [180, 184, 185, 834, 836, 3058, 3728, 3731, 5383, 5407, 5515, 5604, 5646],
  103: [201, 203, 601, 611, 612, 620, 820, 3053, 3751, 5384, 5647],
  104: [49, 51, 52, 194, 195, 196, 197, 842, 1237, 3750, 5410, 5648],
  105: [59, 692, 697, 700, 838, 1215, 5514, 5649, 5668, 5687, 5739],
  250: [204, 206, 608, 609, 841, 3441, 3511, 5587, 5592, 5712],
  251: [701, 702, 3439, 3512, 5429, 5435, 5510, 5586, 5591, 5693],
  252: [40, 41, 149, 152, 3746, 5430, 5436, 5511, 5585, 5590],
  253: [693, 824, 1214, 3599, 3604, 3730, 5441, 5444, 5534, 5746],
  254: [651, 653, 659, 660, 3729, 5440, 5533, 5700, 5745],
  255: [661, 662, 664, 665, 686, 3607, 3609, 5443, 5532, 5744],
  256: [100, 109, 111, 114, 123, 126, 5480, 5570, 5635, 5640, 5721],
  257: [101, 108, 112, 124, 1927, 5479, 5569, 5634],
  258: [106, 113, 763, 5447, 5481, 5568, 5636, 5638, 5720],
  259: [141, 147, 830, 3448, 3479, 3480, 5405, 5408, 5530, 5550, 5697],
  260: [129, 138, 139, 145, 853, 1208, 3421, 3483, 3619, 5549, 5699],
  261: [146, 846, 856, 1209, 3447, 3462, 5406, 5409, 5411, 5529, 5698],
  262: [727, 3488, 3490, 3620, 5574, 5659, 5660, 5681, 5724],
  263: [722, 3487, 3489, 3622, 5438, 5575, 5658, 5722],
  264: [708, 714, 715, 3755, 5437, 5567, 5576, 5704, 5705, 5719, 5723],
  265: [15, 16, 18, 19, 5386, 5392, 5546, 5579, 5608, 5662, 5695],
  266: [162, 3506, 3624, 5394, 5545, 5577, 5606, 5694],
  267: [157, 164, 3508, 5382, 5393, 5401, 5580, 5607, 5696],
  268: [666, 667, 669, 670, 672, 673, 765, 843, 1958, 5541],
  269: [77, 3052, 3737, 3744, 3745, 5448, 5641, 5643],
  270: [70, 679, 683, 1928, 5395, 5398, 5539, 5603, 5642],
  577: [805, 806, 811, 812, 813, 1206, 1218, 5433, 5523, 5691],
  581: [814, 815, 816, 819, 1220, 1948, 3423, 3429, 3430, 3727, 5434, 5520, 5521, 5522, 5716],
  1467: [5456, 5460, 5462, 5464, 5467, 5469, 5556, 5617],
  1468: [5455, 5459, 5461, 5463, 5468, 5470, 5595, 5616, 5711, 5718],
  1473: [5454, 5557, 5558, 5560, 5561, 5563, 5564, 5612, 5615, 5619],
  1480: [5728, 5729, 5730, 5731, 5732, 5733, 5734, 5735, 5738],
};

const byExternalId = (rows: CatalogRecord[]) => [...new Map(rows.map((row) => [row.externalId, row])).values()];

/** Every record of one type, page after page; nothing when the list does not end within `maxPages`. */
async function readAllPages(lang: TalentLang, query: { type: string; facets?: string[] }, maxPages: number) {
  const rows: CatalogRecord[] = [];
  let cursor = "";
  for (let page = 0; page < maxPages; page += 1) {
    const result = await getCatalogPage({ locale: catalogLocale(lang), product: "wow", ...query, cursor, limit: 100, includeTotal: false, fresh: false });
    rows.push(...result.data.map((entry) => catalogLocaleView(entry, lang)));
    if (!result.pagination.hasMore || !result.pagination.nextCursor) return { rows: byExternalId(rows), complete: true };
    cursor = result.pagination.nextCursor;
  }
  return { rows: byExternalId(rows), complete: false };
}

export async function getAllTalentSummaries(lang: TalentLang, facet: string) {
  const { rows, complete } = await readAllPages(lang, { type: "talent", facets: [facet] }, 100);
  if (!complete) throw new Error("Talent catalog pagination exceeded the safety limit");
  return rows;
}

export async function getCatalogTypesWithRecords(lang: TalentLang) {
  try {
    const types = await getCatalogEntityTypes(catalogLocale(lang), "wow");
    return new Set(types.filter((entry) => entry.count > 0).map((entry) => entry.type));
  } catch {
    return new Set<string>();
  }
}

/** Entry numbers in live trees can refer to unrelated records in an older
 * talent catalog. Spells have their own stable ids and indexed bulk lookup. */
export async function getTreeSpells(lang: TalentLang, spellIds: number[]) {
  const ids = [...new Set(spellIds)].filter((id) => Number.isSafeInteger(id) && id > 0);
  const pages = await Promise.all(Array.from({ length: Math.ceil(ids.length / 100) }, async (_, index) => {
    const externalIds = ids.slice(index * 100, index * 100 + 100);
    const page = await getCatalogPage({ type: "spell", locale: catalogLocale(lang), externalIds, limit: 100, timeoutMs: 5000 });
    return page.data.filter((row) => row.type === "spell" && externalIds.includes(row.externalId))
      .map((row) => catalogLocaleView(row, lang));
  }).map((page) => page.catch(() => [])));
  return new Map(pages.flat().map((row) => [row.externalId, row]));
}

export async function getTalentTreeEntity(lang: TalentLang, specId: number) {
  const locale = catalogLocale(lang);
  const page = await getCatalogPage({ locale, product: "wow", type: "talent_tree", limit: 100, includeTotal: false, fresh: false });
  const summary = page.data.find((row) => row.externalId === specId);
  if (!summary) throw new Error(`Talent tree ${specId} is missing from the active Midnight catalog`);
  return getCatalogEntity(summary.id, locale, "", true);
}

const pvpTalentsOfSpec = new Map<string, Remembered<CatalogRecord[]>>();
const allPvpTalents = new Map<TalentLang, Remembered<CatalogRecord[]>>();

/**
 * The PvP talents of one specialization in one indexed read by id. (One search per talent read the whole
 * search index each time: a third of the catalog API's work, 2026-12-22.) An incomplete answer is not kept.
 */
function getPvpTalentsByIds(specId: number, externalIds: number[], lang: TalentLang) {
  const key = `${lang}:${specId}`;
  return remember(pvpTalentsOfSpec, key, async () => {
    const page = await getCatalogPage({ locale: catalogLocale(lang), product: "wow", type: "pvp_talent", externalIds, limit: 100, includeTotal: false });
    const wanted = new Set(externalIds);
    const rows = page.data.map((row) => catalogLocaleView(row, lang)).filter((row) => wanted.has(row.externalId));
    if (rows.length < wanted.size) pvpTalentsOfSpec.delete(key);
    return rows;
  }, catalogRememberedForMs);
}

export async function getPvpTalentSummaries(specId: number, lang: TalentLang) {
  const allowed = new Set<number>(pvpTalentIdsBySpec[specId] ?? []);
  if (allowed.size === 0) return [];

  const matches = await getPvpTalentsByIds(specId, [...allowed], lang).catch(() => [] as CatalogRecord[]);
  if (matches.length === allowed.size) return matches;

  // Preserve the full-catalog path for older or partially indexed API data.
  const all = await remember(allPvpTalents, lang, async () => (await readAllPages(lang, { type: "pvp_talent" }, 10)).rows);
  return all.filter((row) => allowed.has(row.externalId));
}
