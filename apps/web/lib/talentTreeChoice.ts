import { talentCalculatorDataCopy } from "./talentCalculatorDataCopy";
import type { TalentChoice, TalentLang } from "./talentCalculatorTypes";
import { cleanTalentDescription } from "./talentDescriptionText";
import { resolveTalentIcon } from "./talentIcons";
import type { TalentTextSpec } from "./talentText";
import { asTalentType, type RawEntry } from "./talentTopology";

export function treeChoice(entry: RawEntry, lang: TalentLang, textSpec: TalentTextSpec,
  spells: ReadonlyMap<number, { name: string; description?: string }>): TalentChoice {
  const localized = entry.spellId ? spells.get(entry.spellId) : undefined;
  const source = localized && /[А-Яа-яЁё]/.test(localized.name) === (lang === "ru") ? localized : undefined;
  return {
    externalId: entry.id,
    spellId: entry.spellId,
    definitionId: entry.definitionId,
    entryIndex: entry.index,
    name: (lang === "en" ? entry.name : "") || source?.name || `${talentCalculatorDataCopy[lang].talent} #${entry.spellId ?? entry.id}`,
    description: cleanTalentDescription(source?.description, lang, textSpec),
    ...resolveTalentIcon(entry.icon, [], entry.icon),
    iconName: entry.icon,
    maxRanks: entry.maxRanks,
    talentType: asTalentType(entry.type),
  };
}
