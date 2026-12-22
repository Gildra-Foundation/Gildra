import { raidHubEntries } from "@/components/wow/raid/raidHubData";
import { foreverRaids, newDungeons, returningDungeonDetails } from "@/components/wow/forever/instanceData";
import { instanceName } from "@/components/wow/forever/instanceLocalization";
import { midnightLairEncounters } from "@/lib/data/wow";
import { foreverClasses } from "@/lib/data/wow/foreverClasses";
import { dungeonRoutes, dungeonSlugs } from "@/lib/data/wow/mythic/dungeonRoutes";
import { professions } from "@/lib/forever/guides/professions";
import { p, type Lang } from "@/lib/i18n-paths";
import { getBoss } from "@/lib/lairs";
import { routeSections } from "@/lib/routes/registry";
import { mistsClasses } from "@/lib/wow/mists/data";
import { wowSourceName } from "@/lib/wow/sourceLocale";
import { itemListLd, type JsonLdThing } from "./structuredData";

type Entry = { name: string; path: string };

/** The guides each hub page lists, in the page's own order of kinds. */
const lists = {
  raids: (lang: Lang) => raidHubEntries.map(({ slug, names }): Entry => ({ name: names[lang], path: `/wow/raids/${slug}` })),
  lairs: (lang: Lang) => midnightLairEncounters.flatMap(({ slug }): Entry[] => { const boss = getBoss(slug, lang); return boss ? [{ name: boss.name, path: `/wow/lairs/${slug}` }] : []; }),
  mythicPlus: (lang: Lang) => dungeonSlugs.map((slug): Entry => {
    const { name, nameRu } = dungeonRoutes[slug];
    return { name: lang === "ru" ? wowSourceName(name, "ru", nameRu) : name, path: `/wow/mythic-plus/midnight-season-2/${slug}` };
  }),
  foreverDungeons: (lang: Lang) => [...newDungeons, ...returningDungeonDetails].map(({ slug, name }): Entry => ({ name: instanceName(name, lang), path: `/wow/forever/dungeons/${slug}` })),
  foreverRaids: (lang: Lang) => foreverRaids.map(({ id, name }): Entry => ({ name: instanceName(name, lang), path: `/wow/forever/raids/${id}` })),
  foreverClasses: (lang: Lang) => foreverClasses.map(({ slug, name }): Entry => ({ name: name[lang], path: `/wow/forever/classes/${slug}` })),
  foreverProfessions: (lang: Lang) => professions.map(({ slug, name }): Entry => ({ name: name[lang], path: `/wow/forever/professions/${slug}` })),
  mists: (lang: Lang) => mistsClasses.map(({ slug, name }): Entry => ({ name: name[lang], path: `/wow/mists/talents/${slug}` })),
};

const names: Partial<Record<keyof typeof lists, Record<Lang, string>>> = {
  mists: { en: "Mists of Pandaria Classic classes", ru: "Классы Mists of Pandaria Classic" },
};

/** ItemList of a hub: the guides it links to, by the names it shows. */
export function hubListLd(lang: Lang, hub: keyof typeof lists): JsonLdThing {
  const name = names[hub]?.[lang] ?? routeSections[hub as keyof typeof routeSections].title[lang];
  return itemListLd(name, lists[hub](lang).map((entry) => ({ name: entry.name, href: p(lang, entry.path) })), false);
}
