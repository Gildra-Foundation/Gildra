import type { ReactNode } from "react";
import { AtlasHero } from "@gildra/atlas-ui/AtlasHero";
import { trail, trailLabel } from "@/lib/routes/registry";
import type { TalentSpecTheme } from "@/lib/talentSpecThemes";
import { talentCalculatorCopy, type TalentCopyLang } from "./talentCalculatorCopy";

type Props = {
  theme: TalentSpecTheme;
  lang: TalentCopyLang;
  /** A return link above the crumbs (the Rotation Lab hand-off). */
  back?: ReactNode;
  /** The loading state: the title is drawn but is not a second <h1>. */
  placeholder?: boolean;
};

/** Heading of a talent page: crumbs (class and specialization are a step up) and the title. */
export function TalentHero({ theme, lang, back, placeholder }: Props) {
  const copy = talentCalculatorCopy[lang];
  const prefix = lang === "ru" ? "/ru" : "";
  const classSlug = theme.className.toLowerCase().replace(/[^a-z]+/g, "-");
  const crumbs = trail(lang, "classes",
    { label: lang === "ru" ? theme.classNameRu : theme.className, href: `${prefix}/wow/classes/${classSlug}` },
    { label: lang === "ru" ? theme.specNameRu : theme.specName, href: `${prefix}/wow/classes/${classSlug}/${theme.slug}` },
    { label: copy.talentsCrumb });
  return <div data-talent-hero>
    {back}
    <AtlasHero align="start" breadcrumbs={crumbs} breadcrumbsLabel={trailLabel(lang)} title={copy.title(theme)} placeholder={placeholder} />
  </div>;
}
