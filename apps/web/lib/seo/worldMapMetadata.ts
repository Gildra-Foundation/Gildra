import type { Metadata } from "next";
import type { Lang } from "@/lib/i18n-paths";
import { worldMapCopy } from "@/components/wow/worldMap/worldMapCopy";
import { mapLine } from "@/components/wow/worldMap/worldMapModel";
import { routeSections } from "@/lib/routes/registry";
import { mapPagePath, type AtlasMap } from "@/lib/wow/worldMap/bundle";
import { worldMapBundle, worldMapHome } from "@/lib/wow/worldMap/data.server";
import { familyWords } from "./pageWords";
import { pageMetadata } from "./pages";

const SECOND_MAP = { en: "second map", ru: "вторая карта" } as const;

/** Metadata of the world map (`map` null) or of one zone, city or dungeon on it. */
export function worldMapMetadata(lang: Lang, map: AtlasMap | null): Metadata {
  if (!map || map.id === worldMapHome(lang)?.id) {
    const { rootTitle: title, rootDescription: description } = worldMapCopy[lang];
    return pageMetadata(lang, routeSections.worldMap.path, { title, description });
  }
  const bundle = worldMapBundle(lang);
  // Two places can share a name (Shadowmoon Valley of Outland and of Draenor): the title names the land above.
  // Another map of the same place (Uldum of patch 8.3, a second floor) is told by its patches.
  const parent = map.parent === null ? undefined : bundle.maps.find((entry) => entry.id === map.parent);
  const twin = bundle.maps.some((entry) => entry.id !== map.id && entry.page && entry.name === map.name && entry.parent !== map.parent);
  const detail = map.samePlace
    ? map.activeFrom ? [map.activeFrom, map.activeTo].filter(Boolean).join("–") : SECOND_MAP[lang]
    : twin ? parent?.name : undefined;
  const name = detail ? `${map.name} (${detail})` : map.name;
  return pageMetadata(lang, mapPagePath(map), familyWords.map(lang, name, mapLine(lang, map, bundle)));
}
