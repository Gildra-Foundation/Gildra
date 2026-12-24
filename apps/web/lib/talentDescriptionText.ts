import type { TalentLang } from "./talentCalculatorTypes";
import { talentSpecThemes, type TalentSpecTheme } from "./talentSpecThemes";
import { formatRussianTalentText, type TalentTextSpec } from "./talentText";

/** Specializations the game text names that have no page here (Devourer demon hunters). */
const extraSpecNames: Record<number, string[]> = { 12: ["Пожиратель"] };

/** Which variant and "[Spec: …]" clauses of a Russian description belong to this specialization. */
export function talentTextSpec(theme: TalentSpecTheme): TalentTextSpec {
  const own = talentSpecThemes.filter((entry) => entry.classId === theme.classId).map((entry) => entry.specNameRu);
  return { specName: theme.specNameRu, classSpecNames: [...own, ...(extraSpecNames[theme.classId] ?? [])] };
}

export function cleanTalentDescription(value: unknown, lang: TalentLang, spec: TalentTextSpec) {
  const text = String(value ?? "");
  if (lang === "ru") return formatRussianTalentText(text, spec);
  return text
    .replace(/\|c[0-9A-Fa-f]{8}|\|r/g, "")
    .replace(/\$\?[^\[]+\[([^\]]*)\](?:\?[^\[]+\[([^\]]*)\])?(?:\[([^\]]*)\])?/g, (_, first: string, second?: string, third?: string) => first || second || third || "")
    .replace(/\$@(?:spell)?(?:icon|name|desc)\d+/g, "")
    .replace(/\$<[^>]+>|\$\{[^}]+\}|\$[a-zA-Z0-9_<>/-]+/g, "[value depends on character stats]")
    .replace(/\s+/g, " ")
    .trim();
}
