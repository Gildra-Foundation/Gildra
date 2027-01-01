import assert from "node:assert/strict";
import { it } from "node:test";
import { recipeSkills, relevantSkillLink } from "@/lib/library/skillLines";
import { libraryFilters, selectedLibraryFacets } from "@/components/library/libraryRails";
import { libraryRecordView } from "@/components/library/libraryRecordView";

const activity = { id: "a", type: "profession", externalId: 3004, name: "Hungry Tortollan" };
const research = { external_id: 2950, name: "Alchemy Research", min_skill_rank: 1, category_id: 30189 };
const duplicate = { ...research, name: activity.name, external_id: activity.externalId };

it("keeps Alchemy Research as the skill for shared recipes and never treats the reputation activity as a profession", () => {
  for (const skills of [[duplicate, research], [research, duplicate]]) {
    assert.deepEqual(recipeSkills(skills), { activity: undefined, skills: [{ alchemyResearch: true, name: research.name, rank: 1 }] });
  }
  assert.equal(recipeSkills([{ external_id: 171, name: "Alchemy", min_skill_rank: 20 }]).skills[0].rank, 20);
  assert.deepEqual(recipeSkills([{ ...duplicate, category_id: 30249 }]), { activity: activity.name, skills: [] });
  assert.equal(recipeSkills([duplicate], "wow_classic").skills.length, 1);
});

it("limits both directions of reputation links to the two actions, across locales", () => {
  const action = { type: "recipe", externalId: 1291731 };
  const transmute = { type: "recipe", externalId: 1244895 };
  assert.equal(relevantSkillLink(activity, action), true);
  assert.equal(relevantSkillLink(activity, { type: "recipe", externalId: 1292067 }), true);
  assert.equal(relevantSkillLink(action, activity), true);
  assert.equal(relevantSkillLink(activity, transmute), false);
  assert.equal(relevantSkillLink(transmute, activity), false);
  assert.equal(relevantSkillLink(transmute, { type: "profession", externalId: 2950 }), true);
  assert.equal(libraryRecordView(activity, "en").typeLabel, "Activity");
  assert.equal(libraryRecordView({ ...activity, name: "Голодный тортоллан" }, "ru").typeLabel, "Занятие");
});

it("removes the mixed activity facet from both recipe filter controls and stale deep links", () => {
  const paths = ["professions/hungry-tortollan", "professions/alchemy-research", "professions/tailoring"];
  const categories = paths.map(path => ({ path, name: path, facet: "profession", count: 10 }) as never);
  const filters = libraryFilters({ entityType: "recipe", slug: "recipes" }, categories, "ru");
  assert.deepEqual(selectedLibraryFacets(paths, filters), ["professions/alchemy-research"]);
});
