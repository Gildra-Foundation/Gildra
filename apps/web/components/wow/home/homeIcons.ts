import type { AtlasIconComponent } from "@gildra/atlas-ui/icons/AtlasIcon";
import { KeystoneIcon, RouteIcon, StackIcon, TimerIcon } from "@gildra/atlas-ui/icons/game";
import {
  ArticlesIcon, AuctionIcon, CharactersIcon, ClassesIcon, CompsIcon, LairsIcon, LeaderboardIcon, LibraryIcon, MetaIcon,
  MythicPlusIcon, ProfessionsIcon, QuestsIcon, RaidsIcon, TierListIcon, TransmogIcon, WorldMapIcon,
} from "@gildra/atlas-ui/icons/sections";

/** The sign of each page in the tools grid. */
export const homeIcons: Record<string, AtlasIconComponent> = {
  "/wow/mythic-plus": MythicPlusIcon, "/wow/raids": RaidsIcon, "/wow/classes": ClassesIcon, "/tier-lists": TierListIcon,
  "/wow/mythic-plus/meta": MetaIcon, "/wow/mythic-plus/comps": CompsIcon, "/wow/auction": AuctionIcon, "/wow/professions": ProfessionsIcon,
  "/library": LibraryIcon, "/wow/map": WorldMapIcon, "/wow/transmog": TransmogIcon, "/wow/lairs": LairsIcon,
  "/wow/mythic-plus/routes": RouteIcon, "/wow/mythic-plus/leaderboard": LeaderboardIcon, "/wow/mythic-plus/stats": KeystoneIcon,
  "/wow/midnight/season-2": TimerIcon, "/wow/raids/composition": StackIcon, "/wow/stories": QuestsIcon, "/articles": ArticlesIcon,
  "/wow/characters": CharactersIcon,
};
