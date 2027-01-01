import test from "node:test";
import assert from "node:assert/strict";
import { trainerName } from "../../lib/forever/guides/professionNames.ts";
import { batchQuantity, craftCount } from "../../components/wow/forever/professions/batch.ts";
import { filterRecipes, professionBySlug, professions, recipeExample, recipesForPage } from "../../lib/forever/guides/professions.ts";

test("the output and each reagent use the same craft count", () => {
  for (const [slug, id, totals] of [["leatherworking", 2149, ["20", "10"]], ["alchemy", 1245250, ["10", "10"]]] as const) {
    const recipe = professionBySlug(slug)!.recipes.find(row => row.id === id)!;
    assert.deepEqual(recipe.reagents.map(row => batchQuantity(row, 10)), totals);
    assert.equal(batchQuantity(recipe.output!, 10), "10");
    assert.equal(batchQuantity(recipe.output!, 1), "1");
  }
  assert.equal(batchQuantity({ quantity: 1, quantityRange: [1, 3] }, 10), "10–30");
});

test("filtering by skill keeps unknown requirements separate without losing recipes across pages", () => {
  for (const profession of professions) {
    const { pages } = recipesForPage(profession, { skill: "300" }, 25);
    const ids: number[] = [];
    for (let page = 1; page <= pages; page++) {
      const { recipes, unknown } = recipesForPage(profession, { skill: "300", page: String(page) }, 25);
      assert.ok(recipes.every(recipe => recipe.requiredSkill !== null));
      assert.ok(unknown.every(recipe => recipe.requiredSkill === null));
      assert.ok(recipes.length + unknown.length <= 25);
      ids.push(...[...recipes, ...unknown].map(row => row.id));
    }
    assert.equal(ids.length, profession.recipes.length);
    assert.deepEqual(new Set(ids), new Set(profession.recipes.map(row => row.id)));
  }
  for (const [slug, q] of [["herbalism", "Ароматная свеча"], ["fishing", "Fish Bowl"]]) {
    const prof = professionBySlug(slug)!;
    assert.equal(recipesForPage(prof, { skill: "300", q }, 25).unknown.length, 1);
    assert.equal(recipesForPage(prof, { q }, 25).recipes.length, 1);
    assert.equal(recipesForPage(prof, { skill: "1", q: "no match" }, 25).unknown.length, 0);
  }
});

test("trainer lists and recipes mark English names only when the Russian name is missing", () => {
  for (const [id, name] of [[257021, "Halassa Fernbreeze"], [257018, "Naleeia Tattermend"]] as const) {
    assert.equal(trainerName({ id, name }, "ru"), name + " (англ.)");
    assert.equal(trainerName({ id, name }, "en"), name);
  }
  assert.equal(trainerName({ name: "Cook Torka" }, "ru"), "Cook Torka (англ.)");
  assert.equal(trainerName({ id: 514, name: "Smith Argus" }, "ru"), "Кузнец Аргус");
});

test("every profession suggests a short example that finds a real recipe in each language", () => {
  for (const profession of professions) {
    for (const lang of ["en", "ru"] as const) {
      const q = recipeExample(profession.recipes.slice(0, 25), lang);
      assert.ok(q.length && q.length <= 13, profession.slug);
      assert.ok(filterRecipes(profession, { q }).length, profession.slug);
      if (profession.slug === "fishing") assert.equal(q, lang === "en" ? "Fish Bowl" : "Аквариум");
    }
  }
});

test("no recipe total is shown for an invalid craft count", () => {
  for (const raw of ["", "0", "-1", "1.5", "2.1", "2.00000000000000001", "1e2", "1000", "1000.0"]) assert.equal(craftCount(raw), null);
  for (const n of [1, 2, 25, 999]) {
    for (const raw of [String(n), n + ".0", "00" + n + ".000"]) assert.equal(craftCount(raw), n);
  }
});

test("equivalent native skill values keep the same results and unknown minima", () => {
  const engineering = professionBySlug("engineering")!;
  const expected = recipesForPage(engineering, {skill:"1"}, 300);
  assert.ok(expected.recipes.every(row => row.requiredSkill === 1));
  assert.ok(filterRecipes(engineering, {q:"Bent Goggles"}).length);
  for (const skill of ["1.0", "0001", "1e0", "0.1e1"]) {
    assert.equal(filterRecipes(engineering, {skill, q:"Bent Goggles"}).length, 0);
    assert.deepEqual(recipesForPage(engineering, {skill}, 300), expected);
  }
});
