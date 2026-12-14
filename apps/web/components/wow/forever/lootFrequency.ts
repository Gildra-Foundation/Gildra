import type { Lang } from "@/lib/i18n-paths";

type Sample = { seen?: number; trials?: number; percent: number; source?: string };

// Display counts directly for single-digit samples. Forever Twinking withholds
// the percentage until its own minimum of 100 looted corpses.
export function countsOnly({ seen, trials, source }: Sample) {
  return seen !== undefined && trials !== undefined && trials > 0 &&
    trials < (source === "Forever Twinking" ? 100 : 10);
}

export function lootFrequency(sample: Sample, lang: Lang) {
  if (countsOnly(sample)) return sample.seen + " / " + sample.trials;
  const percent = sample.percent.toLocaleString(lang, { maximumSignificantDigits: 4 });
  return (sample.source ? "≈" : "") + percent + "%";
}
