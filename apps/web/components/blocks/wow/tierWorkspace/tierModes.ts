/** The address of each tier-list mode: Mythic+ is /tier-lists, the raids /tier-lists/raid, the arena
 *  /tier-lists/arena (3v3) and /tier-lists/arena/<bracket>. Shared by the routes (title, description,
 *  canonical), the sitemap and the client workspace (it moves the address when the mode changes). */
import type { Lang } from "@/lib/i18n-paths";
import { PVP_BRACKETS, type PvpBracket, type TierMode } from "./tierSourceKeys";

/** The bracket part of an arena address; 3v3 is the arena page itself. */
const BRACKET_SLUGS: Record<PvpBracket, string> = { "3v3": "", "2v2": "2v2", shuffle: "solo-shuffle", blitz: "blitz", rbg: "rbg" };

/** Bracket of an address part (`solo-shuffle` → shuffle); 3v3 has no part of its own. */
export function bracketOfSlug(slug: string): PvpBracket | null {
  return PVP_BRACKETS.find((bracket) => BRACKET_SLUGS[bracket] === slug && slug !== "") ?? null;
}

/** Brackets with an address of their own (the arena page is 3v3). */
export const ARENA_BRACKET_SLUGS = PVP_BRACKETS.map((bracket) => BRACKET_SLUGS[bracket]).filter(Boolean);

/** Language-less path of a mode (and arena bracket). */
export function tierModePath(mode: TierMode, bracket: PvpBracket = "3v3") {
  if (mode === "raid") return "/tier-lists/raid";
  if (mode === "pvp") return BRACKET_SLUGS[bracket] ? `/tier-lists/arena/${BRACKET_SLUGS[bracket]}` : "/tier-lists/arena";
  return "/tier-lists";
}

/** Every mode address, for the sitemap. */
export const tierModePaths = (): string[] => [
  tierModePath("mythic_plus"),
  tierModePath("raid"),
  ...PVP_BRACKETS.map((bracket) => tierModePath("pvp", bracket)),
];

const bracketNames: Record<PvpBracket, string> = { "3v3": "3v3", "2v2": "2v2", shuffle: "Solo Shuffle", blitz: "Blitz", rbg: "RBG" };

/** The mode an address names, with or without the /ru prefix; null for any other page. */
export function tierModeOfPath(pathname: string | null): { mode: TierMode; bracket: PvpBracket } | null {
  const path = (pathname ?? "").replace(/^\/ru(?=\/)/, "").replace(/\/$/, "");
  if (path === tierModePath("mythic_plus")) return { mode: "mythic_plus", bracket: "3v3" };
  if (path === tierModePath("raid")) return { mode: "raid", bracket: "3v3" };
  const bracket = PVP_BRACKETS.find((value) => tierModePath("pvp", value) === path);
  return bracket ? { mode: "pvp", bracket } : null;
}

/** The heading of a mode's page. */
export function tierModeHeading(lang: Lang, mode: TierMode, bracket: PvpBracket = "3v3"): string {
  const name = bracketNames[bracket];
  const pvp = bracket === "rbg" || bracket === "blitz";
  if (lang === "ru") return mode === "raid" ? "Тир-лист рейдов" : mode === "pvp" ? `Тир-лист ${pvp ? "PvP" : "арены"} ${name}` : "Тир-лист Mythic+";
  return mode === "raid" ? "Raid tier list" : mode === "pvp" ? `${name} ${pvp ? "PvP" : "arena"} tier list` : "Mythic+ tier list";
}

/** Id of the page's h1: the workspace renames it together with the address when the mode changes. */
export const TIER_HEADING_ID = "tier-list-heading";

/** The one heading of a mode's page. */
export function tierModeHeading(lang: Lang, mode: TierMode, bracket: PvpBracket = "3v3") {
  const battleground = bracket === "rbg" || bracket === "blitz";
  if (lang === "ru") return mode === "raid" ? "Тир-лист рейдов" : mode === "pvp" ? `Тир-лист ${battleground ? "PvP" : "арены"} ${bracketNames[bracket]}` : "Тир-лист Mythic+";
  return mode === "raid" ? "Raid tier list" : mode === "pvp" ? `${bracketNames[bracket]} ${battleground ? "PvP" : "arena"} tier list` : "Mythic+ tier list";
}

/** Title and description of a mode's page. */
export function tierModeMeta(lang: Lang, mode: TierMode, bracket: PvpBracket = "3v3"): { title: string; description: string } {
  const name = bracketNames[bracket];
  if (lang === "ru") {
    if (mode === "raid") return {
      title: "Тир-лист рейдов Midnight: лучшие специализации — WowArcana",
      description: "Тир-лист специализаций для рейдов Midnight: танки, лекари и бойцы по сложностям и боссам, сводный тир WowArcana и списки ведущих источников.",
    };
    if (mode === "pvp") return {
      title: `Тир-лист ${bracket === "rbg" || bracket === "blitz" ? "PvP" : "арены"} ${name}: лучшие специализации — WowArcana`,
      description: `Тир-лист специализаций для ${bracket === "rbg" ? "рейтинговых полей боя (RBG)" : bracket === "blitz" ? "рейтингового режима Blitz" : `рейтинговой арены ${name}`} по рейтинговой таблице Blizzard: популярность в топе, рейтинг и доля побед по регионам EU и US.`,
    };
    return {
      title: "Тир-лист Mythic+ Midnight: лучшие специализации — WowArcana",
      description: "Тир-лист Mythic+ WoW Midnight: лучшие танки, лекари и бойцы сезона, сводный тир WowArcana рядом со списками ведущих источников, отдельно рейды и арена.",
    };
  }
  if (mode === "raid") return {
    title: "Midnight Raid Tier List: Best Specs — WowArcana",
    description: "Specialization tier list for Midnight raids: tanks, healers and damage dealers by difficulty and boss, with WowArcana's overall tier and the leading sources' lists.",
  };
  if (mode === "pvp") return {
    title: `${name} ${bracket === "rbg" || bracket === "blitz" ? "PvP" : "Arena"} Tier List: Best Specs — WowArcana`,
    description: `Specialization tier list for ${bracket === "rbg" ? "rated battlegrounds (RBG)" : bracket === "blitz" ? "Battleground Blitz" : `${name} rated arena`} from the Blizzard PvP ladder: share of the top players, rating and win rate in EU and US.`,
  };
  return {
    title: "Mythic+ Tier List: Best Specs in Midnight — WowArcana",
    description: "Mythic+ tier list for WoW Midnight: the best tanks, healers and damage specs of the season, WowArcana's overall tier next to the leading sources' lists.",
  };
}

/** What an old `?activity=…&bracket=…` address asked for (each part null when it names none). */
export function legacyTierMode(search: Record<string, string | string[] | undefined>): { mode: TierMode | null; bracket: PvpBracket | null } {
  const one = (key: string) => { const value = search[key]; return Array.isArray(value) ? value[0] : value; };
  const activity = one("activity") ?? one("mode");
  const mode: TierMode | null = activity === "raid" ? "raid" : activity === "pvp" || activity === "arena" ? "pvp" : activity === "mythic_plus" ? "mythic_plus" : null;
  const raw = one("bracket");
  const bracket = (PVP_BRACKETS as readonly string[]).includes(raw ?? "") ? raw as PvpBracket : null;
  return { mode, bracket };
}

/** The query string left after the mode moved into the path. */
export function restOfQuery(search: Record<string, string | string[] | undefined>) {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(search)) {
    if (key === "activity" || key === "mode" || key === "bracket" || value === undefined) continue;
    for (const item of Array.isArray(value) ? value : [value]) query.append(key, item);
  }
  const text = query.toString();
  return text ? `?${text}` : "";
}
