import type { Lang } from "@/lib/i18n-paths";
import { classColors } from "@/lib/atlas/dataPalette";
import { dungeonRoutes, dungeonSlugs } from "@/lib/data/wow/mythic/dungeonRoutes";
import { raidHubEntries } from "@/lib/data/wow/raid/raidHubData";
import { midnightSpecializations, midnightClasses } from "@/lib/data/wow/specializations";
import { CLASS_ICONS, classIcon } from "@/lib/games/wow/assets";
import { professionIndex } from "@/lib/data/wow/professionIndex";
import { professionIconUrl } from "@/lib/wow/professions/leveling";
import { mistsClasses } from "@/lib/wow/mists/data";
import { foreverClasses } from "@/lib/data/wow/foreverRoster";
import { instanceArt } from "@/components/wow/forever/instanceArt";
import { foreverRaids, newDungeons, returningDungeonDetails } from "@/components/wow/forever/instanceData";
import { instanceName } from "@/components/wow/forever/instanceLocalization";

/** Signs the bar draws for picks without a picture of their own (library collections). */
export type NavigationPickGlyph =
  | "items" | "weapons" | "armor" | "gems" | "spells" | "mounts" | "pets" | "toys"
  | "quests" | "npcs" | "achievements" | "zones" | "recipes" | "sets" | "instances" | "bosses";

/** One quick link of a realm menu: a dungeon or raid painting, a class or profession icon, or a sign. */
type NavigationPick<Text = string> = {
  href: string;
  label: Text;
  image?: string;
  /** The picture is served as is (a game icon from the icon host). */
  remote?: boolean;
  /** The part of the picture a door shows (CSS object-position). */
  focus?: string;
  glyph?: NavigationPickGlyph;
  tint?: string;
};
export type NavigationPickGroup<Text = string> = {
  /** art: paintings (six at most stand as doors, more as rows); class: class crests; icon: game icons; glyph: drawn signs. */
  kind: "art" | "class" | "icon" | "glyph";
  title: Text;
  picks: NavigationPick<Text>[];
};
type Words = Record<Lang, string>;
type Group = NavigationPickGroup<Words>;
/** Quick links next to a realm's pages, by realm id (realms without any are absent). */
export type NavigationPicks = Partial<Record<string, NavigationPickGroup>>;

const iconKeyOf = (classKey: string) => Object.keys(CLASS_ICONS).find(key => CLASS_ICONS[key] === classKey);

function groups(): Record<string, Group> {
  const dungeons: Group = {
    kind: "art",
    title: { en: "Dungeons", ru: "Подземелья" },
    picks: dungeonSlugs.map(slug => {
      const dungeon = dungeonRoutes[slug];
      return { href: `/wow/mythic-plus/midnight-season-2/${slug}`, label: { en: dungeon.name, ru: dungeon.nameRu }, image: dungeon.backdropImage };
    }),
  };
  const raids: Group = {
    kind: "art",
    title: { en: "Midnight raids", ru: "Рейды Midnight" },
    picks: raidHubEntries.map(raid => ({
      href: `/wow/raids/${raid.slug}`,
      label: raid.names,
      image: raid.sceneArt ?? raid.artwork,
    })),
  };
  const classes: Group = {
    kind: "class",
    title: { en: "Classes", ru: "Классы" },
    picks: midnightClasses.flatMap(entry => {
      const classKey = midnightSpecializations.find(spec => spec.classSlug === entry.slug)?.classKey;
      const iconKey = classKey ? iconKeyOf(classKey) : undefined;
      const image = iconKey ? classIcon(iconKey) : null;
      if (!image) return [];
      return [{ href: `/wow/classes/${entry.slug}`, label: { en: entry.nameEn, ru: entry.nameRu }, image, tint: classColors[entry.slug as keyof typeof classColors] }];
    }),
  };
  // Crafting, gathering, then cooking and fishing: the order of the professions hub.
  const professions: Group = {
    kind: "icon",
    title: { en: "Professions", ru: "Профессии" },
    picks: professionIndex.flatMap(profession => {
      const image = professionIconUrl(profession.icon);
      return image ? [{ href: `/wow/professions/${profession.slug}`, label: profession.name, image, remote: true }] : [];
    }),
  };
  const tierLists: Group = {
    kind: "art",
    title: { en: "Modes", ru: "Режимы" },
    picks: [
      { href: "/tier-lists/raid", image: "/assets/wow/loading/raid-wow-optimized.webp", focus: "62% 50%", label: { en: "Raids", ru: "Рейды" } },
      { href: "/tier-lists/arena", image: "/assets/wow/loading/pvp.webp", focus: "18% 50%", label: { en: "Arena 3v3", ru: "Арена 3v3" } },
      { href: "/tier-lists/arena/2v2", image: "/assets/wow/loading/pvp.webp", focus: "96% 50%", label: { en: "Arena 2v2", ru: "Арена 2v2" } },
      { href: "/tier-lists/arena/solo-shuffle", image: "/assets/wow/mythic/panoramas/voidscar-arena-640.webp", label: { en: "Solo Shuffle", ru: "Solo Shuffle" } },
      { href: "/tier-lists/arena/blitz", image: "/assets/wow/loading/lost-battlefield-20261106.webp", focus: "72% 50%", label: { en: "Blitz", ru: "Blitz" } },
    ],
  };
  // The library's own names for its largest collections (/library lists them all).
  const collections: Group = {
    kind: "glyph",
    title: { en: "Collections", ru: "Коллекции" },
    picks: [
      { href: "/library/items", glyph: "items", label: { en: "Items", ru: "Предметы" } },
      { href: "/library/weapons", glyph: "weapons", label: { en: "Weapons", ru: "Оружие" } },
      { href: "/library/armor", glyph: "armor", label: { en: "Armor", ru: "Броня" } },
      { href: "/library/gems", glyph: "gems", label: { en: "Gems", ru: "Самоцветы" } },
      { href: "/library/spells", glyph: "spells", label: { en: "Spells", ru: "Заклинания" } },
      { href: "/library/mounts", glyph: "mounts", label: { en: "Mounts", ru: "Маунты" } },
      { href: "/library/battle-pets", glyph: "pets", label: { en: "Battle pets", ru: "Боевые питомцы" } },
      { href: "/library/toys", glyph: "toys", label: { en: "Toys", ru: "Игрушки" } },
      { href: "/library/quests", glyph: "quests", label: { en: "Quests", ru: "Задания" } },
      { href: "/library/npcs", glyph: "npcs", label: { en: "NPCs", ru: "NPC" } },
      { href: "/library/achievements", glyph: "achievements", label: { en: "Achievements", ru: "Достижения" } },
      { href: "/library/areas", glyph: "zones", label: { en: "Zones", ru: "Зоны" } },
      { href: "/library/recipes", glyph: "recipes", label: { en: "Recipes", ru: "Рецепты" } },
      { href: "/library/transmog-sets", glyph: "sets", label: { en: "Transmog sets", ru: "Комплекты" } },
      { href: "/library/instances", glyph: "instances", label: { en: "Dungeons and raids", ru: "Подземелья и рейды" } },
      { href: "/library/encounters", glyph: "bosses", label: { en: "Bosses", ru: "Боссы" } },
    ],
  };
  const mistsRoster: Group = {
    kind: "class",
    title: { en: "Talent calculators", ru: "Калькуляторы талантов" },
    picks: mistsClasses.map(cls => {
      const key = iconKeyOf(cls.slug.replaceAll("-", ""));
      return { href: `/wow/mists/talents/${cls.slug}`, label: cls.name, image: key ? classIcon(key) ?? undefined : undefined, tint: cls.color };
    }),
  };
  // The nine classes of the Forever version, in the order of its roster.
  const foreverRoster: Group = {
    kind: "class",
    title: { en: "Classes", ru: "Классы" },
    picks: foreverClasses.flatMap(entry => {
      const image = classIcon(entry.icon);
      return image ? [{ href: `/wow/forever/classes/${entry.slug}`, label: entry.name, image, tint: classColors[entry.slug as keyof typeof classColors] }] : [];
    }),
  };
  const foreverDungeons: Group = {
    kind: "art",
    title: { en: "All dungeons", ru: "Все подземелья" },
    picks: [...newDungeons, ...returningDungeonDetails]
      .sort((a, b) => a.min - b.min || a.max - b.max)
      .map(dungeon => ({ href: `/wow/forever/dungeons/${dungeon.slug}`, label: { en: dungeon.name, ru: instanceName(dungeon.name, "ru") }, image: instanceArt(dungeon.slug)?.src })),
  };
  const foreverRaidDoors: Group = {
    kind: "art",
    title: { en: "Level 60 raids", ru: "Рейды 60-го уровня" },
    picks: foreverRaids.map(raid => ({ href: `/wow/forever/raids/${raid.id}`, label: { en: raid.name, ru: instanceName(raid.name, "ru") }, image: instanceArt(raid.id)?.src })),
  };
  return {
    classes, mythic: dungeons, raids, meta: tierLists, tools: professions, library: collections,
    "mists-classes": mistsRoster,
    "forever-classes": foreverRoster, "forever-dungeons": foreverDungeons, "forever-raids": foreverRaidDoors,
  };
}

/** Realms whose picks stand in alphabetical order. */
const ALPHABETICAL = new Set(["classes", "mists-classes"]);

/**
 * Built on the server (root document) in the page's language and handed to the bar as props, so the
 * dungeon, raid, class and profession tables never enter the client bundle and the other language's
 * names never ride along with a page. Sorted here too: a localeCompare in the bar started the
 * browser's collation data on every page.
 */
export function navigationPicks(lang: Lang): NavigationPicks {
  return Object.fromEntries(Object.entries(groups()).map(([realm, { kind, title, picks }]) => {
    const named = picks.map((pick) => ({ ...pick, label: pick.label[lang] }));
    if (ALPHABETICAL.has(realm)) named.sort((a, b) => a.label.localeCompare(b.label, lang));
    return [realm, { kind, title: title[lang], picks: named }];
  }));
}
