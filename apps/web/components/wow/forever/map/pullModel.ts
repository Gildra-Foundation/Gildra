import { extraCopy } from "./extraCopy";
import type { Lang } from "@/lib/i18n-paths";
import { dungeonPulls, extraSkills, scarabWarning } from "./pullNotes";
import type { DungeonGuide } from "../dungeonGuides";
import { bossName } from "../encounterNames";
import { instanceName } from "../instanceLocalization";
import { unitImage, abilityImage } from "../dungeonMedia";
import { patrolSighting, startPoint } from "./encounterStarts";
import patrols from "./patrols.json";
import routes from "./routes.json";
import classic from "./classicGroups.json";

type Unit = { name: string; label: string; portrait: string; count: number; skills: {
  ability: string; icons: string[]; label: string; advice: string; roles: string[];
}[] };
type Point = { x: number; y: number; floor: number };
export type Stop = Point & {
  patrol?: string; routeAnchor?: boolean; encounter?: number; kind: "boss" | "classic" | "area"; units: Unit[]; notes: string[];
};
type Guide = Pick<DungeonGuide, "bosses" | "trash">;
const escorts: Record<string, string[]> = {
  "Tidemistress Ca’zass": ["2 × Strashaz Enchantress"],
  "Var’Taka": ["2 × Brinescale Priestess"],
  Shadetooth: ["2 × Thicket Hunter"],
  "Impaan the Imprisoner": ["3 × Swarming Imp"],
  Gilnid: ["Goblin Engineer"],
  "Edwin VanCleef": ["Defias Blackguards"],
  "Commander Springvale": ["Wailing Guardsman"],
  "Overlord Ramtusk": ["Razorfen Spearhides"],
  "Houndmaster Loksey": ["Scarlet Tracking Hounds"],
  Grimlok: ["Stonevault Geomancer", "Stonevault Brawler", "Jadespine Basilisk"],
  "General Drakkisath": ["Chromatic Elite Guards"],
};

// A guide note can belong to a room without implying a spawn at a particular pixel.
const approaches: Record<string, string[]> = {
  "The Baron": ["Skeletal Soldiers · Skeletal Mages"],
  Bjork: ["Ragged Ghoul · Ghoul"],
  "Atrexis the Grave Knight": ["3 × Kirin Tor Necromancer"],
  "Slavecrusher Grox": ["3 × Twilight Outrider"],
  "Ravasaur Hunters": ["Ravasaur Stalker", "Ravasaur Juvenile"],
  "Tidemistress Ca’zass": ["2 × Strashaz Enchantress"],
};

// Recorded locations for the lead enemy on the approach.
// Preserve the encounter anchor for boss navigation and route ordering.
const approachLocations: Record<string, Record<string, Point>> = {
  "kroldok-stronghold": {
    "Slavecrusher Grox": { floor: 1, x: 23.26, y: 70.77 },
  },
  "shapers-terrace": {
    "Ravasaur Hunters": { floor: 1, x: 43.38, y: 36.07 },
  },
  "alcaz-prison": {
    "Tidemistress Ca’zass": { floor: 1, x: 34.17, y: 69.64 },
  },
  "ruins-of-lordaeron": {
    "The Baron": { floor: 1, x: 63.83, y: 62.73 },
    Bjork: { floor: 1, x: 42.93, y: 41.02 },
  },
};

export function pullModel(slug: string, guide: Guide, lang: Lang) {
  const route = routes[slug as keyof typeof routes];
  const { maps, associations } = route;
  const notes = dungeonPulls[slug] ?? [];
  function unit(raw: string): Unit {
    const name = raw.replace(/^\d+ × /, "");
    const boss = guide.bosses.find(b => b.name === name);
    const enemy = guide.trash?.find(e => e.name === name);
    const skills = boss?.mechanics?.map(m => ({
      ability: m.name, icons: m.name.split(" · ").map((part, i) => (!i && m.icon) || abilityImage(part)),
      label: lang === "ru" && m.nameRu ? m.nameRu : instanceName(m.name, lang),
      advice: m.response[lang],
      roles: m.roles ?? (m.audience ? [({ Tank: "tank", Healer: "healer", Damage: "dps" } as Record<string, string>)[m.audience.en]].filter(Boolean) : []),
    })) ?? [];
    if (enemy) skills.push({ ability: enemy.ability, icons: enemy.ability.split(" · ").map(abilityImage), label: instanceName(enemy.ability, lang), advice: enemy.response[lang], roles: [] });
    for (const skill of extraSkills[name] ?? []) {
      skills.push({ ability: skill.name, icons: [skill.icon], label: instanceName(skill.name, lang), advice: skill[lang], roles: [] });
    }
    return { name, label: boss ? bossName(boss, lang) : instanceName(name, lang), portrait: boss?.portrait || enemy?.portrait || unitImage(name), count: Number(raw.match(/^(\d+) × /)?.[1] ?? 1), skills };
  }

  const stops: Stop[] = [];
  for (const point of associations) {
    const boss = guide.bosses[point.encounter - 1];
    const linked = notes.find(n => n.enemies.includes(boss.name));
    const { floor, x, y } = point;
    const before = approaches[boss.name];
    if (before) {
      const location = approachLocations[slug]?.[boss.name];
      const anchor = location?.floor === floor ? location : { floor, x, y };
      stops.push({ ...anchor, kind: "area", units: before.map(unit),
        notes: notes.filter(note => before.includes(note.enemies[0])).map(note => note[lang]) });
    }
    if (boss.name === "Durgen Dirgehammer") {
      const bridge = notes.find(note => note.enemies.includes("Dark Iron Looter"))!;
      stops.push({ floor, x: 50.9, y: 36, kind: "area", units: bridge.enemies.map(unit), notes: [bridge[lang]] });
    }
    const names = new Set([boss.name, ...(linked?.enemies ?? []), ...(escorts[boss.name] ?? [])]);
    // A shared escort can have separate instructions on the preceding step.
    const tip = linked ?? notes.find(n => !before?.includes(n.enemies[0]) && n.enemies.some(name => names.has(name)));
    const units = [...names].map(unit);
    if (boss.name === "Theka the Martyr") {
      // Scarabs are neutral, so they are not a separate pull.
      units[0].skills.push({ ability: scarabWarning[lang].label, icons: [unitImage("Scarab")], ...scarabWarning[lang], roles: [] });
    }
    const plan = tip && boss.name !== "Theka the Martyr" ? [tip[lang]] : (boss.preparation ?? []).map(p => p[lang]);
    if (boss.name === "Interrogator Vishas") {
      const escort = notes.find(n => n.enemies.includes("Scarlet Scryer"));
      if (escort) plan.push(extraCopy[lang].escort + " · " + escort.enemies.map(name => instanceName(name, lang)).join(" / ") + ". " + escort[lang]);
    }
    stops.push({ ...point, kind: "boss", units, notes: plan });
  }

  // Insert Classic references along the drawn path without reordering the guide's bosses.
  const paths = maps.map(map => map.lines.flatMap(line => line.split(" ").map(pair => {
    const [x, y] = pair.split(",").map(Number);
    return { x: x / map.width * 100, y: y / map.height * 100 };
  })));
  function progress(point: Point) {
    const path = paths[point.floor - 1];
    const distance = (p: typeof path[number]) => Math.hypot((p.x - point.x) * 1.5, p.y - point.y);
    return path.reduce((best, p, i) => distance(p) < distance(path[best]) ? i : best, 0);
  }
  const groups = classic[slug as keyof typeof classic] ?? [];
  for (const group of groups) {
    const { floor, x, y, enemies } = group;
    const spot = progress(group);
    const next = stops.findIndex(s => s.floor === floor && progress(s) > spot);
    const last = stops.map(s => s.floor).lastIndexOf(floor);
    const index = next >= 0 ? next : last >= 0 ? last + 1 : stops.filter(s => s.floor < floor).length;
    const tip = notes.find(n => n.enemies[0] === enemies[0] && (n.floor === undefined || n.floor === floor));
    stops.splice(index, 0, { floor, x, y, kind: "classic", units: enemies.map(unit), notes: tip ? [tip[lang]] : [] });
  }
  const pathsByLead: Record<string, { points: string }> | undefined = patrols[slug as keyof typeof patrols];
  for (const stop of stops) {
    // Route anchors determine ordering and approach packs. Only move the
    // boss once the pull numbers used by links and saved runs are stable.
    const start = startPoint(slug, stop) ?? patrolSighting(slug, stop);
    if (start) {
      stop.x = start.x;
      stop.y = start.y;
    }
    const key = [stop.floor, stop.x, stop.y, stop.units[0].name].join(":");
    const path = pathsByLead?.[key];
    if (path) stop.patrol = path.points;
  }
  // Keep unlocated enemies searchable without inventing a marker or changing saved pull numbers.
  const mapped = new Set(stops.flatMap(stop => stop.units.map(u => u.name)));
  const unplaced = (guide.trash ?? []).filter(e => !mapped.has(e.name)).map(e => unit(e.name));
  const otherBosses = guide.bosses.flatMap((boss, i) => {
    if (stops.some(stop => stop.encounter === i + 1)) return [];
    const plan = notes.filter(n => n.enemies.includes(boss.name)).map(n => n[lang]);
    return [{ unit: unit(boss.name), encounter: i + 1, plan }];
  });
  return { maps, stops, unplaced, otherBosses, credit: "credit" in route ? route.credit : undefined };
}
