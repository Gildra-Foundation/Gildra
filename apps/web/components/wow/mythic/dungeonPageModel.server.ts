import "server-only";
import { mythicLibraryLinks } from "@/lib/data/wow/mythicLibraryLinks.server";
import type { Lang } from "@/lib/i18n-paths";
import { libraryRecordPath } from "@/lib/library/recordPath";
import type { ReviewedEnemy } from "@/lib/data/wow/mythicCombat.types";
import { matchesFarmSpec } from "@/lib/wow/gearFarm/drops";
import type { DungeonCombatIntel } from "./dungeonCombatIntel.types";
import type { Cast, DungeonPageModel, LootSlot, Unit } from "./dungeonPage.types";
import { dungeonPageCopy } from "./dungeonPageCopy";
import { equipmentCompatibility } from "./lootCompatibility";
import { buildReviewedPull } from "./mdtPullIntel";
import { playerSpecs } from "./playerTools";
import { pullMapModel, pullPosition } from "./pullMapModel";

/** Inventory types of the game → the slot the loot filter offers. */
const lootSlots: Record<number, LootSlot> = {
  1: "HEAD", 2: "NECK", 3: "SHOULDER", 5: "CHEST", 6: "WAIST", 7: "LEGS", 8: "FEET", 9: "WRIST", 10: "HANDS", 11: "FINGER_1", 12: "TRINKET_1",
  13: "MAIN_HAND", 14: "OFF_HAND", 15: "MAIN_HAND", 16: "BACK", 17: "MAIN_HAND", 20: "CHEST", 23: "OFF_HAND", 26: "MAIN_HAND",
};

type LinkTable = Record<string, string[] | undefined>;
function libraryLink(locale: Lang, type: "spell" | "item" | "encounter", id: number) {
  const table: LinkTable = { spell: mythicLibraryLinks.spells, item: mythicLibraryLinks.items, encounter: mythicLibraryLinks.encounters }[type];
  const entry = table[id];
  return entry ? libraryRecordPath(locale, type, entry[0], locale === "ru" ? entry[2] : entry[1]) : undefined;
}

const percent = (value: number) => Math.round(value * 1000) / 10;

/** The page of any dungeon out of the same three sources: the MDT map, the combat review and the journal. */
export function dungeonPageModel(intel: DungeonCombatIntel, locale: Lang): DungeonPageModel {
  const { guide, reviewed, mdt } = intel;
  const copy = dungeonPageCopy[locale];
  const { authored, pulls } = pullMapModel(mdt);
  const enemies = reviewed?.enemies ?? [], journal = guide?.bosses ?? [];
  const bossOf = (npcId: number) => journal.find((boss) => boss.npc.includes(npcId));

  const unit = (enemy: ReviewedEnemy): Unit => {
    // The shared card builder picks the portrait: some NPCs use an icon or a rendered model.
    const card = reviewed && buildReviewedPull([{ npcId: enemy.npcId, name: enemy.name.en }], reviewed, locale).enemies[0];
    const casts = enemy.abilities.map((ability): Cast => {
      const response = ability.response[locale], fact = guide?.spells[ability.spellId]?.[locale];
      return {
        id: ability.spellId, name: ability.name[locale], action: ability.action, role: ability.role, response,
        ...(fact && fact !== response ? { fact } : {}),
        icon: ability.iconUrl ?? undefined, href: libraryLink(locale, "spell", ability.spellId),
      };
    });
    return { id: enemy.npcId, name: enemy.name[locale], portrait: card?.portraitUrl, displayId: card?.displayId, boss: bossOf(enemy.npcId)?.id, note: enemy.note?.[locale], casts };
  };
  const units = Object.fromEntries(enemies.map((enemy) => [enemy.npcId, unit(enemy)]));

  let sum = 0;
  const pages = pulls.map((members) => {
    // A pull across floors keeps the marker of the floor it starts on.
    const position = pullPosition(members, members[0].floor)!;
    const forces = members.reduce((total, node) => total + node.forces, 0);
    sum += forces;
    const counts = new Map<number, number>();
    for (const node of members) {
      units[node.npcId] ??= { id: node.npcId, name: node.name, casts: [] };
      counts.set(node.npcId, (counts.get(node.npcId) ?? 0) + 1);
    }
    return {
      x: Math.round(position.x * 100) / 100, y: Math.round(position.y * 100) / 100,
      boss: members.some((node) => (journal.length ? Boolean(bossOf(node.npcId)) : node.boss)),
      patrol: members.some((node) => guide?.patrol.includes(node.id)),
      forces: mdt.total > 0 ? percent(forces / mdt.total) : 0, total: mdt.total > 0 ? percent(sum / mdt.total) : 0,
      enemies: [...counts].map(([id, count]) => ({ unit: id, count })),
    };
  });
  const pullsOf = (npcId: number) => pages.flatMap((pull, index) => (pull.enemies.some((enemy) => enemy.unit === npcId) ? [index + 1] : []));

  const bosses = journal.map((boss) => ({
    id: boss.id, name: boss.name[locale], href: libraryLink(locale, "encounter", boss.id),
    units: boss.npc.filter((id) => units[id]), pull: boss.npc.flatMap(pullsOf)[0],
  }));
  // Spawned copies of an enemy have their own NPC ID but the same name and abilities: one row for all of them.
  const same = Map.groupBy(Object.values(units).filter((entry) => !entry.boss), (entry) => [entry.name, ...entry.casts.map((cast) => `${cast.name}:${cast.action}`)].join("|"));
  const rows = [...same.values()].map((copies) => {
    const entry = copies.find(({ id }) => pullsOf(id).length) ?? copies[0], stats = guide?.units[entry.id];
    return {
      unit: entry.id, also: copies.flatMap(({ id }) => (id === entry.id ? [] : [id])),
      pulls: [...new Set(copies.flatMap(({ id }) => pullsOf(id)))].sort((a, b) => a - b), level: stats?.level || undefined, health: stats?.health || undefined,
      control: (stats?.cc ?? []).map((name) => copy.control[name] ?? name),
    };
  }).sort((a, b) => (a.pulls[0] ?? Infinity) - (b.pulls[0] ?? Infinity) || units[a.unit].name.localeCompare(units[b.unit].name, locale));

  const loot = (guide?.loot ?? []).map((item) => {
    const slot = lootSlots[item.slot];
    return {
      id: item.id, name: item.name[locale], href: libraryLink(locale, "item", item.id), boss: item.boss, slot,
      stats: [...new Set(item.stats.flatMap((stat) => (stat.alloc > 0 && copy.stats[stat.id] ? [copy.stats[stat.id]] : [])))],
      specs: playerSpecs.filter((spec) => matchesFarmSpec(spec.id, item) && !equipmentCompatibility({
        classId: spec.classId, specId: spec.id, itemClassId: item.kind, itemSubclassId: item.sub, inventoryType: item.slot, slotType: slot,
      })).map((spec) => spec.id),
    };
  });

  const bloodlust = mdt.route.notes.map((note) => note[locale]).find((note) => note.startsWith(copy.bloodlust + ":"))?.slice(copy.bloodlust.length + 1).trim();
  return { mapImage: mdt.image, ordered: authored, pulls: pages, units, bosses, enemies: rows, loot, bloodlust, forces: mdt.total, routeUrl: mdt.route.url };
}
