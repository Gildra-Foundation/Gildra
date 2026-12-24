import { formatNumber } from "@/lib/format";
import type { Lang } from "@/lib/i18n-paths";

const goldUnit: Record<Lang, string> = { ru: "зол.", en: "gold" };

/** A change to two decimals with its sign; no change has none. */
export const formatSigned = (value: number, locale: Lang) => formatNumber(value, locale, { maximumFractionDigits: 2, signDisplay: "exceptZero" });

/** An auction price (copper) in gold: "1 234,5 зол." / "1,234.5 gold". */
export const formatGold = (copper: number, locale: Lang) => `${formatNumber(copper / 10000, locale, 4)} ${goldUnit[locale]}`;

/** A derived price (gold per +1 DPS) to two decimals; below a hundredth of gold it reads "<0.01 gold". Exact lot prices keep formatGold. */
export function formatGoldRate(copper: number, locale: Lang) {
  const gold = copper / 10000;
  return `${gold < .01 ? "<" : ""}${formatNumber(Math.max(gold, .01), locale, 2)} ${goldUnit[locale]}`;
}
