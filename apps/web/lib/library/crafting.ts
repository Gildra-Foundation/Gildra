import type { Lang } from "@/lib/i18n-paths";

const QUALITY = /\|A:Professions-ChatIcon-Quality-(?:\d+-)?Tier([1-9])(?::[^|]*)?\|a/gi;
const labels = { en: "Quality", ru: "Качество" };

export function craftingText(value: string, lang: Lang) {
  return value.replace(QUALITY, (_, rank: string) => `· ${labels[lang]} ${rank}`);
}

type Entry = Record<string, unknown>;
const list = (value: unknown) => Array.isArray(value) ? value as Entry[] : [];
const ranked = (name: string, rank: string, lang: Lang) =>
  `${name.replace(/ · (?:Quality|Качество) [1-9]$/, "")} · ${labels[lang]} ${rank}`;

/** Only a one-to-one refining recipe with two explicit quality sprites.
 * The reagent table supplies its quantity. Outputs have no count column, so
 * keep the amount from the English recipe of this very version. */
export function refiningRecipe(tooltip: unknown, english: string, lang: Lang) {
  if (!tooltip || typeof tooltip !== "object" || !("blocks" in tooltip)) return;
  const blocks = list(tooltip.blocks);
  const info = blocks.find(block => block.type === "recipe_info");
  if (!info) return;
  const inputs = list(info.reagents);
  const outputs = list(info.outputs);
  if (inputs.length !== 1 || outputs.length !== 1) return;
  const [input] = inputs, [output] = outputs;
  const tiers = Array.from(english.matchAll(QUALITY), match => match[1]);
  const quantities = /^Refine\s+(\d+)\s+.+?\s+to\s+(\d+)\s+/i.exec(english);
  if (tiers.length !== 2 || !quantities || Number(quantities[1]) !== Number(input.quantity) || Number(quantities[2]) < 1) return;
  if (typeof input.name !== "string" || !input.name || typeof output.name !== "string" || !output.name) return;
  const reagent = { ...input, name: ranked(input.name, tiers[0], lang) };
  const result = { ...output, name: ranked(output.name, tiers[1], lang) };
  const description = `${reagent.name} ×${input.quantity} → ${result.name} ×${quantities[2]}`;
  return { description, tooltip: { ...tooltip, blocks: blocks.map(block => {
    if (block === info) return { ...info, reagents: [reagent], outputs: [result] };
    if (block.type === "description" && String(block.text).includes("|A:Professions-")) return { ...block, text: description };
    return block;
  }) } };
}

/** The links under the recipe must distinguish a material from its refined version as well. */
export function recipeItemNames(blocks: Entry[] = []) {
  const info = blocks.find(block => block.type === "recipe_info");
  const names = new Map<string, string>();
  for (const item of [...list(info?.reagents), ...list(info?.outputs)]) {
    if (typeof item.entity_id === "string" && typeof item.name === "string" && item.name) names.set(item.entity_id, item.name);
  }
  return names;
}
