import { playerText } from "@/lib/gameText";
import type { Lang } from "@/lib/i18n-paths";

/** The client's inline markup: colours, line breaks, textures, links and the pet battle formulas in brackets. */
const MARKUP: [RegExp, string][] = [
  [/\|c(?:[0-9a-f]{8}|n[\w ]+?:)/gi, ""], [/\|r/g, ""], [/\|n/g, "\n"], [/\|[TA][^|]*\|[ta]/g, ""],
  [/\|H[^|]*\|h(.*?)\|h/g, "$1"], [/\[\w+\([^()[\]]*\)\]/g, "X"],
];

/** Game text as a player reads it: no markup of the client, unresolved values as X. */
export function cleanGameText(text: string, lang: Lang) {
  return playerText(MARKUP.reduce((value, [pattern, to]) => value.replace(pattern, to), text), lang);
}
