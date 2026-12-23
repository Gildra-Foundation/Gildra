import "server-only";

import links from "@/data/wow/raid-reviews/library-links.json";
import type { Lang } from "@/lib/i18n-paths";

type Links = Record<string, string[] | undefined>;

/** The record's page in the site's library (scripts/sync-raid-library-links.mjs), or Wowhead for a record the library lacks. */
function recordHref(kind: "spells" | "npcs", id: number, locale: Lang) {
  const link = (links[kind] as Links)[String(id)];
  if (!link) return `https://www.wowhead.com/${locale === "ru" ? "ru/" : ""}${kind === "spells" ? "spell" : "npc"}=${id}`;
  const [record, en, ru] = link;
  return locale === "ru" ? `/ru/library/${kind}/${record}/${encodeURI(ru)}` : `/library/${kind}/${record}/${en}`;
}

export const spellHref = (id: number, locale: Lang) => recordHref("spells", id, locale);
export const npcHref = (id: number, locale: Lang) => recordHref("npcs", id, locale);

// Enemy casts can have reviewed art without a matching Retail library row.
// 1245175 and 1258514 use the icons from their Wowhead spell tooltips.
const castIcons: Record<number, string> = {
  1255702: "reviewed-mechanics/1255702.jpg",
  1254088: "reviewed-spells/1254088.jpg",
  1249017: "reviewed-spells/1249017.jpg",
  1221714: "reviewed-spells/1221714.jpg",
  1245175: "spell-icons/1245175.jpg",
  1258514: "spell-icons/1258514.jpg",
};

/** The spell's game icon, for an ability whose guide has no picture of its own. */
export function spellIcon(id?: number) {
  const file = id ? (links.spells as Links)[String(id)]?.[3] : undefined;
  if (file) return `/assets/wow/raids/spell-icons/${file}`;
  return id && castIcons[id] ? `/assets/wow/raids/${castIcons[id]}` : undefined;
}
