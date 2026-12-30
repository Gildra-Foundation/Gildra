import type { Lang } from "@/lib/i18n-paths";
import { cleanWowText, type Block } from "./tooltipText";
import { tooltipContentCopy } from "./tooltipContentCopy";

// BattlePetAbility supplies the descriptions and unlock levels. Its effect and
// turn parameters are separate tables, so the numbers inside these functions
// identify effects, not damage, accuracy or durations.
function abilityText(raw: string, lang: Lang) {
  const clean = cleanWowText(raw, lang);
  const title = /^(.+? \(\d+\):)\s*/.exec(clean);
  const text = clean.slice(title?.[0].length ?? 0)
    .replace(/^(?:\[StandardAccuracy\([^\]]*\)\]\s*Hit Chance|Вероятность попадания:\s*\[StandardAccuracy\([^\]]*\)\])\s*/i, "")
    .replace(/дополнительно (?=\[StandardDamage)/gi, "дополнительный ")
    .replace(/\[StandardDamage\([^\]]*\)\]\s+ед\.\s+\|3-\d+\(\[School\([^\]]*\)\]\)/gi, "урон")
    .replace(/\[StandardDamage\([^\]]*\)\]\s+(additional )?\[School\([^\]]*\)\]\s+damage/gi, "$1damage")
    .replace(/\s+(?:на|by)\s+\[abs\([^\]]*\)\]%/gi, "")
    .replace(/\s+(?:на|в течение|for)\s+\[duration\([^\]]*\)\]\s*\|4[^.;\n]+;?/gi, "")
    .replace(/\s+(?:на|by)\s+\[FormatDamage\([^\]]*\)\](?: ед\.)?/gi, "")
    .split(/(?<=[.!?])\s+|\n+/)
    // Keep independently readable sentences when the game adds a new formula.
    .filter(part => !/\[[^\]]*\(|\|[034]|\$[A-Za-z]|\bX\b/.test(part))
    .join(" ").replace(/\s+([.,;])/g, "$1").trim();
  if (!title) return text;
  return text ? `${title[1]} ${text}` : title[1].slice(0, -1);
}

export function battlePetBlocks(blocks: Block[], lang: Lang) {
  let unresolved = false;
  const result = blocks.map(block => {
    if (block.type !== "effect" || typeof block.text !== "string" || !/\[\w+\(/.test(block.text)) return block;
    unresolved = true;
    return { ...block, text: abilityText(block.text, lang) };
  });
  if (unresolved) result.push({ type: "subtext", text: tooltipContentCopy[lang].petValues });
  return result;
}
