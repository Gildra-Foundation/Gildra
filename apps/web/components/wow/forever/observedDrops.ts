import samples from "./observedDrops.json";
import type { Lang } from "@/lib/i18n-paths";

type Sample = { seen: number; trials: number; source: string; rare?: boolean; member?: Record<Lang, string> };
const observations: Record<string, Record<string, Sample>> = samples;

// Encounter members have separate sample sizes. Never pool them or add them to another feed.
export function observedDrop(slug: string, boss: string, item: number) {
  const sample = observations[slug]?.[boss + "/" + item];
  if (!sample) return undefined;
  const { seen, trials, member } = sample;
  return { percent: 100 * seen / trials, trials, seen, member, rare: sample.rare, href: "" };
}
