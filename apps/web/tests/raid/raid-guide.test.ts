import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import test from "node:test";
import { getRaidGuide } from "../../components/wow/raid/raidGuideData.server";
import { guideHash, isGuideHash, readGuideSelection } from "../../components/wow/raid/raidGuideState";
import { raidMechanicTags } from "../../components/wow/raid/raidGuideTags";
import { raidPlayers } from "../../components/wow/raid/raidGuideTools.server";
import { raidHubEntries } from "../../components/wow/raid/raidHubData";

const guides = raidHubEntries.map((entry) => ({ entry, guide: getRaidGuide(entry.slug) }));
const bosses = guides.flatMap(({ guide }) => guide.bosses);

test("every raid of the hub has a guide with the same blocks for all its bosses", () => {
  for (const { entry, guide } of guides) {
    assert.deepEqual(guide.bosses.map((boss) => boss.id), entry.bosses.map((boss) => boss.slug), entry.slug);
    assert.equal(Boolean(guide.route), guide.bosses.length > 1, entry.slug);
    for (const boss of guide.bosses) {
      assert.equal(boss.priorities.length, 3, boss.id);
      assert.ok(boss.image && boss.arena.views.length, `${boss.id} has a portrait and a picture of its arena`);
      assert.ok(boss.mechanics.length && boss.flow.length && boss.roles.length, boss.id);
      assert.deepEqual(new Set(boss.roles.flatMap((role) => role.roles)).size, 4, boss.id);
      for (const priority of boss.priorities) assert.ok(priority.title.ru && priority.title.en && priority.body.ru && priority.body.en, boss.id);
    }
  }
});

test("every mechanic says in a word what to do, and no tag names a mechanic that is gone", () => {
  for (const boss of bosses) {
    assert.deepEqual(Object.keys(raidMechanicTags[boss.id]).sort(), boss.mechanics.map((item) => item.id).sort(), boss.id);
    for (const mechanic of boss.mechanics) {
      assert.ok(mechanic.tags.length, `${boss.id}/${mechanic.id}`);
      if (mechanic.counters.includes("interrupt")) assert.ok(mechanic.tags.includes("interrupt"), `${boss.id}/${mechanic.id}`);
      if (mechanic.counters.includes("stun")) assert.ok(mechanic.tags.includes("stun"), `${boss.id}/${mechanic.id}`);
      if (mechanic.counters.includes("magic")) assert.ok(mechanic.tags.includes("dispel"), `${boss.id}/${mechanic.id}`);
    }
  }
});

test("every raid mechanic has game art, including phase summaries without a spell link", () => {
  for (const boss of bosses) for (const mechanic of boss.mechanics) {
    assert.ok(mechanic.icon?.startsWith("/assets/wow/"), `${boss.id}/${mechanic.id}`);
  }
});

test("pictures of a guide are files of the site", () => {
  const files = guides.flatMap(({ guide }) => [guide.art, ...guide.bosses.flatMap((boss) => [boss.image, ...boss.mechanics.map((item) => item.icon), ...boss.enemies.map((enemy) => enemy.portrait), ...boss.arena.views.map((view) => view.src)]), ...(guide.route?.floors.map((floor) => floor.src) ?? [])]);
  for (const file of new Set(files)) if (file) assert.ok(existsSync(new URL(`../../public${file}`, import.meta.url)), file);
});

test("only the reviewed trash route is published, and its map numbers point at its pulls", () => {
  for (const { entry, guide } of guides) {
    assert.equal(guide.route?.pulls.length ?? 0, entry.slug === "the-voidspire" ? 7 : 0, entry.slug);
    const ids = new Set(guide.route?.pulls.map((pull) => pull.id));
    const markers = guide.route?.floors.flatMap((floor) => floor.markers) ?? [];
    assert.equal(markers.length, ids.size, entry.slug);
    for (const marker of markers) assert.ok(ids.has(marker.pull), marker.pull);
  }
});

test("the address keeps boss, difficulty and role; other anchors leave them alone", () => {
  const options = { bosses: guides[0].guide.bosses, specs: raidPlayers("en").specs };
  const boss = options.bosses[0].id;
  assert.deepEqual(readGuideSelection("#phase=swarm&role=dps&difficulty=heroic", options), { boss, difficulty: "heroic", specId: 0, role: "melee" });
  assert.deepEqual(readGuideSelection(guideHash({ boss, difficulty: "normal", specId: 62 }), options), { boss, difficulty: "normal", specId: 62, role: "ranged" });
  assert.equal(readGuideSelection(`#${boss}`, options).boss, boss);
  assert.ok(isGuideHash(`#${boss}`, options) && isGuideHash("", options) && isGuideHash("#spec=62", options));
  assert.ok(!isGuideHash("#pulls", options));
});

test("the player picker offers forty specializations of thirteen classes with tools that exist", () => {
  for (const locale of ["ru", "en"] as const) {
    const { specs, tools } = raidPlayers(locale);
    assert.equal(specs.length, 40);
    assert.equal(new Set(specs.map((spec) => spec.classId)).size, 13);
    for (const spec of specs) for (const list of Object.values(spec.tools)) for (const index of list) assert.ok(tools[index].name && tools[index].icon, spec.name);
  }
});
