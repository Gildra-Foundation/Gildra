import { routeChoices } from "../../components/wow/forever/routeChoices.ts";
import { hasPositionMatch } from "../../components/wow/forever/map/layers.ts";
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
      const { maps, stops } = pullModel(slug, guide, locale);
      assert.ok(stops.some(s => s.kind === "boss"));
      assert.ok(stops.some(s => s.kind !== "boss" || s.units.length > 1 || s.notes.length));
      for (const stop of stops) {
        assert.ok(maps[stop.floor - 1]);
        assert.ok(stop.units.length);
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
    let matched = 0, unverified = 0;
    for (const slug of Object.keys(routes)) {
      const guide = slug === "hall-of-thanes" ? hall : dungeonGuides[slug];
      for (const stop of pullModel(slug, guide, lang).stops) {
        if (hasPositionMatch(slug, stop)) matched++;
        else unverified++;
        assert.equal(hasPositionMatch(slug, { ...stop, x: stop.x + 0.001 }), false);
      }
    }
    assert.deepEqual({ matched, unverified }, { matched: 237, unverified: 115 });
  }
});
