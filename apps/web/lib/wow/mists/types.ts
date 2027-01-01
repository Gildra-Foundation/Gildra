/** Mists of Pandaria Classic: classes, specializations and class talents (data/wow/mists/classes.json). */
type MistsWords = { en: string; ru: string };
export type MistsRole = "tank" | "healer" | "damage";

type MistsTalent = {
  id: number;
  spellId: number;
  name: MistsWords;
  icon: string;
  castTime?: MistsWords;
  cooldown?: MistsWords;
  range?: MistsWords;
  cost?: MistsWords;
  description: MistsWords;
};
type MistsTier = { level: number; talents: MistsTalent[] };
type MistsSpec = { id: number; slug: string; name: MistsWords; role: MistsRole; primaryStat: string | null; icon: string; description: MistsWords };
export type MistsClass = { id: number; slug: string; name: MistsWords; color: string; icon: string; specs: MistsSpec[]; tiers: MistsTier[] };

/** A build in the address: `?spec=<slug>&talents=<one digit per tier, 0 = none, 1–3 = column>`. */
export type MistsBuild = { spec: string | null; picks: number[]; damaged?: number[]; invalidSpec?: boolean; extraTalents?: boolean };

type BuildLayout = { specs: readonly { slug: string }[]; tiers: readonly unknown[] };

export function parseMistsBuild(cls: BuildLayout, spec: string | null | undefined, talents: string | null | undefined): MistsBuild {
  const damaged: number[] = [];
  const picks = cls.tiers.map((_, tier) => {
    if (talents && !/^[0-3]$/.test(talents[tier] ?? "")) damaged.push(tier);
    const digit = Number(talents?.[tier] ?? 0);
    return Number.isInteger(digit) && digit >= 1 && digit <= 3 ? digit : 0;
  });
  const selected = cls.specs.find(item => item.slug === spec);
  return {
    spec: selected?.slug ?? null,
    picks,
    ...(damaged.length ? { damaged } : {}),
    ...(spec && !selected ? { invalidSpec: true } : {}),
    ...(talents && talents.length > cls.tiers.length ? { extraTalents: true } : {}),
  };
}

export function mistsBuildQuery(build: MistsBuild) {
  const params = new URLSearchParams();
  if (build.spec) params.set("spec", build.spec);
  // An unreadable choice must not turn into an intentionally empty tier on reload.
  const digits = build.picks.map((pick, index) => build.damaged?.includes(index) ? "X" : pick);
  if (digits.some(Boolean)) params.set("talents", digits.join(""));
  const query = params.toString();
  return query ? `?${query}` : "";
}

/** Only an explicit selection edits the link or repairs a damaged tier. */
export function toggleMistsTalent(build: MistsBuild, tier: number, column: number): MistsBuild {
  return {
    ...build,
    damaged: build.damaged?.filter(index => index !== tier),
    picks: build.picks.map((value, index) => index === tier ? (value === column + 1 ? 0 : column + 1) : value),
  };
}
