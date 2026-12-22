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

/** The spell's game icon, for an ability whose guide has no picture of its own. */
export function spellIcon(id?: number) {
  const file = id ? (links.spells as Links)[String(id)]?.[3] : undefined;
  return file && `/assets/wow/raids/spell-icons/${file}`;
}
