import "server-only";
import type { Lang } from "@/lib/i18n-paths";
import { allDungeons, dungeonFacts } from "./instanceFacts";
import { dungeonIndex } from "./dungeonIndex";
import { dungeonGuides } from "./dungeonGuides";
import { hallBosses, hallTrash } from "./hallOfThanes";
import { pullModel } from "./map/pullModel";

function buildCatalogue(lang: Lang) {
  return allDungeons.map(dungeon => {
    const guide = dungeon.slug === "hall-of-thanes" ? { bosses: hallBosses, trash: hallTrash } : dungeonGuides[dungeon.slug];
    const { stops } = pullModel(dungeon.slug, guide, lang);
    return { ...dungeonFacts(dungeon, lang), ...dungeonIndex(dungeon.slug, lang, guide, stops), total: stops.length };
  });
}

// Only build-time guide data is shared. Runs and favorites stay on the client.
const catalogues: Partial<Record<Lang, ReturnType<typeof buildCatalogue>>> = {};
export function dungeonCatalogue(lang: Lang) {
  return catalogues[lang] ??= buildCatalogue(lang);
}
