import type { Lang } from "@/lib/i18n-paths";

/** Numbers as the reader's language writes them. Dates, clocks, coins and Russian plurals: `@gildra/atlas-ui/format`. */
const numberLocale: Record<Lang, string> = { ru: "ru-RU", en: "en-US" };

const formats = new Map<string, Intl.NumberFormat>();

/** `digits` is the most decimals to show, or the full options of `Intl.NumberFormat`. */
export function formatNumber(value: number, lang: Lang, digits: number | Intl.NumberFormatOptions = 0) {
  const options = typeof digits === "number" ? { maximumFractionDigits: digits } : digits;
  const key = lang + JSON.stringify(options);
  let format = formats.get(key);
  if (!format) formats.set(key, format = new Intl.NumberFormat(numberLocale[lang], options));
  return format.format(value);
}

/** 12.5 → "12,5%" / "12.5%". `fixed` keeps the zeros: 12 → "12.0%". */
export function formatPercent(value: number, lang: Lang, digits = 1, fixed = false) {
  return `${formatNumber(value, lang, { minimumFractionDigits: fixed ? digits : 0, maximumFractionDigits: digits })}%`;
}
