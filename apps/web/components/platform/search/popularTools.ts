import { linksFor, navigationRealms } from "@/components/platform/navigation/navigationMap";
import type { Lang } from "@/lib/i18n-paths";

/** Tools offered when there is no query to answer, the most used first. */
const TOOLS = ["/wow/mythic-plus", "/wow/raids", "/wow/classes", "/tier-lists", "/wow/mythic-plus/meta", "/wow/mythic-plus/comps", "/wow/mythic-plus/leaderboard", "/wow/auction", "/wow/professions", "/wow/map", "/wow/transmog", "/wow/lairs"];

export function popularTools(lang: Lang) {
  const links = navigationRealms.flatMap((realm) => linksFor(realm, lang));
  return TOOLS.map((href) => links.find((link) => link.href === href)).filter((link) => link !== undefined);
}
