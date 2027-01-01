import type { TalentNode } from "@/lib/talentCalculatorTypes";
import { kindOfNode } from "@/lib/talentLoadoutState";

const normalize = (text: string) => text.toLowerCase().replace(/[‘’]/g, "'").replaceAll("ё", "е");

/** Enter should land on the named talent before another node that only mentions it. */
export function talentSearch(nodes: Iterable<TalentNode>, query: string) {
  const wanted = normalize(query.trim());
  if (!wanted) return null;
  const exact: string[] = [], names: string[] = [], descriptions: string[] = [];
  const counts = { class: 0, hero: 0, spec: 0 };
  for (const { id, choices } of nodes) {
    if (choices.some((choice) => normalize(choice.name) === wanted)) exact.push(id);
    else if (choices.some((choice) => normalize(choice.name).includes(wanted))) names.push(id);
    else if (choices.some((choice) => normalize(choice.description).includes(wanted))) descriptions.push(id);
    else continue;
    counts[kindOfNode(id)]++;
  }
  const matches = new Set([...exact, ...names, ...descriptions]);
  return { matches, counts };
}
