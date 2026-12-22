import type { Metadata } from "next";
import { pluralRu } from "@gildra/atlas-ui/format";
import { getDungeonRoute, type DungeonSlug } from "@/lib/data/wow/mythic/dungeonRoutes";
import { wowSourceName } from "@/lib/wow/sourceLocale";
import { familyWords } from "./pageWords";
import { pageMetadata } from "./pages";
import type { Lang as Locale } from "@/lib/i18n-paths";

/** Title, description, canonical + hreflang and Open Graph of a Mythic+ dungeon route page; empty for an unknown dungeon. */
export function dungeonMetadata(locale: Locale, season: string, slug: string): Metadata {
  const dungeon = season === "midnight-season-2" ? getDungeonRoute(slug as DungeonSlug) : null;
  if (!dungeon) return {};
  const minutes = Math.round(dungeon.timerSeconds / 60);
  const bosses = dungeon.stops.filter((stop) => stop.kind === "boss").length;
  const name = locale === "ru" ? wowSourceName(dungeon.name, "ru", dungeon.nameRu) : dungeon.name;
  const count = locale === "ru" ? `${bosses} ${pluralRu(bosses, "босс", "босса", "боссов")}` : `${bosses} ${bosses === 1 ? "boss" : "bosses"}`;
  return pageMetadata(locale, `/wow/mythic-plus/${season}/${dungeon.slug}`, familyWords.dungeon(locale, name, { minutes, bosses: count }));
}
