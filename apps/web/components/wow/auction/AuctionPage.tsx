import { Suspense } from "react";
import type { Metadata } from "next";
import { AtlasFrame, AtlasHero } from "@/components/atlas";
import { AtlasSkeleton } from "@gildra/atlas-ui/AtlasState";
import { AtlasWorkbench } from "@gildra/atlas-ui/AtlasWorkbench";
import { pairedAlternates, pageOpenGraph } from "@/lib/seo/metadata";
import { trail, trailLabel } from "@/lib/routes/registry";
import { AuctionBrowser } from "./AuctionBrowser";
import { AuctionCategories } from "./AuctionCategories";
import { auctionCopy } from "./auctionCopy";
import { DEFAULT_CATEGORY } from "./auctionState";
import styles from "./auction.module.css";
import { ProfessionsIcon } from "@gildra/atlas-ui/icons/sections";
import { RelatedLinks } from "@/components/wow/shared/RelatedLinks";
import { relatedCopy } from "@/components/wow/shared/relatedLinksCopy";
import { seoDescriptions, seoTitles } from "@/lib/seo/titles";

export function auctionMetadata(lang: "ru" | "en"): Metadata {
  const title = seoTitles.auction[lang];
  const description = seoDescriptions.auction[lang];
  return { title, description, alternates: pairedAlternates(lang, "/wow/auction"),
    openGraph: pageOpenGraph(lang, { title, description, path: `${lang === "ru" ? "/ru" : ""}/wow/auction` }) };
}

/** /wow/auction: the search and the categories in a rail, the prices beside them. */
export function AuctionPage({ lang }: { lang: "ru" | "en" }) {
  const c = auctionCopy[lang];
  return <AtlasFrame lang={lang} art="/assets/wow/auction/hall-orgrimmar-20261106.webp" still foot={false} dataAttributes={{ "data-auction-hub": true }}>
    <AtlasHero align="start" title={c.title} lede={c.lede} breadcrumbs={trail(lang, "auction")} breadcrumbsLabel={trailLabel(lang)} />
    {/* The view lives in the address, so the tool starts in the browser; its frame and the links to every category come with the page. */}
    <Suspense fallback={<AtlasWorkbench width={264} className={styles.browser} rail={<div className={styles.rail}>
        <div className={styles.toolbar} aria-hidden="true"><span className={styles.fieldHold} /><span className={styles.fieldHold} /></div>
        <AuctionCategories lang={lang} active={DEFAULT_CATEGORY} />
      </div>}>
      <section className={styles.results}>
        <div className={styles.resultsHead}><h2 className={styles.resultsTitle}>{c.categories[DEFAULT_CATEGORY]}</h2></div>
        <AtlasSkeleton variant="rows" count={12} label={c.loading} className={styles.skeleton} />
      </section>
    </AtlasWorkbench>}><AuctionBrowser lang={lang} /></Suspense>
    <noscript><p className={styles.empty}>{c.noJS}</p></noscript>
    <RelatedLinks label={relatedCopy[lang].label} links={[{ href: `${lang === "ru" ? "/ru" : ""}/wow/professions`, label: relatedCopy[lang].professions, icon: <ProfessionsIcon aria-hidden="true" /> }]} />
  </AtlasFrame>;
}
