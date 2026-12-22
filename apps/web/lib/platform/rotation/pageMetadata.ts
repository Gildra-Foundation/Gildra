import type { Metadata } from "next";
import type { Lang } from "@/lib/i18n-paths";
import { midnightTitle, pairedAlternates, withPageOpenGraph } from "@/lib/seo/metadata";
import type { TalentSpecTheme } from "@/lib/talentSpecThemes";
import { isRotationIndexable } from "./abilityRecords";
import { isHealerRotation } from "./healerLogModel";

/** Metadata of /wow/rotation/<spec> in one language. `open`: false while a healer's page has no logs to show. */
export function rotationPageMetadata(theme: TalentSpecTheme, lang: Lang, open = isRotationIndexable(theme.slug)): Metadata {
  const words = isHealerRotation(theme.slug) ? healerWords(theme, lang) : lang === "ru"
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
    ...(open ? {} : { robots: { index: false, follow: true } }),
  });
}

/** Healers have no simulation: their page is what the best players cast. */
const healerWords = (theme: TalentSpecTheme, lang: Lang) => (lang === "ru"
  ? {
    title: midnightTitle(`${theme.specNameRu} (${theme.classNameRu}): ротация лекаря`),
    description: `Ротация специализации «${theme.specNameRu}» (${theme.classNameRu.toLowerCase()}) в WoW Midnight: начало боя, применения в минуту, сильные способности и доля исцеления в рейде и Mythic+.`,
  }
  : {
    title: midnightTitle(`${theme.specName} ${theme.className} Healing Rotation`),
    description: `${theme.specName} ${theme.className} healing rotation in WoW Midnight: opener, casts per minute, cooldown timing and healing breakdown in raids and Mythic+.`,
  });
