"use client";

import { useMemo } from "react";
import { TalentCalculator } from "@/components/TalentCalculator";
import { useRequest } from "@/lib/client/useRequest";
import type { TalentCalculatorData } from "@/lib/talentCalculatorTypes";
import type { TalentSpecTheme } from "@/lib/talentSpecThemes";
import type { PopularBuild } from "@/lib/talentPopularBuilds";

type Props = { data: TalentCalculatorData | null; theme: TalentSpecTheme; lang: "ru" | "en"; search?: string; builds?: PopularBuild[] };
type SpellTranslation = { name: string; description: string };

function withTranslations(data: TalentCalculatorData, translations: Record<string, SpellTranslation>): TalentCalculatorData {
  const localize = <T extends { spellId?: number; name: string; description: string }>(entry: T): T => {
    const translated = entry.spellId ? translations[String(entry.spellId)] : undefined;
    return translated ? {
      ...entry,
      name: translated.name || entry.name,
      description: translated.description,
    } : entry;
  };

  return {
    ...data,
    trees: {
      class: { ...data.trees.class, nodes: data.trees.class.nodes.map((node) => ({ ...node, choices: node.choices.map(localize) })) },
      hero: { ...data.trees.hero, nodes: data.trees.hero.nodes.map((node) => ({ ...node, choices: node.choices.map(localize) })) },
      spec: { ...data.trees.spec, nodes: data.trees.spec.nodes.map((node) => ({ ...node, choices: node.choices.map(localize) })) },
    },
  };
}

/** The address of the Russian names a page came without ("Талант #123"), if there are any. */
function translationsUrl(data: TalentCalculatorData | null, lang: "ru" | "en") {
  if (!data || lang !== "ru") return null;
  const choices = Object.values(data.trees).flatMap((tree) => tree.nodes.flatMap((node) => node.choices));
  if (!choices.some((choice) => /^Талант #/.test(choice.name))) return null;
  const ids = [...new Set(choices.map((choice) => choice.spellId ?? 0).filter((id) => Number.isSafeInteger(id) && id > 0))];
  return ids.length ? `/api/wow/talent-localizations?${new URLSearchParams({ lang, ids: ids.join(",") })}` : null;
}

export function TalentCalculatorWithLocalization({ data, theme, lang, search, builds }: Props) {
  const url = useMemo(() => translationsUrl(data, lang), [data, lang]);
  // The server asks for dozens of spells in turn: it may take longer than a usual answer.
  const { data: answer } = useRequest<{ translations?: Record<string, SpellTranslation> }>(url, { timeoutMs: 60_000 });
  const translations = answer?.translations;
  const shown = useMemo(() => data && translations ? withTranslations(data, translations) : data, [data, translations]);
  return <TalentCalculator data={shown} theme={theme} lang={lang} search={search} builds={builds} />;
}
