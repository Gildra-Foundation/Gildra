import { formatAtlasDate } from "@gildra/atlas-ui/format";
import { AtlasFrame, AtlasHero } from "@/components/atlas";
import { defineBlock, type BlockComponentProps } from "@/lib/blocks/types";
import { p } from "@/lib/i18n";
import { trailLabel } from "@/lib/routes/registry";
import { CookieSettings } from "./CookieSettings";
import styles from "./legal.module.css";

export type LegalProps = {
  title: string;
  /** One sentence: what the document covers. */
  lede: string;
  /** ISO date of the last change (shown through formatAtlasDate) and its label ("Updated"). */
  updated: string;
  updatedLabel: string;
  /** Breadcrumbs; hrefs are language-less and get the page's prefix. */
  crumbs: { label: string; href?: string }[];
  cookieSettings?: boolean;
  sections: { heading: string; text: string }[];
};

/** Legal/prose page on the atlas kit: archive artwork, h1 with the update date, a readable column of h2 + paragraph sections. */
function Legal({ title, lede, updated, updatedLabel, crumbs, sections, cookieSettings, lang }: BlockComponentProps<LegalProps, undefined>) {
  return (
    <AtlasFrame lang={lang} scene="archiveDeep">
      <AtlasHero title={title} lede={lede}
        eyebrow={`${updatedLabel} ${formatAtlasDate(updated, lang)}`}
        breadcrumbs={crumbs.map(crumb => crumb.href ? { ...crumb, href: p(lang, crumb.href) } : crumb)}
        breadcrumbsLabel={trailLabel(lang)} />
      <div className={styles.prose}>
        {cookieSettings && <CookieSettings lang={lang} />}
        {sections.map((section) => (
          <section key={section.heading}>
            <h2>{section.heading}</h2>
            <p>{section.text}</p>
          </section>
        ))}
      </div>
    </AtlasFrame>
  );
}

export const legalBlock = defineBlock<LegalProps, undefined>({
  type: "legal",
  Component: Legal,
  demo: {
    props: {
      title: "Example policy",
      lede: "What the policy covers.",
      updated: "2026-10-23",
      updatedLabel: "Updated",
      crumbs: [{ label: "Gildra", href: "/" }, { label: "Policy" }],
      sections: [{ heading: "Section", text: "Paragraph text." }],
    },
    data: undefined,
    layout: "full",
  },
});
