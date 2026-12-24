export type Edition = "retail" | "forever";
export type Hero = {
  id: string;
  name: string;
  realm: string;
  className: string;
  classId?: number;
  level?: number;
  profile?: Record<string, unknown>;
};
/** The player of a WoWSims export; the caller names the fields it reads, nothing about them is checked. */
export function importedPlayer<T>(hero: Hero): T | undefined {
  const profile = hero.profile as { raid?: { parties?: { players?: T[] }[] }; player?: T } | undefined;
  return profile?.raid?.parties?.[0]?.players?.[0] ?? profile?.player;
}
const races = ["Dwarf", "Gnome", "Human", "NightElf", "Orc", "Tauren", "Troll", "Undead"];
/** Place of a race in WoWSims' own order (not Blizzard's): it exports the number from 1 or the name. -1: none. */
export function importedRace(race: unknown) {
  return typeof race === "number" ? race - 1 : races.indexOf(String(race).replace(/^Race/, ""));
}
type Bookmark = { href: string; title: string; hero: string };
export type Account = {
  edition: Edition;
  retail?: Hero;
  forever?: Hero;
  imports: Hero[];
  favorites: Bookmark[];
  builds: Bookmark[];
};

export const emptyAccount: Account = { edition: "retail", imports: [], favorites: [], builds: [] };

export function editionFor(path: string, preferred: Edition): Edition {
  const route = path.replace(/^\/ru(?=\/|$)/, "");
  if (route === "/account/forever" || route.startsWith("/account/forever/characters/")) return "forever";
  if (route === "/account/retail") return "retail";
  if (/^\/wow\/forever(?:\/|$)/.test(route)) return "forever";
  if (!route || route === "/" || route.startsWith("/wow/")) return "retail";
  return preferred;
}

export function safePage(path: string) {
  return /^\/(?:ru\/)?wow\/[\w%/-]+(?:\?build=[\w.%-]+)?(?:#[\w-]+)?$/.test(path)
    && !/(?:^|\/)\.\.|%2e/i.test(path);
}

function validHero(h: Hero) {
  return h && typeof h.name === "string" && typeof h.className === "string" &&
    typeof h.realm === "string" && typeof h.id === "string" && /^[\p{L}\p{M}\d%_-]+$/u.test(h.id) &&
    (h.level === undefined || Number.isInteger(h.level));
}

export function readAccount(value: unknown): Account {
  const a = value as Account;
  const links = (items: Bookmark[]) => Array.isArray(items) && items.every(i =>
    i && typeof i.title === "string" && typeof i.hero === "string" && typeof i.href === "string" && safePage(i.href));
  if (!a || !["retail","forever"].includes(a.edition) || !Array.isArray(a.imports) ||
      !a.imports.every(h => validHero(h) && h.profile && typeof h.profile === "object") ||
      (a.retail !== undefined && !validHero(a.retail)) || !links(a.favorites) || !links(a.builds)) throw Error("invalid");
  const forever = a.imports.find(h => h.id === a.forever?.id);
  return { ...a, forever };
}

// Keep a single copy of each export within the versioned workspace document.
export function serializeAccount(a: Account) {
  const payload = { ...a, forever: a.forever && { id: a.forever.id } };
  readAccount(payload);
  if (new TextEncoder().encode(JSON.stringify(payload)).length > 256 * 1024) throw Error("size");
  return payload;
}

export function importHero(profile: Record<string, unknown>, realm: string): Hero {
  const p = profile as { raid?: { parties?: { players?: unknown[] }[] }; player?: unknown };
  const player = (p.raid ? p.raid.parties?.[0]?.players?.[0] : p.player) as {
    name?: string; class?: string | number; level?: number; equipment?: { items?: unknown[] };
  };
  const name = typeof player?.name === "string" ? player.name.trim() : "";
  const classes: Record<number,string> = {1:"warrior",2:"paladin",3:"hunter",4:"rogue",5:"priest",7:"shaman",8:"mage",9:"warlock",11:"druid"};
  const className = classes[Number(player?.class)] ?? String(player?.class).replace(/^Class/, "").toLowerCase();
  if (!name || name.length > 48 || !realm.trim() || !Array.isArray(player?.equipment?.items) ||
      !/^(druid|hunter|mage|paladin|priest|rogue|shaman|warlock|warrior)$/.test(className)) throw Error("import");
  const id = "forever-" + Array.from(new TextEncoder().encode([realm.trim(),name].join(":").toLowerCase()))
    .map(byte => byte.toString(16).padStart(2,"0")).join("");
  return { id, name, realm: realm.trim(), className, profile, level: Number.isInteger(player.level) ? player.level : undefined };
}

export function accountPath(edition: Edition) {
  return edition === "forever" ? "/account/forever" : "/account/retail";
}
