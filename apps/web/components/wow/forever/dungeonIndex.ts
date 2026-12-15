import intel from "./dungeonIntel.json";
import casts from "./dungeonCasts.json";
import type { Lang } from "@/lib/i18n-paths";
import supplement from "./instanceSupplement.json";
import itemNames from "./dungeonItemRu.json";
import equipment from "./dungeonEquipment.json";
import quests from "./dungeonEntry.json";
import type { DungeonGuide } from "./dungeonGuides";
import type { Stop } from "./map/pullModel";
import { searchText } from "./foreverFilters";
import { bossName } from "./encounterNames";
import { instanceName } from "./instanceLocalization";

// Keep the search payload compact. The full item records and models belong to the guide.
export type GuideHit = [name: string, alias: string, anchor: string];
export type ItemHit = [id: number, name: string, alias: string, source: string, label: string, slot: number, level: number];
export type GuideIndex = { route: [string,number][]; time: string; hits: GuideHit[]; items: ItemHit[] };

export function dungeonIndex(slug: string, lang: Lang, guide: Pick<DungeonGuide, "bosses" | "trash">, stops: Stop[]): GuideIndex {
  const hits: GuideHit[] = [];
  const seen = new Set<string>();
  function add(en: string, ru: string, anchor: string) {
    const identity = searchText(en) + "#" + anchor;
    if (!en || seen.has(identity)) return;
    seen.add(identity);
    hits.push([lang === "ru" ? ru : en, en === ru ? "" : lang === "ru" ? en : ru, anchor]);
  }
  function addMembers(group: string, anchor: string) {
    for (const person of intel[group as keyof typeof intel] ?? []) {
      if ("unitName" in person) add(person.unitName.en, person.unitName.ru, anchor);
    }
  }
  for (const enemy of guide.trash ?? []) {
    if (!stops.some(stop => stop.units.some(unit => unit.name === enemy.name))) {
      add(enemy.name, instanceName(enemy.name, "ru"), "unplaced");
    }
  }
  guide.bosses.forEach((boss, i) => {
    const target = "encounter-" + (i + 1);
    add(bossName(boss, "en"), bossName(boss, "ru"), target);
    addMembers(boss.name, target);
    if (boss.name === "Ravasaur Hunters") {
      for (const hunter of ["Izha'Rel", "Tor'Rel"]) add(hunter, instanceName(hunter, "ru"), target);
    }
    if (boss.name === "The Baron") add("The Butcher", "Мясник", target);
    if (boss.name === "Magmatus") add("Infurnus", "Инфурий", target);
    for (const event of casts[boss.name as keyof typeof casts]?.events ?? []) add(event.en, event.ru, target);
    for (const m of boss.mechanics ?? []) add(m.name, m.nameRu ?? instanceName(m.name, "ru"), target);
  });
  stops.forEach((stop, i) => {
    for (const unit of stop.units) {
      if (guide.bosses.some(b => b.name === unit.name)) continue;
      const target = "pull-" + (i + 1);
      addMembers(unit.name, target);
      add(unit.name, instanceName(unit.name, "ru"), target);
      for (const skill of unit.skills) add(skill.ability, instanceName(skill.ability, "ru"), target);
    }
  });
  for (const q of quests[slug as keyof typeof quests]?.quests ?? []) add(q.en, q.ru, "prepare");
  const names: Record<string, string> = itemNames;
  const rows: {id: number; boss: string; dropper?: Record<Lang, string>}[] = equipment[slug as keyof typeof equipment];
  const items = supplement[slug as keyof typeof supplement].loot.map((item): ItemHit => {
    const meta = rows.find(row => row.id === item.id && row.boss === item.boss);
    const ru = names[item.id] ?? item.name.ru;
    return [item.id, lang === "ru" ? ru : item.name.en, lang === "ru" ? item.name.en : ru,
      meta?.dropper?.en ?? item.boss, meta?.dropper?.[lang] ?? instanceName(item.boss, lang), item.slot, item.level];
  });
  const route = guide.bosses.map((boss, i): [string, number] =>
    [bossName(boss, lang), stops.findIndex(s => s.encounter === i + 1) + 1]);
  return { hits, items, route, time: quests[slug as keyof typeof quests].time };
}
