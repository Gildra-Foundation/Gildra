import type { Lang } from "@/lib/i18n-paths";

export const dropTables = "Forever Drop Tables";
export const dropTablesSource = "https://github.com/valcheffnet/DropTables/tree/3609c24abbdd7382b30a287094e2d1430bee1eba/data";

type Sample = { groupBuild?: number; smallSample?: boolean; seen?: number; trials?: number; percent: number; member?: Record<Lang, string>; source?: string };

// Keep opened-window counts for Drop Tables. Forever Twinking withholds
// the percentage until its own minimum of 100 looted corpses.
// A Scout report for one member of a group cannot establish group odds.
export function countsOnly({ seen, trials, source, member, groupBuild, smallSample }: Sample) {
  return seen !== undefined && trials !== undefined && trials > 0 &&
    (smallSample === true || groupBuild !== undefined || (source === "Forever Scout" && member !== undefined) || source === dropTables || source === "ForeverDB Collector" || trials < (source === "Forever Twinking" ? 100 : 10));
}

export function lootFrequency(sample: Sample, lang: Lang) {
  if (countsOnly(sample)) return sample.seen + " / " + sample.trials;
  const percent = sample.percent.toLocaleString(lang, { maximumSignificantDigits: 4 });
  return (sample.source ? "≈" : "") + percent + "%";
}
