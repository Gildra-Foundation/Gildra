import { localGameIcon } from "./gameIcon";

/**
 * Центральный резолвер игровых ассетов.
 * Единственная точка правды для маппинга «спек/класс → официальная иконка»
 * (локальные копии иконок Wowhead CDN в public/assets/).
 */

export const SPEC_ICONS: Record<string, string> = {
  "Frost Death Knight": "frost-dk",
  "Unholy Death Knight": "unholy-dk",
  "Arcane Mage": "arcane-mage",
  "Frost Mage": "frost-mage",
  "Fire Mage": "fire-mage",
  "Augmentation Evoker": "aug-evoker",
  "Devastation Evoker": "dev-evoker",
  "Retribution Paladin": "ret-paladin",
  "Outlaw Rogue": "outlaw-rogue",
  "Assassination Rogue": "assa-rogue",
  "Subtlety Rogue": "sub-rogue",
  "Balance Druid": "balance-druid",
  "Shadow Priest": "shadow-priest",
  "Marksmanship Hunter": "mm-hunter",
  "Beast Mastery Hunter": "bm-hunter",
  "Elemental Shaman": "ele-shaman",
  "Restoration Shaman": "resto-shaman",
  "Enhancement Shaman": "enh-shaman",
  "Affliction Warlock": "aff-lock",
  "Demonology Warlock": "demo-lock",
  "Destruction Warlock": "destro-lock",
  "Windwalker Monk": "ww-monk",
  "Fury Warrior": "fury-warrior",
  "Arms Warrior": "arms-warrior",
  "Havoc Demon Hunter": "havoc-dh",
  "Devourer Demon Hunter": "devourer-dh",
  "Survival Hunter": "survival-hunter",
  "Feral Druid": "feral-druid",
  "Holy Paladin": "holy-paladin",
  "Holy Priest": "holy-priest",
  "Preservation Evoker": "preservation-evoker",
  "Mistweaver Monk": "mistweaver-monk",
  "Restoration Druid": "restoration-druid",
  "Discipline Priest": "discipline-priest",
  "Blood Death Knight": "blood-dk",
  "Vengeance Demon Hunter": "vengeance-dh",
  "Guardian Druid": "guardian-druid",
  "Brewmaster Monk": "brewmaster-monk",
  "Protection Paladin": "prot-paladin",
  "Protection Warrior": "prot-warrior",
};

export const CLASS_ICONS: Record<string, string> = {
  dk: "deathknight",
  mage: "mage",
  evoker: "evoker",
  pal: "paladin",
  rogue: "rogue",
  druid: "druid",
  priest: "priest",
  hunter: "hunter",
  shaman: "shaman",
  lock: "warlock",
  monk: "monk",
  war: "warrior",
  dh: "demonhunter",
};

export const SPEC_SLUG_ICONS: Record<string, string> = {
  "death-knight:blood": "blood-dk", "death-knight:frost": "frost-dk", "death-knight:unholy": "unholy-dk",
  "demon-hunter:devourer": "devourer-dh", "demon-hunter:havoc": "havoc-dh", "demon-hunter:vengeance": "vengeance-dh",
  "druid:balance": "balance-druid", "druid:feral": "feral-druid", "druid:guardian": "guardian-druid", "druid:restoration": "restoration-druid",
  "evoker:augmentation": "aug-evoker", "evoker:devastation": "dev-evoker", "evoker:preservation": "preservation-evoker",
  "hunter:beast-mastery": "bm-hunter", "hunter:marksmanship": "mm-hunter", "hunter:survival": "survival-hunter",
  "mage:arcane": "arcane-mage", "mage:fire": "fire-mage", "mage:frost": "frost-mage",
  "monk:brewmaster": "brewmaster-monk", "monk:mistweaver": "mistweaver-monk", "monk:windwalker": "ww-monk",
  "paladin:holy": "holy-paladin", "paladin:protection": "prot-paladin", "paladin:retribution": "ret-paladin",
  "priest:discipline": "discipline-priest", "priest:holy": "holy-priest", "priest:shadow": "shadow-priest",
  "rogue:assassination": "assa-rogue", "rogue:combat": "outlaw-rogue", "rogue:outlaw": "outlaw-rogue", "rogue:subtlety": "sub-rogue",
  "shaman:elemental": "ele-shaman", "shaman:enhancement": "enh-shaman", "shaman:restoration": "resto-shaman",
  "warlock:affliction": "aff-lock", "warlock:demonology": "demo-lock", "warlock:destruction": "destro-lock",
  "warrior:arms": "arms-warrior", "warrior:fury": "fury-warrior", "warrior:protection": "prot-warrior",
};

/**
 * Local copies of the official in-game spell icons used by interactive WoW
 * tools. Keeping the mapping here prevents page components from coupling to a
 * CDN path or inventing visual substitutes when the catalog is unavailable.
 */
export const ABILITY_ICONS: Record<string, string> = {
  "bloodthirst": "/assets/abilities/bloodthirst.jpg",
  "bloodbath": "/assets/abilities/bloodthirst.jpg",
  "raging-blow": "/assets/abilities/raging-blow.jpg",
  "crushing-blow": "/assets/abilities/raging-blow.jpg",
  "rampage": "/assets/abilities/rampage.jpg",
  "execute": "/assets/abilities/execute.jpg",
  "odyns-fury": "/assets/abilities/odyns-fury.jpg",
  "whirlwind": "/assets/abilities/whirlwind.jpg",
  "recklessness": "/assets/abilities/recklessness.jpg",
  "heroic-leap": "/assets/abilities/heroic-leap.jpg",
  "avatar": "/assets/abilities/avatar.jpg",
  "bladestorm": "/assets/abilities/bladestorm.jpg",
  "bloodlust": "/assets/abilities/bloodlust.jpg",
};

/** Official JournalInstance.ButtonSmallFileDataID images from client 12.1.5.
 * Source identities, archive ranges and lossless conversion hashes accompany
 * the local files in /assets/wow/instances/provenance.json. */
export const JOURNAL_INSTANCE_ICONS: Record<string, string> = {
  "windrunner-spire": "/assets/wow/instances/windrunner-spire.webp",
  "magisters-terrace": "/assets/wow/instances/magisters-terrace.webp",
  "murder-row": "/assets/wow/instances/murder-row.webp",
  "the-blinding-vale": "/assets/wow/instances/the-blinding-vale.webp",
  "maisara-caverns": "/assets/wow/instances/maisara-caverns.webp",
  "den-of-nalorakk": "/assets/wow/instances/den-of-nalorakk.webp",
  "voidscar-arena": "/assets/wow/instances/voidscar-arena.webp",
  "nexus-point-xenas": "/assets/wow/instances/nexus-point-xenas.webp",
  "venomous-abyss": "/assets/wow/instances/venomous-abyss.webp",
};

export function journalInstanceIcon(slug: string): string | null {
  return Object.hasOwn(JOURNAL_INSTANCE_ICONS, slug) ? JOURNAL_INSTANCE_ICONS[slug] : null;
}

/**
 * Spec icon by the stable class/spec slug pair ("death-knight" + "frost"; a class-suffixed
 * "frost-death-knight" also resolves). The English display name is only a fallback for callers
 * without slugs: localized names (RU pages) never match the name keys.
 */
export function specIcon(name: string, classSlug?: string, specSlug?: string): string | null {
  const spec = classSlug && specSlug?.endsWith(`-${classSlug}`) ? specSlug.slice(0, -classSlug.length - 1) : specSlug;
  const a = (classSlug && spec ? SPEC_SLUG_ICONS[`${classSlug}:${spec}`] : undefined) ?? SPEC_ICONS[name];
  return a ? `/assets/specs/${a}.jpg` : null;
}

export function classIcon(key: string): string | null {
  const c = CLASS_ICONS[key];
  return c ? `/assets/classes/${c}.jpg` : null;
}

export function abilityIcon(slug: string): string | null {
  return ABILITY_ICONS[slug] ?? null;
}

type AbilityIconCandidate = { id: string; name: string; spellId?: number; iconUrl?: string };
type TalentIconSource = {
  trees: Record<string, { nodes: Array<{ choices: Array<{ name: string; spellId?: number; iconUrl?: string; iconFallback?: boolean }> }> }>;
};

const normalizedAbilityName = (value: string) => value
  .normalize("NFKD")
  .replace(/[’']/g, "")
  .replace(/[^a-zA-Z0-9]+/g, "-")
  .replace(/^-|-$/g, "")
  .toLowerCase();

/** Resolve an action icon from the live talent catalog, preferring spell IDs over names. */
export function talentAbilityIcon(ability: AbilityIconCandidate, talentData?: TalentIconSource | null): string | null {
  if (!talentData) return null;
  const choices = Object.values(talentData.trees).flatMap((tree) => tree.nodes.flatMap((node) => node.choices));
  const bySpell = ability.spellId ? choices.find((choice) => choice.spellId === ability.spellId && choice.iconUrl && !choice.iconFallback) : undefined;
  if (bySpell?.iconUrl) return bySpell.iconUrl;
  const keys = new Set([normalizedAbilityName(ability.id), normalizedAbilityName(ability.name)]);
  return choices.find((choice) => keys.has(normalizedAbilityName(choice.name)) && choice.iconUrl && !choice.iconFallback)?.iconUrl ?? null;
}

/** Game interface textures used as small decorations of the home page: role icons, chapter marks,
 * a flourish (provenance: /assets/wow/ui/home/SOURCE.md). */
export const WOW_UI_TEXTURES = {
  roles: { tank: "/assets/wow/ui/home/role-tank.webp", healer: "/assets/wow/ui/home/role-healer.webp", dps: "/assets/wow/ui/home/role-dps.webp" },
  marks: {
    mythic: "/assets/wow/ui/home/mark-mythic.webp",
    raids: "/assets/wow/ui/home/mark-raids.webp",
    hero: "/assets/wow/ui/home/mark-classes.webp",
    economy: "/assets/wow/ui/home/mark-economy.webp",
    world: "/assets/wow/ui/home/mark-world.webp",
  },
  flourish: "/assets/wow/ui/home/break.webp",
} as const;

/** Chapter marks of the Forever hub: the home page marks where the subject is the same, the game's
 * dungeon portal, anvil and book otherwise (provenance: /assets/wow/ui/forever/hub/SOURCE.md). */
export const FOREVER_UI_TEXTURES = {
  marks: {
    dungeons: "/assets/wow/ui/forever/hub/mark-dungeons.webp",
    classes: WOW_UI_TEXTURES.marks.hero,
    raids: WOW_UI_TEXTURES.marks.raids,
    crafts: "/assets/wow/ui/forever/hub/mark-crafts.webp",
    library: "/assets/wow/ui/forever/hub/mark-library.webp",
  },
  flourish: WOW_UI_TEXTURES.flourish,
  /** Signs of the library's record types: game icons (provenance: /assets/wow/ui/forever/library/SOURCE.md). */
  types: {
    item: "/assets/wow/ui/forever/library/type-item.webp",
    spell: "/assets/wow/ui/forever/library/type-spell.webp",
    npc: "/assets/wow/ui/forever/library/type-npc.webp",
    quest: "/assets/wow/ui/forever/library/type-quest.webp",
    recipe: "/assets/wow/ui/forever/library/type-recipe.webp",
  },
} as const;

/** The game's own painting of a Forever talent tree, by class and tree slug ("druid", "feral-combat"); provenance: /assets/wow/ui/forever/trees/SOURCE.md. */
export const foreverTreeArt = (classSlug: string, treeSlug: string) => `/assets/wow/ui/forever/trees/${classSlug}-${treeSlug}.webp`;

/** Emblems of the game versions in the top strip, cut from the client's shop
 * product logos (provenance: /assets/wow/versions/SOURCE.md). */
export const WOW_VERSION_EMBLEMS = {
  retail: "/assets/wow/versions/retail.png",
  forever: "/assets/wow/versions/forever.png",
  mists: "/assets/wow/versions/mists.png",
} as const;

/** Game file names: letters, digits, "_" and, for a few currencies ("pvpcurrency-conquest-horde"), "-". */
const ICON_NAME = /^[a-z0-9_-]+$/;
/** Retail and the Classic editions ("wow", "wow_classic_era"); Genshin and League records name no game file. */
const WOW_PRODUCT = /^wow(?:_[a-z0-9]+)*$/;

/**
 * The official 56 px icon of a game file name ("inv_misc_gem_01", or a file id
 * such as "132940") on Blizzard's render host; undefined for anything else, so
 * a bad name never becomes a URL.
 */
export function wowIconUrl(iconName: unknown): string | undefined {
  if (typeof iconName !== "string") return undefined;
  const name = iconName.trim().toLowerCase();
  return ICON_NAME.test(name) ? localGameIcon(`https://render.worldofwarcraft.com/eu/icons/56/${name}.jpg`) : undefined;
}

export function isWowProduct(product: unknown): boolean {
  return typeof product === "string" && WOW_PRODUCT.test(product);
}

/** What the icon fallback reads of a catalog record (GameEntitySummary, GameEntity). */
export type CatalogIconSource = { iconUrl?: string | null; iconName?: string | null; product?: string | null };

/**
 * Icon of a catalog record: its cached URL, else the official file of its icon
 * name. The catalog names the icon of every record but serves a URL only while
 * its cached copy is fresh. World of Warcraft records only; `product` is the
 * edition of the list or page for records that do not carry their own (the
 * related records of a relationship).
 */
export function catalogIconUrl(record: CatalogIconSource, product?: string | null): string | undefined {
  if (record.iconUrl) return record.iconUrl;
  return isWowProduct(record.product || product) ? wowIconUrl(record.iconName) : undefined;
}

/** The record with `iconUrl` filled by `catalogIconUrl`; the same object when nothing changes. */
export function withCatalogIcon<T extends CatalogIconSource>(record: T, product?: string | null): T {
  const iconUrl = catalogIconUrl(record, product);
  return iconUrl && iconUrl !== record.iconUrl ? { ...record, iconUrl } : record;
}

/** Classic playable races use ChrModel pairs 1–16, male then female. */
export function foreverRacePortrait(modelId: number) {
  return `/assets/wow/ui/forever/characters/${modelId}.webp`;
}

export const foreverFuryIcons: Readonly<Record<string,string>> = {
  bloodrage: "/assets/wow/ui/forever/rotation/bloodrage.webp",
  "heroic-strike": "/assets/wow/ui/forever/rotation/heroic-strike.webp",
  execute: "/assets/wow/ui/forever/rotation/execute.webp",
  "death-wish": "/images/wow/forever/abilities/spell_shadow_deathpact.jpg",
  bloodthirst: "/images/wow/forever/abilities/spell_nature_bloodlust.jpg",
  whirlwind: "/images/wow/forever/abilities/ability_whirlwind.jpg",
  cleave: "/images/wow/forever/abilities/ability_warrior_cleave.jpg",
  "sunder-armor": "/images/wow/forever/abilities/ability_warrior_sunder.jpg",
};
