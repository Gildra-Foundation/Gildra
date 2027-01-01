type RecordKey = { type: string; externalId?: number; product?: string };
type Skill = { external_id?: unknown; name?: unknown; min_skill_rank?: unknown; category_id?: unknown };

// Retail's Hungry Tortollan skill line contains all 19 Alchemy Research
// entries as well as two reputation actions in category 30249. The relation
// summaries carry only the game IDs, without the category.
const TORTOLLAN = 3004;
const RESEARCH = 2950;
const REPUTATION_ACTIONS = new Set([1291731, 1292067]);

export function isReputationActivity(record: RecordKey) {
  return (!record.product || record.product === "wow") && record.type === "profession" && record.externalId === TORTOLLAN;
}

function isActivityAction(record: RecordKey) {
  return (!record.product || record.product === "wow") && (record.type === "recipe" || record.type === "spell")
    && REPUTATION_ACTIONS.has(record.externalId ?? 0);
}

/** Apply the same rule in both directions. The activity links to its actions
 * as recipes, without a second copy of each action as a spell. */
export function relevantSkillLink(record: RecordKey, other: RecordKey) {
  if (isReputationActivity(record)) return other.type === "recipe" && isActivityAction(other);
  return !isReputationActivity(other) || isActivityAction(record);
}

export function recipeSkills(entries: Skill[], product = "wow") {
  const activity = product === "wow" && entries.find(skill => Number(skill.external_id) === TORTOLLAN && Number(skill.category_id) === 30249);
  const skills = entries.filter(skill => skill.name && (product !== "wow" || Number(skill.external_id) !== TORTOLLAN));
  return {
    activity: activity && typeof activity.name === "string" ? activity.name : undefined,
    skills: skills.map(skill => ({
      alchemyResearch: product === "wow" && Number(skill.external_id) === RESEARCH,
      name: String(skill.name),
      rank: Number(skill.min_skill_rank) > 0 ? Number(skill.min_skill_rank) : undefined,
    })),
  };
}
