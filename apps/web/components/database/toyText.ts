import type { Lang } from "@/lib/i18n-paths";
import { cleanGameText } from "./gameMarkup";
import type { Block } from "./tooltipText";

// The combined toy quote can repeat both the flavour line and the effect.
// Compare the unresolved duration to a complete resolved effect, not to an
// arbitrary sentence that happens to contain a number.
export function toyBlocks(blocks: Block[], lang: Lang) {
  const key = (text: string) => cleanGameText(text, lang).trim().replace(/\.$/, "").toLocaleLowerCase();
  const lines = (block: Block) => String(block.text ?? "").split(/\r?\n/);
  const known = new Set<string>();
  for (const block of blocks) {
    if (block.type !== "effect") continue;
    for (const line of lines(block)) {
      const effect = key(line);
      known.add(effect);
      known.add(effect.replace(/\d+(?:[.,]\d+)?\s*(?:sec|min|hr|сек|мин|ч)(?=\.|\s|$)\.?/gi, "x"));
    }
  }
  return blocks.flatMap(block => {
    if (block.type !== "description") return [block];
    const extra = lines(block).filter(line => {
      const value = key(line);
      if (!value || known.has(value)) return false;
      known.add(value);
      return true;
    });
    return extra.length ? [{ ...block, text: extra.join("\n") }] : [];
  });
}
