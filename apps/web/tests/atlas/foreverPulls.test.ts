import { unitAbilities } from "../../components/wow/forever/map/unitAbilities.ts";
import unitRecords from "../../components/wow/forever/dungeonIntel.json";
import { roleAdvice } from "../../components/wow/forever/map/roleAdviceCopy.ts";
import { archiveComparison, locationCaution, openingSamples } from "../../components/wow/forever/map/encounterStarts.ts";
import { routeChoices } from "../../components/wow/forever/routeChoices.ts";
import { flag, hasPositionMatch, positionSource } from "../../components/wow/forever/map/layers.ts";
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { pullModel } from "../../components/wow/forever/map/pullModel.ts";
import { pinMetrics, positionPins } from "../../components/wow/shared/dungeons/foreverMap/positionPins.ts";
import { dungeonGuides } from "../../components/wow/forever/dungeonGuides.ts";
import { hallBosses, hallTrash } from "../../components/wow/forever/hallOfThanes.ts";
import routes from "../../components/wow/forever/map/routes.json";

const hall = { bosses: hallBosses, trash: hallTrash };
for (const slug of Object.keys(routes)) {
  test(`${slug} has a playable itinerary in both locales`, () => {
    const guide = slug === "hall-of-thanes" ? hall : dungeonGuides[slug];
    const choice = routeChoices[slug];
    assert.ok(guide.bosses.some(b => b.name === choice.boss));
    for (const locale of ["ru", "en"] as const) {
      assert.ok(choice[locale].trim().length);
      const { maps, stops, unplaced, otherBosses } = pullModel(slug, guide, locale);
      const mapped = stops.flatMap(stop => stop.units);
      const records: Record<string, { skills: { id: number; name: Record<"ru" | "en", string> }[] }[]> = unitRecords;
      for (const unit of [...mapped, ...unplaced, ...otherBosses.map(b => b.unit)]) {
        const spells = [...new Map((records[unit.name] ?? []).flatMap(p => p.skills).map(spell => [spell.id, spell])).values()];
        const rows = unitAbilities(unit, spells, locale, "all");
        assert.ok(rows.length, unit.name);
        assert.equal(new Set(rows.map(row => row.title)).size, rows.length);
        assert.deepEqual(rows.flatMap(row => row.spells.map(spell => spell.id)).sort(), spells.map(spell => spell.id).sort());
        assert.ok(unit.skills.every(skill => rows.some(row => row.advice.includes(skill.advice))));
        assert.ok(rows.every(row => existsSync("public" + row.icon)), unit.name);
        for (const skill of unit.skills) {
          for (const title of skill.label.split(" · ")) {
            assert.ok(rows.some(row => row.title === title), unit.name + " · " + title);
          }
        }
      }
      const encounters = [...stops.flatMap(s => s.encounter ? [s.encounter] : []), ...otherBosses.map(b => b.encounter)];
      assert.deepEqual(encounters.sort((a, b) => a - b), guide.bosses.map((_, i) => i + 1));
      for (const enemy of guide.trash ?? []) {
        const matches = [...mapped, ...unplaced].filter(unit => unit.name === enemy.name);
        assert.ok(matches.some(unit => unit.skills.some(skill => skill.advice === enemy.response[locale])));
      }
      assert.ok(unplaced.every(unit => !mapped.some(mappedUnit => mappedUnit.name === unit.name)));
      if (slug === "the-stockade") assert.deepEqual(otherBosses.filter(n => n.plan.length).map(n => n.unit.name), ["Targorr the Dread", "Dextren Ward"]);
      if (slug === "scarlet-monastery") assert.ok(stops.find(s => s.units[0].name === "Interrogator Vishas")?.notes.some(note => note.includes(" / ")));
      assert.ok(stops.some(s => s.kind === "boss"));
      assert.ok(stops.some(s => s.kind !== "boss" || s.units.length > 1 || s.notes.length));
      for (const stop of stops) {
        assert.ok(maps[stop.floor - 1]);
        assert.ok(stop.units.length);
        const tips = (["tank", "healer", "dps"] as const).map(role => roleAdvice(stop.units[0].name, role, locale, stop));
        assert.ok(tips.every(Boolean));
        assert.equal(new Set(tips).size, 3);
        assert.equal(roleAdvice(stop.units[0].name, "all", locale, stop), undefined);
        if (stop.units[0].name === "Twilight Outrider") assert.match(tips[1]!, /поворота|bend/);
        for (const unit of stop.units) {
          assert.ok(unit.count >= 1 && unit.label);
          for (const file of [unit.portrait, ...unit.skills.flatMap(s => s.icons)]) {
            assert.ok(file && existsSync("public" + file), `${unit.label} missing ${file}`);
          }
        }
      }
      maps.forEach((map, i) => {
        const points = stops.filter(stop => stop.floor === i + 1);
        for (const width of [205, 250, 304, 550, 551, 740]) {
          const { radius, badge } = pinMetrics(width);
          const placed = positionPins(points, width, width * map.height / map.width, radius, badge);
          placed.forEach(({ x, y }, j) => {
            for (const other of placed.slice(j + 1)) assert.ok(Math.hypot(x - other.x, y - other.y) >= 2 * radius, `${width} px floor ${i+1}`);
          });
        }
      });
    }
  });
}
test("Hall of Thanes includes the pull before Durgen and both golems in the last fight", () => {
  const { stops } = pullModel("hall-of-thanes", hall, "en");
  assert.equal(stops[3].units.length, 3);
  assert.equal(stops[4].units[1].count, 2);
  assert.equal(stops[4].encounter, 4);
});

test("route position matches are language-independent and cannot follow a moved marker", () => {
  for (const lang of ["en", "ru"] as const) {
    let logged = 0, matched = 0, unverified = 0;
    for (const slug of Object.keys(routes)) {
      const guide = slug === "hall-of-thanes" ? hall : dungeonGuides[slug];
      for (const stop of pullModel(slug, guide, lang).stops) {
        if (positionSource(slug, stop) === "loggedMarker") logged++;
        assert.equal(Boolean(locationCaution(slug, stop, lang)), !hasPositionMatch(slug, stop));
        if (hasPositionMatch(slug, stop)) matched++;
        else unverified++;
        assert.equal(hasPositionMatch(slug, { ...stop, x: stop.x + 0.001 }), false);
      }
    }
    assert.equal(logged, 256);
    assert.deepEqual({ matched, unverified }, { matched: 348, unverified: 4 });
  }
});

test("Blackrock Spire keeps shared pull numbers across stacked floors", () => {
  const slug = "blackrock-spire";
  for (const locale of ["ru", "en"] as const) {
    const { stops } = pullModel(slug, dungeonGuides[slug], locale);
    assert.equal(stops.length, 21);
    assert.deepEqual(stops.slice(3, 8).map(s => [s.floor, s.units[0].name]), [
      [3, "Shadow Hunter Vosh'gajin"], [4, "Firebrand Invoker"], [4, "Firebrand Invoker"],
      [4, "Firebrand Invoker"], [4, "War Master Voone"],
    ]);
    assert.deepEqual(stops.slice(11, 16).map(s => s.units[0].name), [
      "Halycon", "Gizrul the Slavener", "Bloodaxe Veteran", "Bloodaxe Veteran", "Overlord Wyrmthalak",
    ]);
    assert.deepEqual(stops.slice(13, 15).map(s => s.floor), [5, 6]);
    assert.equal(stops[13].units[0].skills[0].icons.length, 2);
    assert.ok(Math.abs(stops[12].x - stops[11].x) < 1);
  }
});

test("historical patrols stay on their artwork and appear under the patrol filter in both languages", () => {
  const paths = new Set<string>();
  for (const slug of Object.keys(routes)) {
    const guide = slug === "hall-of-thanes" ? hall : dungeonGuides[slug];
    const en = pullModel(slug, guide, "en").stops;
    const ru = pullModel(slug, guide, "ru").stops;
    en.forEach((stop, i) => {
      assert.equal(stop.patrol, ru[i].patrol);
      if (!stop.patrol) return;
      assert.ok(flag(stop).patrol && flag(ru[i]).patrol);
      const points = stop.patrol.split(" ").map(p => p.split(",").map(Number));
      assert.ok(points.every(p => p.length === 2 && p.every(v => v >= 0 && v <= 100)));
      // Patrols are continuous between consecutive waypoints. Measure the
      // nearest point on each bounded segment, in units of map height.
      assert.ok(points.some(([x, y], j) => {
        const [u, v] = points[j + 1] ?? [x, y];
        const dx = (u - x) * 1.5, dy = v - y;
        const a = (stop.x - x) * 1.5, b = stop.y - y;
        const t = Math.max(0, Math.min(1, (a * dx + b * dy) / (dx * dx + dy * dy || 1)));
        return Math.hypot(a - t * dx, b - t * dy) <= 3;
      }));
      paths.add(stop.patrol);
    });
  }
  assert.equal(paths.size, 38);
});

import starts from "../../components/wow/forever/map/encounterStarts.json" with { type: "json" };
import intel from "../../components/wow/forever/dungeonIntel.json" with { type: "json" };

test("opening positions need a nearby majority from multiple builds and keep shared links stable", () => {
  let total = 0;
  for (const [slug, group] of Object.entries(starts)) {
    const { stops } = pullModel(slug, dungeonGuides[slug], "en");
    for (const [name, point] of Object.entries(group)) {
      const stop = stops.find(s => s.units[0].name === name);
      assert.ok(stop);
      assert.equal(positionSource(slug, stop), "encounterMarker");
      if ("npc" in point) assert.equal(point.npc, intel[name as keyof typeof intel][0].npcId);
      else {
        assert.ok(point.samples.every(sample => sample[5] === point.encounter));
        const events: Record<number, string> = { 230: "Ring of Law", 478: "Balnazzar", 2805: "Kirtonos", 3478: "Deathless Guardians", 3583: "Avatar of Hakkar" };
        assert.equal(events[point.encounter], name);
      }
      const near = point.samples.filter(([, x, y]) => Math.hypot((stop.x - x) * 1.5, stop.y - y) <= 3);
      assert.ok(near.length > point.samples.length / 2);
      assert.ok(new Set(near.map(r => r[0])).size >= 2);
      total++;
    }
  }
  assert.equal(total, 30);
  for (const lang of ["en", "ru"] as const) {
    const alcaz = pullModel("alcaz-prison", dungeonGuides["alcaz-prison"], lang).stops;
    assert.ok(alcaz[0].y > 65 && alcaz[1].y > 65 && alcaz[5].y < 20);
    const depths = pullModel("blackrock-depths", dungeonGuides["blackrock-depths"], lang).stops;
    assert.equal(depths[1].units[0].name, "Lord Roccor");
    assert.equal(depths[3].units[0].name, "High Interrogator Gerstahn");
  }
});

import dispersed from "../../components/wow/forever/map/dispersedStarts.json" with { type: "json" };

test("split encounters keep every observation but only corroborated patrol sightings move pins", () => {
  for (const lang of ["en", "ru"] as const) {
    let count = 0;
    for (const [slug, group] of Object.entries(dispersed)) {
      const { stops } = pullModel(slug, dungeonGuides[slug], lang);
      for (const [name, point] of Object.entries(group)) {
        const stop = stops.find(s => s.units[0].name === name);
        assert.ok(stop, name);
        assert.equal(point.npc, intel[name as keyof typeof intel][0].npcId);
        assert.deepEqual(openingSamples(slug, stop), point.samples, name);
        assert.equal(openingSamples(slug, { ...stop, floor: 99 }), undefined);
        count += point.samples.length;
        if ("patrolReference" in point && point.patrolReference) {
          const ref = point.patrolReference;
          assert.ok(typeof ref === "object" && "x" in ref && typeof ref.x === "number" && "y" in ref && typeof ref.y === "number");
          assert.equal(positionSource(slug, stop), "roamingMarker");
          assert.ok(Math.hypot((stop.x - ref.x) * 1.5, stop.y - ref.y) <= 3);
          assert.ok(point.samples.some(([, x, y]) => x === stop.x && y === stop.y));
          if (name === "Illyanna Ravenoak") assert.equal(point.samples.length, 1);
          else assert.ok(point.samples.some(([, x, y]) => Math.hypot((stop.x - x) * 1.5, stop.y - y) > 3));
        } else assert.equal(positionSource(slug, stop), slug === "blackmaw-hold" ? "routeMarker" : "approximateMarker");
      }
    }
    assert.equal(count, 16);
  }
});

test("Blackmaw patrols keep the observed pull separate from the route and the first sighting", () => {
  const slug = "blackmaw-hold";
  for (const lang of ["en", "ru"] as const) {
    const { stops: [bear, impaan] } = pullModel(slug, dungeonGuides[slug], lang);
    assert.deepEqual([bear.floor, bear.x, bear.y], [2, 74.73, 24.16]);
    assert.equal(positionSource(slug, bear), "roamingMarker");
    assert.equal(hasPositionMatch(slug, { ...bear, floor: 1 }), false);
    assert.equal(hasPositionMatch(slug, { ...bear, x: 73.78, y: 24.25 }), false);
    assert.deepEqual([impaan.floor, impaan.x, impaan.y], [1, 43.07, 71.16]);
    assert.equal(positionSource(slug, impaan), "routeMarker");
    assert.equal(openingSamples(slug, impaan)?.length, 4);
  }
});

test("fight inspection preserves each projected location and build on the correct floor", () => {
  let total = 0;
  const datasets: Record<string, Record<string, { samples: number[][] }>>[] = [starts, dispersed];
  for (const data of datasets) {
    for (const [slug, group] of Object.entries(data)) {
      const { stops } = pullModel(slug, dungeonGuides[slug], "ru");
      for (const [name, point] of Object.entries(group)) {
        const stop = stops.find(s => s.units[0].name === name);
        assert.ok(stop);
        const samples = openingSamples(slug, stop);
        assert.deepEqual(samples, point.samples);
        for (const [build, x, y, worldX, worldY, encounter] of samples ?? []) {
          assert.ok(build > 70000 && x > 0 && x < 100 && y > 0 && y < 100);
          assert.ok(Number.isFinite(worldX) && Number.isFinite(worldY) && encounter > 0);
          total++;
        }
      }
    }
  }
  assert.equal(total, 115);
});

test("Terrace marks the actual panel and separates the two observed raptor packs", () => {
  const slug = "shapers-terrace";
  for (const locale of ["en", "ru"] as const) {
    const { stops } = pullModel(slug, dungeonGuides[slug], locale);
    const snow = stops[2], nanaya = stops[10];
    assert.deepEqual([snow.units[0].name, snow.x, snow.y], ["Snowtalon", 11.66, 16.46]);
    assert.deepEqual([nanaya.units[0].name, nanaya.x, nanaya.y], ["Nanaya", 72.84, 60.28]);
    for (const index of [0, 2, 5, 7]) assert.equal(positionSource(slug, stops[index]), "summonPanelMarker");
    for (const index of [3, 4]) assert.equal(positionSource(slug, stops[index]), "sightingMarker");
    assert.deepEqual(stops.slice(3, 5).map(s => [s.x, s.y]), [[43.38, 36.07], [45.3, 36.47]]);
    assert.equal(hasPositionMatch(slug, stops[1]), false);
    assert.equal(hasPositionMatch(slug, stops[11]), false);
    assert.equal(positionSource(slug, nanaya), "archivedMarker");
    assert.ok(Math.hypot((nanaya.x - 73.5) * 1.5, nanaya.y - 60.7) <= 3);
    assert.ok(Math.hypot((snow.x - 11) * 1.5, snow.y - 14.2) <= 3);
  }
});

test("approach packs have actionable abilities, stable bosses and their own recorded points", () => {
  for (const lang of ["en", "ru"] as const) {
    for (const slug of Object.keys(routes)) {
      const guide = slug === "hall-of-thanes" ? hall : dungeonGuides[slug];
      const { stops } = pullModel(slug, guide, lang);
      for (const stop of stops.filter(s => s.kind === "area")) {
        for (const unit of stop.units) assert.ok(unit.skills.some(s => s.advice && s.icons.length && s.icons.every(Boolean)), unit.name);
      }
    }
    const ruins = pullModel("ruins-of-lordaeron", dungeonGuides["ruins-of-lordaeron"], lang).stops;
    for (const [i, name] of [[1, "The Baron"], [5, "Bjork"]] as const) {
      assert.equal(positionSource("ruins-of-lordaeron", ruins[i]), "loggedMarker");
      assert.equal(ruins[i + 1].units[0].name, name);
      assert.notEqual(ruins[i].x, ruins[i + 1].x);
    }
    assert.equal(ruins[1].units[0].skills[0].icons.length, 2);
    const [opening, boss] = pullModel("alcaz-prison", dungeonGuides["alcaz-prison"], lang).stops;
    assert.equal(positionSource("alcaz-prison", opening), "loggedMarker");
    assert.equal(boss.units[0].name, "Tidemistress Ca’zass");
    assert.equal(opening.units[0].count, 2);
    assert.deepEqual(boss.units[1], opening.units[0]);
    assert.ok(opening.notes.length && boss.notes.length);
    assert.deepEqual(boss.notes, dungeonGuides["alcaz-prison"].bosses[1].preparation!.map(p => p[lang]));
    assert.notDeepEqual(opening.notes, boss.notes);
  }
});

test("Alcaz quest routing preserves the return trip and the two healer priorities", () => {
  const slug = "alcaz-prison";
  for (const lang of ["ru", "en"] as const) {
    const { stops } = pullModel(slug, dungeonGuides[slug], lang);
    const [,, wrex, cleaner, dragon, questioner] = stops;
    assert.equal(wrex.units[0].name, "Overseer Wrex");
    assert.ok(wrex.units[0].skills.some(s => s.ability === "Mortal Strike"));
    assert.deepEqual(cleaner.units[0].skills.map(s => s.ability), ["Alcaz Chaplains", "Grievous Garrote", "Deadly Poison"]);
    assert.ok(cleaner.units[0].skills[1].advice.includes("90%"));
    assert.equal(dragon.units[0].skills.length, 6);
    assert.ok(dragon.notes.some(s => s.includes("30%")));
    assert.equal(questioner.units[0].name, "The Questioner");
    assert.ok(flag(dragon).quest && flag(questioner).quest);
    assert.ok(questioner.notes.some(s => s.includes(lang === "ru" ? "Человек в железных цепях" : "The Man in the Iron Chains")));
  }
});

test("Krol’dok shows the approach sighting separately from Grox without renumbering either pull", () => {
  const slug = "kroldok-stronghold";
  for (const lang of ["en", "ru"] as const) {
    const [riders, grox] = pullModel(slug, dungeonGuides[slug], lang).stops;
    assert.deepEqual([riders.units[0].name, riders.floor, riders.x, riders.y], ["Twilight Outrider", 1, 23.26, 70.77]);
    assert.equal(positionSource(slug, riders), "loggedMarker");
    assert.match(riders.notes.join(" "), lang === "en" ? /approximate/ : /примерная/);
    assert.deepEqual([grox.units[0].name, grox.x, grox.y], ["Slavecrusher Grox", 29.25, 71.45]);
  }
});

test("sunken-temple keeps the logged combat marker between its original neighbors", () => {
  const slug = "sunken-temple";
  for (const lang of ["en", "ru"] as const) {
    const stops = pullModel(slug, dungeonGuides[slug], lang).stops.slice(6, 9);
    assert.deepEqual(stops.map(s => s.units[0].name), ["Morphaz", "Hazzas", "Shade of Eranikus"]);
    assert.deepEqual([stops[1].floor, stops[1].x, stops[1].y], [2, 48.78, 86.06]);
    assert.equal(positionSource(slug, stops[1]), "loggedMarker");
  }
});

test("blackrock-spire keeps the logged combat marker between its original neighbors", () => {
  const slug = "blackrock-spire";
  for (const lang of ["en", "ru"] as const) {
    const stops = pullModel(slug, dungeonGuides[slug], lang).stops.slice(4, 7);
    assert.deepEqual(stops.map(s => [s.floor, s.x, s.y]), [[4, 55.23, 71.39], [4, 52.23, 64.61], [4, 47.56, 60.31]]);
    assert.ok(stops.every(s => s.units[0].name === "Firebrand Invoker"));
    assert.equal(positionSource(slug, stops[1]), "loggedMarker");
  }
});

test("Identify the laboratory summon for Kormok", () => {
  const slug = "scholomance";
  for (const lang of ["en", "ru"] as const) {
    const stop = pullModel(slug, dungeonGuides[slug], lang).stops[6];
    assert.deepEqual([stop.units[0].name, stop.floor, stop.x, stop.y], ["Kormok", 4, 40.62, 87.43]);
    assert.equal(positionSource(slug, stop), "kormokSummonMarker");
    assert.equal(hasPositionMatch(slug, { ...stop, floor: 99 }), false);
  }
});

test("Locate the Dreadsteed ritual separately from the boss", () => {
  const slug = "dire-maul";
  for (const lang of ["en", "ru"] as const) {
    const stop = pullModel(slug, dungeonGuides[slug], lang).stops[19];
    assert.deepEqual([stop.units[0].name, stop.floor, stop.x, stop.y], ["Lord Hel'nurath", 6, 35.03, 57.78]);
    assert.equal(positionSource(slug, stop), "dreadsteedRitualMarker");
    assert.equal(hasPositionMatch(slug, { ...stop, floor: 99 }), false);
  }
});

test("Locate Guard Fengus on his historical patrol", () => {
  const slug = "dire-maul";
  for (const lang of ["en", "ru"] as const) {
    const stop = pullModel(slug, dungeonGuides[slug], lang).stops[9];
    assert.deepEqual([stop.units[0].name, stop.floor, stop.x, stop.y], ["Guard Fengus", 3, 44.82, 78.17]);
    assert.equal(positionSource(slug, stop), "archivedPatrolMarker");
    assert.equal(hasPositionMatch(slug, { ...stop, floor: 99 }), false);
    const path = stop.patrol!.split(" ");
    assert.equal(path.length, 29);
    assert.equal(path[21], "44.75,78.05");
  }
});

test("Show the Dark Iron Ambassador patrol and archived sighting", () => {
  const slug = "gnomeregan";
  for (const lang of ["en", "ru"] as const) {
    const stop = pullModel(slug, dungeonGuides[slug], lang).stops[7];
    assert.deepEqual([stop.units[0].name, stop.floor, stop.x, stop.y], ["Dark Iron Ambassador", 4, 44.01, 58.78]);
    assert.equal(positionSource(slug, stop), "archivedPatrolMarker");
    assert.equal(hasPositionMatch(slug, { ...stop, floor: 99 }), false);
    const path = stop.patrol!.split(" ");
    assert.equal(path.length, 24);
    assert.equal(path[10], "43.89,59.33");
  }
});

test("Gnomeregan pull 3 follows patrol 9000395 near the build 71309 combat observation", () => {
  for (const lang of ["en", "ru"] as const) {
    const stops = pullModel("gnomeregan", dungeonGuides.gnomeregan, lang).stops;
    const stop = stops[2];
    assert.deepEqual([stop.floor, stop.x, stop.y, stop.units[0].name], [2, 45.05, 69.86, "Mobile Alert System"]);
    assert.equal(positionSource("gnomeregan", stop), "loggedMarker");
    const path = stop.patrol!.split(" ");
    assert.equal(path.length, 44);
    assert.equal(path[6], "44.68,69.83");
  }
});

test("Gnomeregan pull 6 follows patrol 9000396 near the build 70862 combat observation", () => {
  for (const lang of ["en", "ru"] as const) {
    const stops = pullModel("gnomeregan", dungeonGuides.gnomeregan, lang).stops;
    const stop = stops[5];
    assert.deepEqual([stop.floor, stop.x, stop.y, stop.units[0].name], [3, 45.34, 88.87, "Mobile Alert System"]);
    assert.equal(positionSource("gnomeregan", stop), "loggedMarker");
    const path = stop.patrol!.split(" ");
    assert.equal(path.length, 17);
    assert.equal(path[15], "43.83,88.49");
  }
});

test("Gnomeregan pull 7 follows patrol 9000398 near the build 70938 combat observation", () => {
  for (const lang of ["en", "ru"] as const) {
    const stops = pullModel("gnomeregan", dungeonGuides.gnomeregan, lang).stops;
    const stop = stops[6];
    assert.deepEqual([stop.floor, stop.x, stop.y, stop.units[0].name], [4, 47.89, 54.9, "Mobile Alert System"]);
    assert.equal(positionSource("gnomeregan", stop), "loggedMarker");
    const path = stop.patrol!.split(" ");
    assert.equal(path.length, 50);
    assert.equal(path[1], "46.28,53.97");
  }
});

test("each Gnomeregan alarm note links to just one pull on its own floor", () => {
  for (const lang of ["en", "ru"] as const) {
    const { stops } = pullModel("gnomeregan", dungeonGuides.gnomeregan, lang);
    const alarms = stops.filter(s => s.units[0].name === "Mobile Alert System");
    assert.deepEqual(alarms.map(s => s.floor), [2, 3, 4]);
    assert.deepEqual(alarms.map(s => stops.findIndex(row => row.notes.includes(s.notes[0])) + 1), [3, 6, 7]);
    assert.ok(alarms.every(s => s.notes.length === 1 && s.notes[0].includes(lang === "ru" ? "робот" : "bot")));
  }
});

test("Warpwood Tangler on pull 2 stays distinct from the same NPC on pull 6", () => {
  const slug = "dire-maul";
  for (const lang of ["en", "ru"] as const) {
    const { stops } = pullModel(slug, dungeonGuides[slug], lang);
    const stop = stops[1];
    assert.deepEqual([stop.units[0].name, stop.floor, stop.x, stop.y], ["Warpwood Tangler", 2, 48.55, 79.37]);
    assert.equal(positionSource(slug, stop), "loggedMarker");
    assert.equal(stop.patrol?.split(" ").length, 6);
    assert.equal(stop.patrol?.split(" ")[3], "48.86,80.0");
    assert.equal(stops[5].units[0].name, stop.units[0].name);
    assert.notEqual(stops[5].patrol, stop.patrol);
  }
});

test("Druid of the Fang on pull 23 stays distinct from the same NPC on pull 27", () => {
  const slug = "wailing-caverns";
  for (const lang of ["en", "ru"] as const) {
    const { stops } = pullModel(slug, dungeonGuides[slug], lang);
    const stop = stops[22];
    assert.deepEqual([stop.units[0].name, stop.floor, stop.x, stop.y], ["Druid of the Fang", 2, 82.85, 69.1]);
    assert.equal(positionSource(slug, stop), "archivedPatrolMarker");
    assert.equal(stop.patrol?.split(" ").length, 8);
    assert.equal(stop.patrol?.split(" ")[1], "82.38,66.68");
    assert.equal(stops[26].units[0].name, stop.units[0].name);
    assert.notEqual(stops[26].patrol, stop.patrol);
  }
});

test("conflicting archive pins stay separate from route confidence and fight starts", () => {
  for (const [slug, i, x, y, count] of [
    ["razorfen-downs", 6, 46.88, 48.5, 0],
    ["dire-maul", 15, 20.55, 61.32, 1],
  ] as const) for (const lang of ["en", "ru"] as const) {
    const { stops } = pullModel(slug, dungeonGuides[slug], lang);
    const stop = stops[i];
    assert.deepEqual(stops.filter(s => archiveComparison(slug, s)), [stop]);
    assert.deepEqual(archiveComparison(slug, stop)?.[1], ["Forever Dungeons · 70450", x, y]);
    assert.equal(openingSamples(slug, stop)?.length ?? 0, count);
    assert.equal(hasPositionMatch(slug, stop), slug === "dire-maul");
    for (const [, ax, ay] of archiveComparison(slug, stop)!)
      assert.equal(hasPositionMatch(slug, { ...stop, x: ax, y: ay }), false);
    assert.equal(archiveComparison(slug, { ...stop, floor: stop.floor + 1 }), undefined);
  }
});

test("Match Dreamscythe to the logged engagement near its historical patrol", () => {
  const slug = "sunken-temple";
  for (const lang of ["en", "ru"] as const) {
    const stop = pullModel(slug, dungeonGuides[slug], lang).stops[4];
    assert.equal(positionSource(slug, stop), "roamingMarker");
    assert.deepEqual([stop.units[0].name, stop.x, stop.y], ["Dreamscythe", 55.03, 49.3]);
    const path = stop.patrol!.split(" ");
    assert.equal(path.length, 12);
    assert.deepEqual(path.slice(1, 3), ["54.38,52.28", "56,48.13"]);
    assert.ok(openingSamples(slug, stop)?.some(([build, x, y]) => build === 71139 && x === stop.x && y === stop.y));
  }
});

test("Match Illyanna Ravenoak to the logged engagement near its historical patrol", () => {
  const slug = "dire-maul";
  for (const lang of ["en", "ru"] as const) {
    const stop = pullModel(slug, dungeonGuides[slug], lang).stops[15];
    assert.equal(positionSource(slug, stop), "roamingMarker");
    assert.deepEqual([stop.units[0].name, stop.x, stop.y], ["Illyanna Ravenoak", 30.95, 83.41]);
    const path = stop.patrol!.split(" ");
    assert.equal(path.length, 16);
    assert.deepEqual(path.slice(6, 8), ["27.12,80.98", "32.68,80.93"]);
    assert.ok(openingSamples(slug, stop)?.some(([build, x, y]) => build === 71139 && x === stop.x && y === stop.y));
  }
});
