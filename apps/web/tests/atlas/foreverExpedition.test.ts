import { existsSync } from "node:fs";
import { historyOf, record, bestTime, duration } from "../../components/wow/shared/dungeons/dungeonHistory.ts";
import positions from "../../components/wow/forever/dungeonWorld.json";
import supplemental from "../../components/wow/forever/dungeonRates.json";
import approaches from "../../components/wow/forever/dungeonApproaches.json";
import stories from "../../components/wow/forever/dungeonStories.json";
import intel from "../../components/wow/forever/dungeonIntel.json";
import test from "node:test";
import assert from "node:assert/strict";
import { allDungeons } from "../../components/wow/forever/instanceFacts.ts";
import { dungeonGuides } from "../../components/wow/forever/dungeonGuides.ts";
import { hallBosses, hallTrash } from "../../components/wow/forever/hallOfThanes.ts";
import { pullModel } from "../../components/wow/forever/map/pullModel.ts";
import entries from "../../components/wow/forever/dungeonEntry.json";
import equipment from "../../components/wow/forever/dungeonEquipment.json";
import supplement from "../../components/wow/forever/instanceSupplement.json";
import names from "../../components/wow/forever/dungeonItemRu.json";
import vignettes from "../../components/wow/forever/dungeonVignettes.json";

for (const { slug } of allDungeons) {
  test(`${slug} shares route progress and has translated encounter and equipment data`, () => {
    const guide = slug === "hall-of-thanes" ? { bosses: hallBosses, trash: hallTrash, route: [] } : dungeonGuides[slug];
    const entry = entries[slug as keyof typeof entries];
    assert.match(entry.url, /^https:\/\/azeroth\.wiki\/forever\/map\//);
    assert.ok(entry.quests.length);
    const order = (lang: "en" | "ru") => {
      assert.ok(stories[slug as keyof typeof stories][lang]);
      const area = approaches[slug as keyof typeof approaches];
      assert.ok(area.zone[lang] && area.start[lang]);
      for (const value of [area.x, area.y, entry.x, entry.y]) assert.ok(+value >= 0 && +value <= 100);
      assert.ok(entry.intro[lang] && entry.quests.every(q => q[lang]));
      const { stops } = pullModel(slug, guide, lang);
      guide.bosses.forEach(boss => {
        const page = vignettes[boss.name as keyof typeof vignettes];
        assert.ok(page?.[lang], boss.name);
      });
      return stops.map(({ encounter, floor, x, y }) => [encounter, floor, x, y]);
    };
    assert.deepEqual(order("en"), order("ru"));
    const gear = equipment[slug as keyof typeof equipment];
    const loot = supplement[slug as keyof typeof supplement].loot;
    assert.deepEqual(gear.map(x => [x.id, x.boss]), loot.map(x => [x.id, x.boss]));
    for (const item of loot) assert.match(names[String(item.id) as keyof typeof names] ?? item.name.ru, /[а-яё]/i);
  });
}

test("creature spell variants are unique per record and localized in both languages", () => {
  for (const people of Object.values(intel)) {
    for (const person of people) {
      const ids = new Set<number>();
      for (const spell of person.skills) {
        assert.ok(!ids.has(spell.id), person.unit);
        ids.add(spell.id);
        assert.ok(spell.name.en && spell.name.ru);
        assert.ok([1, 2, 4, 8, 12, 16, 32, 64].includes(spell.schoolMask));
        assert.ok(spell.description?.en && /[А-Яа-яЁё]/u.test(spell.description.ru), String(spell.id));
      }
    }
  }
});

test("every world entrance is inside the visible continent crop", () => {
  assert.deepEqual(Object.keys(positions).sort(), allDungeons.map(d => d.slug).sort());
  for (const [continent, x, y] of Object.values(positions)) {
    assert.ok([12,13].includes(continent) && x > 25 && x < 75 && y > 0 && y < 100);
  }
});

test("clears survive reset, undo removes only the newest finish and legacy runs count once", () => {
  const prior = historyOf({ started: 100, finished: 70100, done: [0] });
  const result = record({ started: 80000, done: [], history: prior }, [0], 1, 142000);
  assert.equal(historyOf(result).length, 2);
  assert.equal(duration(bestTime(historyOf(result))), "1:02");
  assert.deepEqual(historyOf(record(result, [], 1, 144000)), prior);
  assert.deepEqual(historyOf({ done: [], history: historyOf(result) }), historyOf(result));
});

test("supplemental drop rates point to actual guide rows and valid creature sources", () => {
  for (const [slug, rates] of Object.entries(supplemental)) {
    const loot = supplement[slug as keyof typeof supplement].loot;
    for (const [key, rate] of Object.entries(rates)) {
      assert.ok(loot.some(row => row.boss + "/" + row.id === key), key);
      assert.ok(rate.percent > 0 && rate.percent <= 100);
      if ("source" in rate && rate.source === "neverff") {
        assert.ok("section" in rate && typeof rate.section === "number" && Number.isSafeInteger(rate.section) && rate.section > 0);
        assert.ok("trials" in rate && typeof rate.trials === "number" && Number.isSafeInteger(rate.trials) && rate.trials > 0);
        assert.ok("rare" in rate && typeof rate.rare === "boolean");
      }
      if ("source" in rate && rate.source === "foreverdb") {
        assert.match(rate.url, /^\d+-[a-z0-9-]+$/);
        assert.ok("seen" in rate && typeof rate.seen === "number" && rate.seen > 0);
        assert.ok("trials" in rate && typeof rate.trials === "number" && rate.trials >= rate.seen);
        assert.ok(Math.abs(rate.percent - rate.seen * 100 / rate.trials) < 0.000001);
      }
      assert.match(rate.url, /^[a-z0-9-]+$/);
    }
  }
});

import casts from "../../components/wow/forever/dungeonCasts.json";

test("recorded cast timings belong to named encounters and use local icons", () => {
  const names = new Set(Object.values(dungeonGuides).flatMap(g => g.bosses.map(b => b.name)));
  for (const [boss, group] of Object.entries(casts)) {
    assert.ok(names.has(boss), boss);
    assert.ok(group.fights > 0 && group.events.length > 0);
    if (group.source.startsWith("https://github.com/Karrz1/ForeverCore/")) {
      const blackmaw = group.source.includes("/blackmaw_hold/");
      assert.equal(group.fights, boss === "Impaan the Imprisoner" ? 2 : 1);
      if (blackmaw) assert.match(group.source, /classic_instance_blackmaw_hold\.cpp#L\d+-L\d+$/);
      else assert.ok(group.source.endsWith("classic_instance_shapers_terrace.cpp#L25-L61"));
      assert.ok(dungeonGuides[blackmaw ? "blackmaw-hold" : "shapers-terrace"].bosses.some(b => b.name === boss));
    } else assert.match(group.source, /^https:\/\/foreverdb\.net\/dungeon\/\d+-[a-z-]+$/);
    let at = 0;
    for (const event of group.events) {
      assert.ok(event.at >= at && (event.interval == null || event.interval > 0));
      at = event.at;
      assert.ok(event.en && event.ru && event.id > 0);
      assert.ok(existsSync("public/images/wow/forever/" + (event.icon.startsWith("icons/") ? event.icon : "abilities/" + event.icon)), event.icon);
    }
  }
});

test("Blackmaw opening records distinguish the burst from its aura and skip inferred timers", () => {
  const events = Object.values(casts).filter(g => g.source.includes("/blackmaw_hold/")).flatMap(g => g.events);
  assert.equal(events.length, 17);
  assert.deepEqual(casts["Elder Shaman Bloodmane"].events.map(e => [e.at, e.interval]), [[0, null], [11, null], [16, null]]);
  assert.deepEqual(casts["Varrox Bleakhoof"].events.map(e => e.id), [1246456, 1247087, 1246364, 9081]);
  assert.deepEqual(casts["Impaan the Imprisoner"].events.map(e => e.id), [1243312]);
  assert.equal(casts["Blackmaw Behemoth"].events.find(e => e.id === 1244951)?.at, 13);
  assert.equal(Object.hasOwn(casts, "Unbound Spirit"), false);
});

test("Terrace panels keep their colors and the hunter encounter uses both named raptors", () => {
  const guide = dungeonGuides["shapers-terrace"];
  const hunters = intel["Ravasaur Hunters"];
  assert.deepEqual(hunters.map(h => h.unit), ["Izha'Rel", "Tor'Rel"]);
  assert.deepEqual(hunters.flatMap(h => h.skills.map(s => s.id)), [15089, 6136, 1287756, 1287747]);
  assert.equal(intel.Nanaya[0].skills.length, 6);
  for (const lang of ["en", "ru"] as const) {
    const stops = pullModel("shapers-terrace", guide, lang).stops;
    for (const [boss, color] of Object.entries({ Cinder: /red|красных/, Snowtalon: /blue|синих/, Bolt: /yellow|жёлтых/, Vitrix: /green|зелёных/ })) {
      const stop = stops.find(s => s.units[0].name === boss);
      assert.match(stop?.notes.join(" ") ?? "", new RegExp("15 (" + color.source + ")"));
    }
    const pair = stops.find(s => s.units[0].name === "Ravasaur Hunters");
    assert.equal(pair?.units[0].skills.length, 4);
  }
});

test("Ruins and Drowned City records never inherit stats from same-name creatures elsewhere", () => {
  const ruins = [
    intel["Living Monstrosity"][0],
    intel["Broodwidow · Venom Lurker"][0],
    ...intel["Ragged Ghoul · Ghoul"],
  ];
  assert.deepEqual(ruins.map(p => p.url), ["living-monstrosity-250689", "broodwidow-250619", "ragged-ghoul-250622", "ghoul-250627"]);
  for (const p of ruins) {
    assert.equal(p.baseline, "ruins-of-lordaeron");
    assert.ok(parseInt(p.level) <= 17);
    assert.notEqual(p.armor, 4391);
    assert.notEqual(p.hp, "8,613–8,883");
  }
  const guardian = intel["Deathless Guardians"][0];
  assert.equal(guardian.url, "deathless-guardian-268478");
  assert.equal(guardian.baseline, "drowned-city");
  assert.ok(guardian.skills.some(s => s.id === 1283081));
});

import samples from "../../components/wow/forever/observedDrops.json";

test("measured dungeon samples have a named source and exact loot row", () => {
  for (const [slug, group] of Object.entries(samples)) {
    if (slug === "hyjal-summit") continue;
    const guide = supplement[slug as keyof typeof supplement];
    for (const [key, sample] of Object.entries(group)) {
      const [boss, item] = key.split("/");
      assert.ok(boss && guide.loot.some(r => r.boss === boss && r.id === Number(item)), key);
      assert.ok(sample.seen > 0 && sample.trials >= sample.seen);
      assert.ok(sample.source === "item=" + item || /^npc=\d+$/.test(sample.source));
      assert.ok(!(key in (supplemental[slug as keyof typeof supplemental] ?? {})));
    }
  }
});

test("every documented creature has a localized spell or shared effect", () => {
  for (const group of Object.values(intel)) {
    for (const creature of group) assert.ok(creature.skills.length > 0, creature.unit);
  }
  for (const ghoul of intel["Ragged Ghoul · Ghoul"]) {
    assert.deepEqual(ghoul.skills.map(s => s.id), [1604]);
  }
});

import collected from "../../components/wow/forever/collectorSamples.json";
import { collectorSample } from "../../components/wow/forever/collectorSamples.ts";

test("collector observations resolve to unique loot rows and stay scoped to the sampled enemy", () => {
  let total = 0;
  for (const [slug, group] of Object.entries(collected)) {
    const loot = supplement[slug as keyof typeof supplement].loot;
    for (const [key, sample] of Object.entries(group)) {
      const [boss, item] = key.split("/");
      assert.equal(loot.filter(r => r.boss === boss && r.id === Number(item)).length, 1, key);
      assert.ok(sample.npc > 0 && sample.seen > 0 && sample.seen <= sample.trials);
      assert.ok(!(key in (supplemental[slug as keyof typeof supplemental] ?? {})));
      assert.ok(!(key in (samples[slug as keyof typeof samples] ?? {})));
      assert.equal(collectorSample(slug, boss, Number(item))?.percent, 100 * sample.seen / sample.trials);
      total++;
    }
  }
  assert.equal(total, 114);
  const slayer = collectorSample("blackmaw-hold", "Trash mobs", 287036);
  assert.ok(slayer);
  assert.equal(collected["blackmaw-hold"]["Trash mobs/287036"].npc, 255347);
  assert.equal(lootFrequency(slayer, "en"), "1 / 10");
  assert.equal(lootFrequency(slayer, "ru"), "1 / 10");
  assert.match(slayer.member?.en ?? "", /Legashi Slayer/);
  assert.match(slayer.member?.ru ?? "", /душегуб из племени Легаши/);
  assert.equal(collectorSample("blackmaw-hold", "Legashi Ritualist", 287036), undefined);
  const hammer = collectorSample("wailing-caverns", "Druid of the Fang", 3198);
  assert.ok(hammer);
  assert.equal(lootFrequency(hammer, "en"), "1 / 9");
  assert.equal(lootFrequency(hammer, "ru"), "1 / 9");
  assert.match(hammer.href, /foreverfraddons.*0599753/);
  assert.equal(collectorSample("wailing-caverns", "Lady Anacondra", 3198), undefined);
  for (const id of [11921, 11925, 280013]) {
    const row = id === 280013 ? collectorSample("shapers-terrace", "Izha'Rel and Tor'Rel", id)
      : collectorSample("blackrock-depths", "The Seven", id);
    assert.ok(row);
    assert.equal(row.href, "https://guide.wow4ever.se/en/items/" + id);
    assert.equal(lootFrequency(row, "en"), "1 / 2");
    assert.equal(lootFrequency(row, "ru"), "1 / 2");
    if (id !== 280013) {
      assert.match(row.member!.en, /Chest odds unknown/);
      assert.match(row.member!.ru, /сундука неизвестен/);
    }
  }
  const sword = collectorSample("ruins-of-lordaeron", "Skeletal Soldier", 3196);
  assert.ok(sword);
  assert.equal(lootFrequency(sword, "ru"), "1 / 17");
  assert.match(sword.href, /foreverfraddons/);
  const spider = collectorSample("excavation-site", "Highland Spider", 9799);
  const snapper = collectorSample("excavation-site", "Highland Snapper", 9799);
  assert.ok(spider && snapper);
  assert.equal(lootFrequency(spider, "ru"), "1 / 57");
  assert.equal(lootFrequency(snapper, "en"), "1 / 5");
  assert.equal(collectorSample("hall-of-thanes", "Dark Iron Looter", 3651)?.trials, 42);
  assert.equal(collectorSample("shapers-terrace", "Izha'Rel and Tor'Rel", 280012)?.member?.en, "Tor'Rel");
  const boots = collectorSample("the-deadmines", "Defias Overseer", 2983);
  assert.ok(boots);
  assert.equal(boots.href, "https://www.forevertwinking.com/items/2983");
  assert.equal(lootFrequency(boots, "ru"), "1 / 4");
  assert.equal(supplement["alcaz-prison"].loot.filter(r => r.id === 287021).length, 1);
  assert.equal(collectorSample("shapers-terrace", "Izha'Rel and Tor'Rel", 280014)?.member?.en, "Tor'Rel");
  assert.equal(collectorSample("ruins-of-lordaeron", "Skeleton", 2079)?.trials, 47);
  assert.equal(collectorSample("ruins-of-lordaeron", "Viktor the Vile", 2079)?.trials, 27);
});

test("group encounters show each member's own name, stats and spells", () => {
  for (const [group, count] of [["The Seven", 7], ["The Lost Dwarves", 3], ["Ring of Law", 6]] as const) {
    const people = intel[group];
    assert.equal(new Set(people.map(p => p.url)).size, count);
    for (const p of people) {
      assert.match(p.unitName.ru, /[а-яё]/i);
      assert.equal(p.unitName.en, p.unit);
      assert.ok(p.skills.length && p.hp && p.armor);
    }
  }
  assert.ok(intel["The Seven"].find(p => p.url === "vile-rel")?.skills.some(s => s.id === 15586));
});

test("creature ranks and competing levels belong to individual NPCs", () => {
  const people = Object.values(intel).flat();
  assert.equal(people.length, 341);
  assert.equal(new Set(people.map(p => p.npcId)).size, people.length);
  for (const p of people) {
    assert.ok(["Normal", "Elite", "Rare Elite", "Boss"].includes(p.rank));
    assert.ok(p.type);
    if ("tooltipLevel" in p) assert.notEqual(p.tooltipLevel, p.level);
  }
  assert.equal(intel["Swarming Imp"][0].type, "Demon");
  assert.equal(intel["War Master Voone"][0].tooltipLevel, "59");
  assert.equal(intel["Crowd Pummeler 9-60"][0].npcId, 6229);
  assert.equal(intel["Electrocutioner 6000"][0].npcId, 6235);
});

import { encounterSource, groupedSources, lootSource } from "../../components/wow/forever/lootSource.ts";

test("encounter links retain every dropper without changing individual NPC links", () => {
  let total = 0;
  for (const rows of Object.values(equipment)) {
    const groups = groupedSources(rows);
    for (const [key, name] of groups) {
      const group = rows.filter(row => row.boss === name);
      assert.equal(encounterSource(group), key);
      for (const row of group) assert.equal(encounterSource([row]), lootSource(row));
      total++;
    }
  }
  assert.equal(total, 7);
});

test("observed health is bound to the exact NPC, build and sampled levels", () => {
  const people = Object.values(intel).flat();
  const logs = people.flatMap(p => "observedHealth" in p && p.observedHealth ? [[p.npcId, p.observedHealth] as const] : []);
  assert.equal(logs.length, 306);
  assert.ok(people.every(p => p.hp || "observedHealth" in p));
  for (const [, log] of logs) {
    assert.match(log.build, /^1\.60\.1\.\d{5}$/);
    assert.ok(log.levels.length && log.levels.every(row => row.level > 0 && row.hp.length && row.hp.every(n => n > 0)));
  }
  const health = new Map(logs.map(([id, log]) => [id, {
    levels: log.levels.map(({ level, hp }) => ({ level, hp })),
  }] as const));
  assert.deepEqual(health.get(250483)?.levels, [{ level: 17, hp: [3310] }]);
  assert.deepEqual(health.get(250619)?.levels, [{ level: 16, hp: [982] }]);
  assert.deepEqual(health.get(256097)?.levels, [{ level: 19, hp: [4404] }]);
});

test("the Seven chest and the Vault are distinct, including the shared Hammer", () => {
  const rows = equipment["blackrock-depths"];
  const chest = rows.filter(row => row.boss === "The Seven");
  assert.deepEqual(chest.map(row => row.id), [11920, 11921, 11922, 11923, 11925, 11926, 11927, 11929]);
  const vault = rows.filter(row => row.boss === "The Vault");
  assert.deepEqual(chest.filter(row => vault.some(v => v.id === row.id)).map(row => row.id), [11923]);
});

import { chestSample } from "../../components/wow/forever/chestSamples.ts";

test("the three chest observations never imply zero chance or a Vault rate", () => {
  const sample = (id: number) => chestSample("blackrock-depths", "The Seven", id);
  assert.equal(sample(11922)?.seen, 2);
  assert.equal(sample(11922)?.trials, 3);
  assert.equal(sample(11926)?.seen, 1);
  assert.equal(sample(11923), undefined);
  assert.equal(chestSample("blackrock-depths", "The Vault", 11920), undefined);
});

test("successful casts stay with the logged NPC, variant and build", () => {
  const people = Object.values(intel).flat();
  let recorded = 0;
  let total = 0;
  for (const p of people) {
    for (const spell of p.skills) {
      total++;
      if (!("recorded" in spell) || !spell.recorded) continue;
      assert.match(spell.recorded.build, /^1\.60\.1\.\d{5}$/);
      assert.ok(Number.isInteger(spell.recorded.count) && spell.recorded.count > 0);
      assert.ok("observedHealth" in p && p.observedHealth);
      recorded++;
    }
  }
  assert.equal(recorded, 762);
  assert.equal(total, 1107);
  const variants = intel["Twilight Commander Zarmok"][0].skills.filter(s => s.name.en === "Rending Whirl");
  assert.deepEqual(variants.map(s => s.id), [1280011, 1296130]);
  assert.deepEqual(intel.Plunder[0].skills.find(s => s.id === 22911)?.recorded, { build: "1.60.1.71139", count: 6 });
});

import spellIcons from "../../components/wow/forever/spellIcons.json" with { type: "json" };

test("every distinct NPC spell ID has an available local icon", () => {
  const ids = new Set(Object.values(intel).flat().flatMap(person => person.skills.map(s => s.id)));
  assert.deepEqual(new Set(Object.keys(spellIcons).map(Number)), ids);
  for (const icon of Object.values(spellIcons)) {
    assert.match(icon, /^(?:icons|abilities)\/[a-z0-9_]+\.(?:jpg|webp)$/);
    assert.ok(existsSync("public/images/wow/forever/" + icon), icon);
  }
});

import { lootFrequency } from "../../components/wow/forever/lootFrequency.ts";

test("tiny observed samples show counts instead of precise-looking percentages", () => {
  for (const lang of ["ru", "en"] as const) {
    assert.equal(lootFrequency({ seen: 1, trials: 1, percent: 100 }, lang), "1 / 1");
    assert.equal(lootFrequency({ seen: 2, trials: 3, percent: 200 / 3 }, lang), "2 / 3");
    assert.equal(lootFrequency({ percent: 25 }, lang), "25%");
    assert.equal(lootFrequency({ seen: 1, trials: 10, percent: 10 }, lang), "10%");
  }
});

test("Forever hits based on maximum health retain their units and separate bleed ticks", () => {
  const spells = new Map<number, { en: string; ru: string }>();
  for (const person of Object.values(intel).flat()) {
    for (const skill of person.skills) spells.set(skill.id, skill.description);
  }
  for (const id of [1243088, 1243090, 1243067, 1243080, 1243083, 1243081, 1243064, 1245164, 1244981, 1244416, 1248131, 1242907]) {
    const pct = new Map([[1244981, 35], [1244416, 20], [1242907, 25]]).get(id) ?? 30;
    for (const lang of ["en", "ru"] as const) {
      const description = spells.get(id)?.[lang];
      assert.ok(description?.includes(pct + "%"), String(id));
      if (id === 1245164) assert.ok(description?.includes("10%"));
    }
  }
});

test("channel duration is independent of the initial cast", () => {
  const channels = new Map<number, number[]>();
  for (const person of Object.values(intel).flat()) {
    for (const skill of person.skills) {
      if ("channelMs" in skill && typeof skill.channelMs === "number") {
        assert.ok(typeof skill.castTime === "number");
        channels.set(skill.id, [skill.castTime, skill.channelMs]);
      }
    }
  }
  assert.equal(channels.size, 24);
  assert.deepEqual(channels.get(1241501), [3000, 6000]);
  assert.deepEqual(channels.get(1283233), [0, 10000]);
  assert.deepEqual(channels.get(22919), [0, 3000]);
});

type Reading = { level: number; armor?: number; mana?: number };
const statRecords: { npcId: number; armor: number | null; combatStats?: Reading[] }[] = Object.values(intel).flat();

test("Forever armor measurements remain level-specific and separate from reference values", () => {
  const measured = statRecords.filter(p => p.combatStats?.some(r => r.armor !== undefined));
  assert.equal(measured.length, 141);
  assert.equal(measured.filter(p => p.armor == null).length, 34);
  assert.equal(measured.flatMap(p => p.combatStats ?? []).filter(r => r.armor !== undefined).length, 167);
  for (const p of measured) {
    const rows = p.combatStats ?? [];
    assert.equal(new Set(rows.map(r => r.level)).size, rows.length);
    assert.ok(rows.every(r => r.armor === undefined || r.armor > 0));
  }
  const imp = measured.find(p => p.npcId === 255247);
  assert.deepEqual(imp?.combatStats?.map(r => [r.level, r.armor]), [[55, 1678], [56, 1707]]);
  assert.equal(measured.find(p => p.npcId === 11058)?.combatStats?.[0].armor, 3622);
  assert.ok(!measured.some(p => p.npcId === 9583));
});

test("Forever mana readings distinguish no mana, missing observations and positive values", () => {
  const mana = statRecords.flatMap(p => p.combatStats ?? []).filter(r => r.mana !== undefined);
  assert.equal(mana.length, 158);
  assert.equal(mana.filter(r => r.mana === 0).length, 86);
  assert.equal(statRecords.filter(p => p.combatStats?.some(r => r.mana !== undefined)).length, 133);
  assert.deepEqual(statRecords.find(p => p.npcId === 9041)?.combatStats, [{ level: 56, mana: 10815 }]);
  assert.equal(statRecords.find(p => p.npcId === 636)?.combatStats?.[0].mana, undefined);
  assert.equal(statRecords.find(p => p.npcId === 247206)?.combatStats?.[0].mana, 0);
});

type Pace = { interval?: number; targets?: number; debuff?: number; interrupts?: { count: number; total: number } };
type CensusRecord = {
  sharedCensus?: { ids: number[]; spell: number; pace: Pace };
  skills: { id: number; pace?: Pace; damageSample?: { min: number; max: number; avg: number; hits: number } }[];
  npcId: number;
  armor: number | null;
  observedHealth?: { levels: { level: number }[] };
  combatStats?: Reading[];
  census?: { slug: string; melee?: { min: number; max: number; avg: number; hits: number }; levels?: { level: number; armor: number; measurements: number }[] };
};
const censusUnits: CensusRecord[] = Object.values(intel).flat();

test("WoWCensus armor samples fill uncovered levels only and require matching health logs", () => {
  const measured = censusUnits.filter(p => p.census?.levels?.length);
  assert.equal(measured.length, 40);
  assert.equal(measured.filter(p => p.armor == null && !p.combatStats?.some(r => r.armor)).length, 20);
  assert.equal(measured.flatMap(p => p.census?.levels ?? []).length, 50);
  for (const p of measured) {
    for (const row of p.census!.levels!) {
      assert.ok(row.armor > 0 && row.measurements > 0);
      assert.ok(p.observedHealth?.levels.some(v => v.level === row.level));
      assert.ok(!p.combatStats?.some(v => v.level === row.level && v.armor !== undefined));
    }
  }
  assert.deepEqual(measured.find(p => p.npcId === 261306)?.census?.levels, [{ level: 16, armor: 584, measurements: 151 }]);
  assert.deepEqual(measured.find(p => p.npcId === 261316)?.census?.levels, [{ level: 16, armor: 721, measurements: 162 }]);
  assert.ok(!measured.some(p => p.npcId === 246683));
});

test("Melee ranges describe recorded hits and stay separate from spell casts", () => {
  const measured = censusUnits.filter(p => p.census?.melee);
  assert.equal(measured.length, 47);
  for (const p of measured) {
    const { min, max, avg, hits } = p.census!.melee!;
    assert.ok(min >= 0 && min <= avg && avg <= max && hits > 0);
  }
  assert.deepEqual(measured.find(p => p.npcId === 261311)?.census?.melee, { min: 38, max: 61, avg: 50.7, hits: 20 });
  assert.equal(censusUnits.find(p => p.npcId === 6168)?.census?.melee, undefined);
});

import { archiveEvidence } from "../../components/wow/forever/creatureEvidence.ts";

test("Archived ability lists retain the caveat only when casts are missing", () => {
  const seen = { recorded: { count: 2 } };
  assert.deepEqual(archiveEvidence(["skills"], [seen, seen]), { fields: [], logged: 2 });
  assert.deepEqual(archiveEvidence(["level", "skills"], [seen]), { fields: ["level"], logged: 1 });
  assert.deepEqual(archiveEvidence(["skills"], [seen, {}]), { fields: ["skills"], logged: 1 });
  assert.deepEqual(archiveEvidence(["skills"], []), { fields: ["skills"], logged: 0 });
  assert.deepEqual(archiveEvidence(undefined, [seen]), { fields: [], logged: 0 });
});

import { conflictingLevels } from "../../components/wow/forever/creatureEvidence.ts";

test("Creature levels show observations without interpolating or overwriting reference ranges", () => {
  const rows = { level: "19–20", observedHealth: { levels: [{ level: 20 }, { level: 19 }] } };
  assert.equal(conflictingLevels(rows), undefined);
  assert.deepEqual(conflictingLevels({ ...rows, combatStats: [{ level: 19 }, { level: 22 }] }), [19, 20, 22]);
  assert.deepEqual(conflictingLevels({ level: "33", tooltipLevel: "33–41" }), []);
  assert.deepEqual(conflictingLevels(intel.Roogug[0]), [30]);
  assert.equal(Object.values(intel).flat().filter(p => conflictingLevels(p)).length, 20);
});

test("WoWCensus damage samples belong to the exact NPC and spell, independent of successful casts", () => {
  const measured = censusUnits.filter(p => p.skills.some(s => s.damageSample));
  assert.equal(measured.length, 32);
  const pairs = new Set<string>();
  for (const p of measured) {
    assert.ok(p.census?.slug);
    for (const s of p.skills) {
      if (!s.damageSample) continue;
      const { min, max, avg, hits } = s.damageSample;
      assert.ok(min > 0 && min <= avg && avg <= max && hits > 0 && Number.isInteger(hits));
      if (hits === 1) assert.equal(min, max);
      pairs.add(p.npcId + ":" + s.id);
    }
  }
  assert.equal(pairs.size, 43);
  const boss = measured.find(p => p.npcId === 261316);
  assert.deepEqual(boss?.skills.find(s => s.id === 11970)?.damageSample, { min: 86, max: 105, avg: 98.2, hits: 25 });
  assert.deepEqual(boss?.skills.find(s => s.id === 1293228)?.damageSample, { min: 17, max: 90, avg: 27.3, hits: 21 });
});

test("AHledger rates keep published loot window counts separate from kills and exact drop counts", () => {
  const values = [];
  for (const [slug, group] of Object.entries(supplemental)) {
    for (const [key, rate] of Object.entries(group)) {
      if (!("source" in rate) || rate.source !== "ahledger") continue;
      assert.ok(!("trials" in rate) && !("seen" in rate));
      assert.ok("lootWindows" in rate && Number.isSafeInteger(rate.lootWindows));
      values.push([slug, key, rate.url, rate.percent, rate.lootWindows]);
    }
  }
  assert.deepEqual(values.sort(), [
    ["wailing-caverns", "Lady Anacondra/14568", "3671", 0.9, 320],
    ["blackfathom-deeps", "Old Serra'kis/252455", "4830", 0.4, 243],
    ["gnomeregan", "Viscous Fallout/6388", "7079", 1.1, 367],
    ["gnomeregan", "Viscous Fallout/7330", "7079", 0.3, 367],
    ["blackrock-spire", "War Master Voone/10374", "9237", 0.1, 687],
  ].sort());
});

type LogRow = { level: number; hp: number[]; melee?: { low: number; high: number; hits: number } };
type CombatReadings = { npcId: number; observedHealth?: { mana?: number[]; build: string; levels: LogRow[] } };
const withLogs: CombatReadings[] = Object.values(intel).flat();

test("Melee samples use the health build and level and exclude hits of unknown level", () => {
  const npcs = withLogs.filter(p => p.observedHealth?.levels.some(row => row.melee));
  const rows = npcs.flatMap(p => p.observedHealth!.levels.flatMap(r => r.melee ?? []));
  assert.equal(npcs.length, 301);
  assert.equal(rows.length, 363);
  assert.equal(rows.reduce((n, r) => n + r.hits, 0), 17979);
  assert.ok(rows.every(r => r.low > 0 && r.low <= r.high && r.hits > 0));
  const mage = npcs.find(p => p.npcId === 261316)?.observedHealth;
  assert.equal(mage?.build, "1.60.1.71139");
  assert.deepEqual(mage?.levels[0].melee, { low: 29, high: 41, hits: 55 });
});

test("Only positive maximum mana readings are reported, without guessing their level", () => {
  const logged = withLogs.filter(p => p.observedHealth?.mana);
  assert.equal(logged.length, 125);
  assert.equal(logged.flatMap(p => p.observedHealth!.mana!).length, 156);
  for (const p of logged) {
    const values = p.observedHealth!.mana!;
    assert.ok(values.every((n, i) => n > 0 && (!i || n > values[i - 1])));
  }
  assert.deepEqual(logged.find(p => p.npcId === 11324)?.observedHealth?.mana, [902, 1065, 1185]);
  assert.deepEqual(logged.find(p => p.npcId === 261306)?.observedHealth?.mana, [536]);
  assert.ok(!logged.some(p => p.npcId === 261316));
});

test("Level disagreements retain exact observations across builds without inventing ranges", () => {
  const people: { npcId: number; levelHistory?: { levels: number[]; builds: number[] }[] }[] = Object.values(intel).flat();
  const tracked = people.filter(p => p.levelHistory);
  assert.equal(tracked.length, 17);
  assert.equal(tracked.flatMap(p => p.levelHistory!.flatMap(row => row.levels)).length, 25);
  assert.deepEqual(tracked.find(p => p.npcId === 7272)?.levelHistory, [
    { levels: [45], builds: [70938] },
    { levels: [46], builds: [71091] },
  ]);
  assert.deepEqual(tracked.find(p => p.npcId === 6168)?.levelHistory, [
    { levels: [30], builds: [70888, 70938, 71139, 71346] },
  ]);
  assert.ok(!tracked.some(p => [6228, 11501, 16118].includes(p.npcId)));
});

test("Measured cast intervals and actual interrupts stay separate from pooled NPC readings", () => {
  const units = censusUnits.filter(p => p.skills.some(s => s.pace));
  assert.equal(units.length, 39);
  assert.ok(units.every(p => p.census?.slug));
  const rows = units.flatMap(p => p.skills.flatMap(s => s.pace ? [s.pace] : []));
  assert.equal(rows.length, 63);
  assert.equal(rows.filter(r => r.interval).length, 53);
  assert.equal(rows.filter(r => r.targets).length, 15);
  assert.equal(rows.filter(r => r.debuff).length, 9);
  assert.equal(rows.filter(r => r.interrupts).length, 5);
  for (const { interrupts } of rows) {
    if (interrupts) assert.ok(interrupts.count > 0 && interrupts.count <= interrupts.total);
  }
  const phantom = censusUnits.find(p => p.npcId === 246683)!;
  assert.deepEqual(phantom.sharedCensus?.ids, [246683, 269475]);
  assert.deepEqual(phantom.sharedCensus?.pace.interrupts, { count: 4, total: 19 });
  assert.equal(phantom.census, undefined);
  assert.equal(phantom.skills.find(s => s.id === phantom.sharedCensus?.spell)?.pace, undefined);
});

import spellCategories from "../../components/wow/forever/spellCategories.json";
import { spellCategoryCopy } from "../../components/wow/forever/spellCategoryCopy.ts";
import startedCasts from "../../components/wow/forever/castStarts.json";
import raidRecords from "../../components/wow/forever/raids/combatLog.json";
import raidSequence from "../../components/wow/forever/raids/timeline.json";

test("client effect types stay distinct from schools, cast completion and interruptibility", () => {
  const sources = [
    Object.values(intel).flat().flatMap(p => p.skills),
    Object.values(startedCasts).flat(),
    Object.values(casts).flatMap(g => g.events),
    raidRecords.flatMap(g => g.casts),
    Object.values(raidSequence).flatMap(group => group.events.flatMap(event => [
      ...("spell" in event && event.spell ? [event.spell] : []),
      ...("aura" in event && event.aura ? [event.aura] : []),
      ...("related" in event && event.related ? event.related.map(skill => skill.spell) : []),
    ])),
  ];
  const matched = sources.map(rows => rows.map(s => s.id).filter(id => Object.hasOwn(spellCategories, id)));
  assert.deepEqual(matched.map(rows => rows.length), [394, 2, 42, 4, 6]);
  assert.deepEqual(new Set(matched.flat()), new Set(Object.keys(spellCategories).map(Number)));
  assert.deepEqual(spellCategories[1271761], [0, 15]);
  assert.deepEqual(spellCategories[3583], [4, 0]);
  assert.deepEqual(spellCategories[18266], [2, 0]);
  assert.equal(Object.hasOwn(spellCategories, 12466), false);
  for (const [dispel, mechanic] of Object.values(spellCategories)) {
    assert.ok(dispel || mechanic);
    for (const labels of Object.values(spellCategoryCopy)) {
      if (dispel) assert.ok(Object.hasOwn(labels.dispel, dispel));
      if (mechanic) assert.ok(Object.hasOwn(labels.mechanic, mechanic));
    }
  }
});

test("Ruins of Lordaeron loot uses the opened windows of each NPC without double-counting shared drops", () => {
  for (const [boss, items, count] of [
    ["Flesh Golem", [3652], "1 / 33"],
    ["Ragged Ghoul", [3652], "2 / 143"],
    ["Spider", [3652], "1 / 116"],
    ["Broodling", [6550, 9786], "1 / 82"],
    ["Deep Widow", [6550, 9786], "1 / 48"],
    ["Plague Ghoul", [6550], "1 / 34"],
  ] as const) {
    for (const item of items) {
      const row = collectorSample("ruins-of-lordaeron", boss, item);
      assert.ok(row);
      assert.match(row.href, /DropTables\/tree\/3609c24/);
      for (const lang of ["en", "ru"] as const) assert.equal(lootFrequency(row, lang), count);
    }
  }
});

test("Terrace timings omit speculative casts, repeat intervals and the absent rare", () => {
  assert.equal(Object.hasOwn(casts, "King Op"), false);
  assert.deepEqual(casts["Ravasaur Hunters"].events.map(e => e.id), [1287756, 15089, 1287747]);
  for (const [boss, id] of [["Thunderhoof", 6535], ["Titanosaur", 1294312], ["Nanaya", 1290463]] as const) {
    assert.equal(casts[boss].events.find(e => e.id === id)?.interval, null);
  }
  assert.equal(casts.Cinder.events[0].interval, 25.5);
});

test("formerly unnamed Forever drops keep dungeon-specific sources in the index and guide", () => {
  const sources = (slug: keyof typeof equipment, id: number) => equipment[slug].filter(row => row.id === id).map(row => row.boss);
  assert.deepEqual(sources("ragefire-chasm", 14722), ["Searing Blade Warlock", "Ragefire Trogg"]);
  assert.deepEqual(sources("hall-of-thanes", 3205), ["Dark Iron Looter"]);
  for (const id of [4711, 9841]) assert.deepEqual(sources("city-of-dalaran", id), ["Seeking Remnant"]);
  assert.deepEqual(sources("city-of-dalaran", 3045), ["Arcane Manaling"]);
  assert.deepEqual(sources("city-of-dalaran", 15934), ["Fallen Mage"]);
  assert.deepEqual(sources("shadowfang-keep", 14171), [""]);
});

test("standalone sightings stay scoped to the individual dropper and never imply a rate", async () => {
  const { dropSightings } = await import("../../components/wow/forever/dropSightings.ts");
  const counts = Object.entries(equipment).flatMap(([slug, rows]) =>
    rows.map(row => dropSightings(slug, row.boss, row.id)).filter(Boolean));
  assert.equal(counts.length, 11);
  assert.equal(dropSightings("ragefire-chasm", "Ragefire Trogg", 14722), undefined);
  assert.equal(dropSightings("shadowfang-keep", "Baron Silverlaine", 3212), undefined);
  assert.equal(dropSightings("city-of-dalaran", "Seeking Remnant", 9841), 6);
  assert.equal(dropSightings("shadowfang-keep", "Wolf Master Nandos", 3212), 4);
});

test("group recordings show counts for the correct NPC and client build", () => {
  for (const [boss, id, count, build] of [
    ["Deviate Ravager", 14129, "2 / 32", 70790],
    ["Druid of the Fang", 14129, "1 / 71", 70790],
    ["Druid of the Fang", 12053, "1 / 12", 71346],
  ] as const) {
    const row = collectorSample("wailing-caverns", boss, id);
    assert.ok(row);
    assert.ok(row.href.endsWith("/1.60.1." + build + "/loot.json"));
    for (const lang of ["en", "ru"] as const) assert.equal(lootFrequency(row, lang), count);
  }
  assert.equal(collectorSample("wailing-caverns", "Lord Serpentis", 14129), undefined);
});

import { currentLootSource } from "../../components/wow/forever/lootSource.ts";

test("obsolete dungeon source filters open the recorded dropper in the matching instance only", () => {
  for (const [slug, old, name, id, count] of [
    ["hall-of-thanes", "Tunnel Rat Digger", "Enraged Apparition", 6557, "1 / 22"],
    ["ruins-of-lordaeron", "Verog the Dervish", "Fallen Necromancer", 3195, "1 / 3"],
  ] as const) {
    assert.equal(currentLootSource(slug, old), name);
    assert.equal(currentLootSource("the-deadmines", old), old);
    assert.deepEqual(equipment[slug].filter(row => row.id === id).map(row => row.boss), [name]);
    assert.equal(collectorSample(slug, old, id), undefined);
    const sample = collectorSample(slug, name, id);
    assert.ok(sample);
    assert.equal(lootFrequency(sample, "ru"), count);
  }
});

test("the legacy Gelihast key keeps the ForeverDB.net sample for NPC 6243", () => {
  const sample = collectorSample("blackfathom-deeps", "Geilhast", 9771);
  assert.ok(sample);
  assert.equal(collected["blackfathom-deeps"]["Geilhast/9771"].npc, 6243);
  assert.deepEqual([sample.seen, sample.trials], [1, 31]);
  assert.equal(sample.href, "https://everlookdb.com/item/9771");
});

test("the upstream small sample flag suppresses percentages even above ten observations", () => {
  for (const [slug, npc, id, pair] of [
    ["the-deadmines", "Gilnid", 10401, "1 / 23"],
    ["scarlet-monastery", "Herod", 15928, "1 / 20"],
    ["uldaman", "Galgann Firehammer", 8144, "1 / 18"],
  ] as const) {
    const sample = collectorSample(slug, npc, id);
    assert.ok(sample);
    for (const lang of ["en", "ru"] as const) assert.equal(lootFrequency(sample, lang), pair);
  }
});

test("War Paint Anklewraps retain two independent Ragefire samples", () => {
  const group = samples["ragefire-chasm"];
  const warlock = group["Searing Blade Warlock/14722"];
  const trogg = group["Ragefire Trogg/14722"];
  assert.deepEqual([warlock.seen, warlock.trials], [19, 15611]);
  assert.deepEqual([trogg.seen, trogg.trials], [50, 46158]);
});

test("The Hammer of Grace counts chest openings separately from kills and the three EG openings", async () => {
  const { observedDrop } = await import("../../components/wow/forever/observedDrops.ts");
  const hammer = observedDrop("blackrock-depths", "The Seven", 11923);
  assert.deepEqual([hammer?.seen, hammer?.trials], [512, 2237]);
  assert.deepEqual(hammer?.member, { en: "Chest openings", ru: "Открытия сундука" });
  assert.equal(observedDrop("blackrock-depths", "The Vault", 11923), undefined);
  assert.equal(chestSample("blackrock-depths", "The Seven", 11923), undefined);
});

test("Axe of the Enforcer counts Snapjaw kills independently of Aku'mai", () => {
  const group = samples["blackfathom-deeps"];
  const snapjaw = group["Aku'mai Snapjaw/1454"];
  assert.deepEqual(snapjaw, { seen: 3, trials: 13690, source: "npc=4825" });
  assert.equal(supplement["blackfathom-deeps"].loot.filter(r =>
    r.id === 1454 && r.boss === "Aku'mai Snapjaw").length, 1);
});
