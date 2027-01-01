import { cleanGameText } from "@/components/database/gameMarkup";
import type { Lang } from "@/lib/i18n";
import { characterPageCopy } from "./characterPageCopy";

/** Some equipped items already include a localized enchant label and quality colour. */
export function characterEnchant(name: string, lang: Lang) {
  const label = characterPageCopy(lang).enchant;
  const text = cleanGameText(name, lang).trim().replace(/^(?:(?:enchant(?:ed)?|чары)\s*:\s*)+/i, "");
  return text ? `${label}: ${text}` : label;
}
