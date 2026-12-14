// Data from Efficient Games (https://efficient.games), licensed under CC BY 4.0.
// https://creativecommons.org/licenses/by/4.0/
// wowf loot.json, sources["object:169243|spell:3365|group"]. Each build
// below reports one opened chest. Count openings containing each item.
const openings = [
  { build: "1.60.1.71139", items: [11926, 11927] },
  { build: "1.60.1.71309", items: [11922, 11929] },
  { build: "1.60.1.71346", items: [11920, 11922] },
];

export function chestSample(slug: string, boss: string, id: number) {
  if (slug !== "blackrock-depths" || boss !== "The Seven") return;
  const seen = openings.filter(row => row.items.includes(id)).length;
  if (!seen) return;
  const trials = openings.length;
  return { percent: 100 * seen / trials, seen, trials, source: "Efficient Games · CC BY 4.0",
    href: "https://github.com/JIVESCORP/eg-link-output-wowf/blob/main/DATASETS.md#loot",
    member: { en: "Chest openings", ru: "Открытия сундука" } };
}
