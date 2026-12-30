import type { Lang } from "@/lib/i18n-paths";

const QUALITY = /\|A:Professions-ChatIcon-Quality-(?:\d+-)?Tier([1-9])(?::[^|]*)?\|a/gi;
const labels = { en: "Quality", ru: "Качество" };

export function craftingText(value: string, lang: Lang) {
  return value.replace(QUALITY, (_, rank: string) => `· ${labels[lang]} ${rank}`);
}
