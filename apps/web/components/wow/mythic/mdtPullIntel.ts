import type { MdtNode } from "@/lib/data/wow/mythicReview.types";
import type { RouteAbility, RouteStop } from "@/lib/data/wow/mythic/rubyLifePoolsData";
import type { DungeonCombatIntel } from "./dungeonCombatIntel.types";

export type PullRole = "tank" | "healer" | "dps";
export type PullMechanic = { name: string; source: string; action: RouteAbility["action"]; role: PullRole | "all"; response?: string; npcId?: number; spellId?: number; iconUrl?: string; url?: string; guideUrl?: string };
export type PullIntel = {
  enemies: { name: string; count: number; displayId?: number; covered: boolean; npcId?: number; portraitUrl?: string; note?: string; url?: string }[];
  checkedAt?: string;
  patch?: string;
  sources?: string[];
  mechanics: PullMechanic[];
  roleNotes: Record<PullRole, string[]>;
  facts: DungeonCombatIntel["review"]["facts"];
  hasConflicts: boolean;
};

/** Names a route draft uses for its enemies and abilities, for a dungeon without a combat review. */
type DraftNames = {
  enemies?: Record<string, { media?: { npcId?: number; identityVerified?: boolean } }>;
  abilities?: Record<string, { source?: string }>;
};

const normalize = (value: string) => value.toLocaleLowerCase("en-US").replace(/[’‘]/g, "'").replace(/\s+/g, " ").trim();
const unique = (items: string[]) => [...new Set(items)];

function roleFor(ability: RouteAbility): PullMechanic["role"] {
  if (ability.target === "ArcanistVexis") return "tank";
  if (ability.target === "MysticHeals" || ability.action === "Диспел") return "healer";
  if (["ShadowNova", "Windborne", "Ironclad", "Все DPS"].includes(ability.target)) return "dps";
  return ["Кик", "Стоп", "Пурж", "Фокус"].includes(ability.action) ? "dps" : "all";
}

/** Match identities, never step numbers or coordinates: MDT and the draft have different pulls. */
export function buildMdtPullIntel(members: MdtNode[], stops: RouteStop[], intel: DungeonCombatIntel & DraftNames, locale: "ru" | "en" = "ru"): PullIntel {
  if (intel.reviewed) return buildReviewedPull(members, intel.reviewed, locale);
  const nodesByNpc = new Map(members.map(node => [node.npcId, node]));
  const aliases = new Map<string, string>(members.map(node => [normalize(node.name), node.name]));
  // Only an explicitly verified NPC identity can bridge a renamed source entity.
  for (const [name, value] of Object.entries(intel.enemies ?? {})) {
    if (value.media?.identityVerified && value.media.npcId && nodesByNpc.has(value.media.npcId)) {
      const member = nodesByNpc.get(value.media.npcId)!;
      aliases.set(normalize(name), member.name);
    }
  }
  const corrections = intel.review.corrections.map(item => normalize(item.en));
  const conflictedAbility = (name: string) => corrections.some(text => text.includes(normalize(name)));
  const matched = stops.filter(stop => stop.enemies.some(enemy => aliases.has(normalize(enemy.name))));
  const mechanics = new Map<string, PullMechanic>();
  const relatedAbilityNames = new Set<string>();
  let hasConflicts = false;
  for (const stop of matched) for (const ability of stop.abilities) {
    const source = ability.source ?? intel.abilities?.[ability.name]?.source;
    if (!source || !aliases.has(normalize(source))) continue;
    relatedAbilityNames.add(ability.name);
    if (conflictedAbility(ability.name)) { hasConflicts = true; continue; }
    const actualSource = aliases.get(normalize(source))!;
    mechanics.set(`${normalize(actualSource)}:${normalize(ability.name)}`, {
      name: ability.name, source: actualSource, action: ability.action, role: roleFor(ability),
    });
  }
  // Whole-step advice is safe to transfer only when every enemy of that step is in this pull.
  // Conflicted draft steps stay in the legacy editor; reviewed facts remain available below.
  const safeStops = matched.filter(stop => {
    if (!stop.enemies.length || !stop.enemies.every(enemy => aliases.has(normalize(enemy.name)))) return false;
    const conflict = stop.abilities.some(ability => conflictedAbility(ability.name)) || stop.enemies.some(enemy =>
      normalize(enemy.name).split(/[^a-z]+/).filter(word => word.length >= 6).some(word => corrections.some(text => text.includes(word))));
    if (conflict) hasConflicts = true;
    return !conflict;
  });
  const subjects = [...aliases.keys(), ...[...relatedAbilityNames].map(normalize)];
  const facts = intel.review.facts.filter(fact => subjects.some(name => normalize(fact.en).includes(name)));
  const counts = new Map<string, number>();
  for (const node of members) counts.set(node.name, (counts.get(node.name) ?? 0) + 1);
  return {
    enemies: [...counts].map(([name, count]) => ({ name, count, covered: matched.some(stop => stop.enemies.some(enemy => aliases.get(normalize(enemy.name)) === name)) })),
    mechanics: [...mechanics.values()],
    roleNotes: {
      tank: unique(safeStops.map(stop => stop.tank).filter(Boolean)),
      healer: unique(safeStops.map(stop => stop.healer).filter(Boolean)),
      dps: unique(safeStops.map(stop => stop.dps).filter(Boolean)),
    },
    facts, hasConflicts,
  };
}


// Rendered from the live viewer where upstream thumbnails omit equipment or use a different skin.
const viewerPortraits = new Set([
  107397, 108318, 146299, 76055, 83364, 83363, 85287, 85284, 83544, 85272,
  85274, 85677, 84140, 84112, 84163, 85125, 84133, 84271, 84272, 84688, 84024,
]);

function reviewedPortrait(displayId?: number | null, original?: string | null) {
  return displayId && viewerPortraits.has(displayId)
    ? `/assets/wow/mythic/briefings/viewer-${displayId}.png`
    : original ?? undefined;
}

// These encounter triggers use invisible meshes or unrelated stand-ins in MDT.
// Scope each exception to the reviewed pair so a new display can replace it.
const effectIcons: Partial<Record<number, readonly [display: number, icon: string]>> = {
  268358: [11686, "ability_hunter_snaketrap"], // Ritual Snake
  235520: [16956, "inv_axe_2h_earthendungeon_c_01"], // Legion Axe
  244696: [169, "ability_deathknight_frozencenter"], // Raging Squall
  251189: [169, "ability_mage_coldasice"], // Snow Orb Stalker
  253571: [141000, "inv_-misc_herb_marrowroot_leaf"], // Bloodthorn Roots
  255000: [169, "inv_ability_voidweaverpriest_entropicrift"], // Targeting Stalker
  255001: [169, "inv_everburningignition_blue"], // Gravitic Orb
  136256: [76137, "achievement_bg_xkills_avgraveyard"], // Coffin
  134388: [83574, "ability_hunter_snaketrap"], // A Knot of Snakes
  135445: [46710, "ability_thunderking_lightningwhip"], // Lightning Spire
  139108: [51418, "ability_thunderking_balllightning"], // Loose Spark
  139131: [46710, "ability_thunderking_lightningwhip"], // Polarized Spire
  240681: [169, "inv_nature_beam"], // Eye of Sethraliss
  263181: [55649, "inv_egg_03"], // Egg
  268364: [169, "inv_nullstone_shadow"], // Lifeforce
  268747: [169, "inv_nullstone_shadow"], // Lesser Lifeforce
};

/** The reviewed catalogue binds by NPC ID, including separate IDs with the same display name. */
export function buildReviewedPull(members: Pick<MdtNode, "npcId" | "name">[], catalogue: NonNullable<DungeonCombatIntel["reviewed"]>, locale: "ru" | "en"): PullIntel {
  const byNpc = new Map(catalogue.enemies.map(enemy => [enemy.npcId, enemy]));
  const counts = new Map<number, { name: string; count: number }>();
  for (const node of members) {
    const current = counts.get(node.npcId);
    counts.set(node.npcId, { name: node.name, count: (current?.count ?? 0) + 1 });
  }
  const actions = { interrupt: "Кик", stop: "Стоп", dispel: "Диспел", purge: "Пурж", focus: "Фокус", dodge: "Уклонение", defend: "Защита" } as const;
  const mechanics: PullMechanic[] = [];
  const enemies = [...counts].map(([npcId, { name, count }]) => {
    const entry = byNpc.get(npcId);
    const localizedName = entry?.name[locale] ?? name;
    if (entry) for (const ability of entry.abilities) mechanics.push({
      name: ability.name[locale], source: localizedName, action: actions[ability.action], role: ability.role,
      npcId, response: ability.response[locale], spellId: ability.spellId, iconUrl: ability.iconUrl ?? undefined,
      url: ability.url, guideUrl: ability.source,
    });
    const effect = effectIcons[npcId];
    const icon = effect && entry?.displayId === effect[0] ? effect[1] : undefined;
    return {
      name: localizedName, count, npcId, covered: Boolean(entry),
      displayId: icon ? undefined : entry?.displayId ?? undefined,
      portraitUrl: icon ? `/assets/wow/mythic/briefings/spell-${icon}.jpg` : reviewedPortrait(entry?.displayId, entry?.portraitUrl),
      note: entry?.note?.[locale], url: entry?.url,
    };
  });
  return {
    enemies, mechanics, roleNotes: { tank: [], healer: [], dps: [] }, facts: [], hasConflicts: false,
    ...(enemies.length > 0 && enemies.every(enemy => enemy.covered) ? { checkedAt: catalogue.checkedAt, patch: catalogue.patch, sources: catalogue.sources } : {}),
  };
}
