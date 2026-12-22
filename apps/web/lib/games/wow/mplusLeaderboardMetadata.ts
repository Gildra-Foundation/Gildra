import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo/pages";
import { familyWords } from "@/lib/seo/pageWords";
import { leaderboardSpecBySlug } from "./mplusLeaderboardView";

/** Title, description, canonical and hreflang of a specialization's leaderboard page. */
export function leaderboardSpecMetadata(slug: string, locale: "en" | "ru"): Metadata {
  const spec = leaderboardSpecBySlug(slug);
  if (!spec) return {};
  const { theme } = spec;
  const words = locale === "ru"
    ? familyWords.specLeaderboard("ru", theme.specNameRu, theme.classNameRu)
    : familyWords.specLeaderboard("en", theme.specName, theme.className);
  return pageMetadata(locale, `/wow/mythic-plus/leaderboard/${theme.slug}`, words);
}
