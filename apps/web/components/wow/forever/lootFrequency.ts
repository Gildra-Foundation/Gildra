import type { Lang } from "@/lib/i18n-paths";

export const dropTables = "Forever Drop Tables";
export const dropTablesSource = "https://github.com/valcheffnet/DropTables/tree/c3d86512693e6ece345100b6603f988d15c2fcc0/data";

type Sample = { seen?: number; trials?: number; percent: number; source?: string };

// Keep opened-window counts for Drop Tables. Forever Twinking withholds
// the percentage until its own minimum of 100 looted corpses.
export function countsOnly({ seen, trials, source }: Sample) {
  return seen !== undefined && trials !== undefined && trials > 0 &&
    (source === dropTables || source === "ForeverDB Collector" || trials < (source === "Forever Twinking" ? 100 : 10));
}

export function lootFrequency(sample: Sample, lang: Lang) {
  if (countsOnly(sample)) return sample.seen + " / " + sample.trials;
  const percent = sample.percent.toLocaleString(lang, { maximumSignificantDigits: 4 });
  return (sample.source ? "≈" : "") + percent + "%";
}
