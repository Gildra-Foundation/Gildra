import type { Metadata } from "next";
import type { Lang } from "@/lib/i18n-paths";
import { midnightTitle, pairedAlternates, withPageOpenGraph } from "@/lib/seo/metadata";
import type { TalentSpecTheme } from "@/lib/talentSpecThemes";
import { isRotationIndexable } from "./abilityRecords";

/** Metadata of /wow/rotation/<spec> in one language. */
export function rotationPageMetadata(theme: TalentSpecTheme, lang: Lang): Metadata {
  const words = lang === "ru"
    ? {
      title: midnightTitle(`${theme.specNameRu} (${theme.classNameRu}): ротация и приоритеты`),
      description: `Ротация специализации «${theme.specNameRu}» (${theme.classNameRu.toLowerCase()}) в WoW Midnight: приоритет способностей, условия применения и тренировка на панели действий.`,
    }
    : {
      title: midnightTitle(`${theme.specName} ${theme.className} Rotation and Priority`),
      description: `${theme.specName} ${theme.className} rotation in WoW Midnight: ability priority, the conditions for each ability and practice on an action bar.`,
    };
  return withPageOpenGraph(lang, {
    ...words,
    alternates: pairedAlternates(lang, `/wow/rotation/${theme.slug}`),
    ...(isRotationIndexable(theme.slug) ? {} : { robots: { index: false, follow: true } }),
  });
}
