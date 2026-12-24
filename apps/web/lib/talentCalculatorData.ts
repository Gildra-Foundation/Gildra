import { withDeadline } from "@/lib/withDeadline";
import type { TalentCalculatorData, TalentLang } from "./talentCalculatorTypes";
import { FURY_SPEC_ID, loadFuryCatalogData, SLAYER_SUBTREE_ID } from "./talentFuryCatalog";
import { remember, type Remembered } from "./talentMemo";
import { loadRaidbotsTalentData } from "./talentRaidbotsData";
import { getTalentSpecTheme, type TalentSpecTheme } from "./talentSpecThemes";

export type { TalentCalculatorData, TalentKind, TalentNode } from "./talentCalculatorTypes";

const talentData = new Map<string, Remembered<TalentCalculatorData>>();

/** The hero path a request asks for when the specialization has it, otherwise the specialization's default. */
function requestedHeroPath(theme: TalentSpecTheme, heroPathId?: number): number {
  if (heroPathId !== undefined && theme.heroPaths.some((hero) => hero.id === heroPathId)) return heroPathId;
  return theme.specId === FURY_SPEC_ID ? SLAYER_SUBTREE_ID : theme.heroPaths[0].id;
}

/**
 * The trees of one specialization and hero path. Fury warriors come from the site's own catalog when it holds
 * the whole tree; everything else, and Fury without it, comes from the public Raidbots snapshot.
 */
export function getMidnightTalentData(specSlug: string, heroPathId?: number, lang: TalentLang = "ru"): Promise<TalentCalculatorData> {
  const theme = getTalentSpecTheme(specSlug);
  if (!theme) return Promise.reject(new Error(`Unknown talent specialization: ${specSlug}`));
  const heroId = requestedHeroPath(theme, heroPathId);
  const fromSnapshot = () => loadRaidbotsTalentData(theme, heroId, lang);
  return remember(talentData, `${lang}:${theme.slug}:${heroId}`, () => theme.specId === FURY_SPEC_ID && heroId === SLAYER_SUBTREE_ID
    ? withDeadline(loadFuryCatalogData(lang), 15_000, "Local talent catalog").catch(fromSnapshot)
    : fromSnapshot());
}
