import { recordMapCopy } from "./recordMapCopy";
import { p, type Lang } from "@/lib/i18n-paths";
import { localArt, mapPagePath, type AtlasMap } from "@/lib/wow/worldMap/bundle";
import type { MapRecord } from "@/lib/wow/worldMap/types";

/** The catalog numbers world maps, the viewer numbers UI maps. Use their
 * explicit mapping, never a name match or a world map ID as a UI map ID. */
export function recordMaps(uiIds: unknown, records: readonly MapRecord[], pages: readonly AtlasMap[], lang: Lang) {
  if (!Array.isArray(uiIds)) return [];
  const seen = new Set<string>();
  const maps = [...new Set(uiIds)].flatMap(id => {
    const record = records.find(map => map.id === id);
    if (!record?.art || seen.has(record.art.url)) return [];
    seen.add(record.art.url);
    // Alternate phases can share the same picture with the published map.
    const page = pages.find(map => map.id === record.id)
      ?? pages.find(map => map.slug === record.slug && map.art?.url === record.art?.url);
    return [{
      id: record.id,
      name: record.name[lang] || record.name.en,
      art: localArt(record.art, lang),
      href: page ? p(lang, mapPagePath(page)) : undefined,
    }];
  });
  const copy = recordMapCopy[lang];
  return maps.map((map, index) => {
    const repeated = maps.some(other => other.id !== map.id && other.name === map.name);
    const name = copy.plans[map.id] ?? (repeated ? copy.numbered(map.name, index + 1) : map.name);
    return { ...map, name };
  });
}
