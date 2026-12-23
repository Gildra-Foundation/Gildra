import type { AtlasLocale } from "./format";

const units = { en: ["d", "h", "min", "s"], ru: ["д", "ч", "мин", "с"] };
const sizes = [86_400, 3600, 60, 1];

export const secondsLeft = (end: number, now: number) => Math.max(0, Math.ceil((end - now) / 1000));

/** The two largest parts of a time in seconds, the second one with two digits; null (not known yet) keeps their places. */
export function countdownParts(left: number | null, locale: AtlasLocale) {
  const parts = sizes.map((size, index) => Math.floor((left ?? 0) % (sizes[index - 1] ?? Infinity) / size));
  // Below a minute the zero minutes stay: the line keeps its two parts.
  const first = left === null ? 1 : Math.min(2, Math.max(0, parts.findIndex(Boolean)));
  return [first, first + 1].map((index) => ({
    value: left === null ? "–" : index > first ? String(parts[index]).padStart(2, "0") : String(parts[index]),
    unit: units[locale][index],
  }));
}
