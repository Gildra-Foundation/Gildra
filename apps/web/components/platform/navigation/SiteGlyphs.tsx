import type { AtlasIconComponent } from "@gildra/atlas-ui/icons/AtlasIcon";
import {
  AchievementsIcon, ArticlesIcon, AuctionIcon, CharactersIcon, ClassesIcon, CompsIcon, GearIcon, ItemsIcon, LairsIcon, LeaderboardIcon, LibraryIcon,
  MainHandSlotIcon, MetaIcon, MountsIcon, MythicPlusIcon, NewsIcon, PetsIcon, ProfessionsIcon, QuestsIcon, RaidsIcon, RotationIcon, SpellsIcon,
  TalentsIcon, TierListIcon, TransmogIcon, WorldMapIcon,
} from "@gildra/atlas-ui/icons/sections";
import { RouteIcon } from "@gildra/atlas-ui/icons/game";
import type { NavigationIcon } from "./navigationMap";
import type { NavigationPickGlyph } from "./navigationPicks";

/** The sign of a page or section: always next to its name. */
export type SiteGlyph = AtlasIconComponent;

export const pageGlyphs: Record<NavigationIcon, SiteGlyph> = {
  characters: CharactersIcon, classes: ClassesIcon, talents: TalentsIcon,
  atlas: MythicPlusIcon, guide: QuestsIcon, meta: MetaIcon, comps: CompsIcon, stats: AchievementsIcon, leaderboard: LeaderboardIcon, routes: RouteIcon,
  tiers: TierListIcon, map: WorldMapIcon, changes: RotationIcon, news: NewsIcon,
  journal: RaidsIcon, lairs: LairsIcon, raidComp: CompsIcon,
  auction: AuctionIcon, professions: ProfessionsIcon, transmog: TransmogIcon,
  library: LibraryIcon, stories: ArticlesIcon,
};

/** Signs of the menus' quick links without a game icon of their own. */
export const pickGlyphs: Record<NavigationPickGlyph, SiteGlyph> = {
  items: ItemsIcon, weapons: MainHandSlotIcon, armor: GearIcon, spells: SpellsIcon, mounts: MountsIcon, pets: PetsIcon,
};

/** Sections by realm id. */
export const realmGlyphs: Record<string, SiteGlyph> = {
  classes: ClassesIcon, mythic: MythicPlusIcon, raids: RaidsIcon, meta: TierListIcon, tools: AuctionIcon, library: LibraryIcon,
  articles: ArticlesIcon, chronicle: NewsIcon,
  "forever-classes": ClassesIcon, "forever-talent-calc": TalentsIcon, "forever-dungeons": MythicPlusIcon, "forever-raids": RaidsIcon,
  "forever-tier-lists": TierListIcon, "forever-professions": ProfessionsIcon, "forever-library": LibraryIcon,
};
