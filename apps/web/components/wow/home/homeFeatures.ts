import { navigationRealms, type NavigationLink } from "@/components/platform/navigation/navigationMap";
import { wowPortals } from "@/lib/games/wowPortals";

type Words = { en: string; ru: string };
export type HomeFeature = NavigationLink & { note: Words };
const feature = (href: string, note?: Words): HomeFeature => {
  const entry = navigationRealms.flatMap(realm => realm.groups.flatMap(group => group.links)).find(link => link.href === href);
  if (!entry || !(note ?? entry.note)) throw new Error(`Missing hub feature: ${href}`);
  return { ...entry, note: (note ?? entry.note)! };
};

/** Every tool of the live game, the most used first: the grid under the site's heading. */
const features = [
  feature("/wow/mythic-plus"), feature("/wow/raids"), feature("/wow/classes"),
  feature("/tier-lists"), feature("/wow/mythic-plus/meta"), feature("/wow/mythic-plus/comps"),
  feature("/wow/auction"), feature("/wow/professions"), feature("/library"),
  feature("/wow/map"), feature("/wow/transmog"), feature("/wow/lairs"),
  feature("/wow/mythic-plus/routes"), feature("/wow/mythic-plus/leaderboard"), feature("/wow/mythic-plus/stats"),
  feature("/wow/midnight/season-2"), feature("/wow/raids/composition"), feature("/wow/stories"),
  ...(process.env.NEXT_PUBLIC_ARTICLES === "1" ? [feature("/articles", { en: "Guides and explainers", ru: "Гайды и разборы" })] : []),
];
/** The changelog has a section of its own further down the page. */
const whatsNew = feature("/wow/whats-new", { en: "Site updates", ru: "Обновления сайта" });

const spoken = (locale: "en" | "ru") => (link: HomeFeature) => !link.langs || link.langs.includes(locale);
export const homeTools = (locale: "en" | "ru") => features.filter(spoken(locale));
export const homeFeatures = (locale: "en" | "ru") => [...features, whatsNew].filter(spoken(locale));
export const homeVersions = wowPortals.map(portal => ({ ...portal, href: portal.path }));
