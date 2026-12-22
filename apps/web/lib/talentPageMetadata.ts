import type { Metadata } from "next";
import type { Lang } from "@/lib/i18n-paths";
import { midnightTitle, pairedAlternates, withPageOpenGraph } from "@/lib/seo/metadata";
import type { TalentSpecTheme } from "@/lib/talentSpecThemes";

/** Metadata of /talents/<spec> in one language. */
export function talentPageMetadata(theme: TalentSpecTheme, lang: Lang): Metadata {
  const words = lang === "ru"
    ? {
      title: midnightTitle(`${theme.specNameRu} (${theme.classNameRu}): калькулятор талантов`),
      description: `Калькулятор талантов «${theme.specNameRu}» (${theme.classNameRu.toLowerCase()}) для WoW Midnight: деревья класса, героя и специализации, импорт и экспорт строки из игры.`,
    }
    : {
      title: midnightTitle(`${theme.specName} ${theme.className} Talent Calculator`),
      description: `${theme.specName} ${theme.className} talent calculator for WoW Midnight: class, hero and specialization trees with in-game string import and export.`,
    };
  return withPageOpenGraph(lang, { ...words, alternates: pairedAlternates(lang, `/talents/${theme.slug}`) });
}
