import Link from "next/link";
import type { Metadata } from "next";
import { connection } from "next/server";
import { AtlasFrame, AtlasHero, AtlasSection } from "@/components/atlas";
import { AtlasFillGrid } from "@gildra/atlas-ui/AtlasFillGrid";
import { AtlasMoney } from "@gildra/atlas-ui/AtlasMoney";
import { AtlasSplit } from "@gildra/atlas-ui/AtlasSplit";
import { ProfessionIcon } from "./ProfessionParts";
import { pairedAlternates, pageOpenGraph } from "@/lib/seo/metadata";
import { trail, trailLabel } from "@/lib/routes/registry";
import { loadProfessionHubFacts, professionList, type ProfessionHubFacts } from "@/lib/wow/professions/data";
import { professionIconUrl } from "@/lib/wow/professions/leveling";
import type { ProfessionKind } from "@/lib/wow/professions/types";
import { professionsCopy } from "./professionsCopy";
import styles from "./professions.module.css";
import { seoTitles } from "@/lib/seo/titles";
import { JsonLd, itemListLd } from "@/lib/seo/jsonld";
import Image from "next/image";
import { RelatedLinks } from "@/components/wow/shared/RelatedLinks";
import { auctionCategoryHref, relatedCopy } from "@/components/wow/shared/relatedLinksCopy";
import { auctionCategories, auctionCategoryNames, auctionIconUrl } from "@/lib/wow/auctionMarketCategories";

type Lang = "en" | "ru";

export function professionsHubMetadata(lang: Lang): Metadata {
  const c = professionsCopy[lang];
  const title = seoTitles.professions[lang];
  return { title, description: c.hubDescription, alternates: pairedAlternates(lang, "/wow/professions"),
    openGraph: pageOpenGraph(lang, { title, description: c.hubDescription, path: `${lang === "ru" ? "/ru" : ""}/wow/professions` }) };
}


/** One profession: what 1–100 costs now and its best craft (or its dearest good); the whole card is the link. */
function ProfessionCard({ profession, facts, lang }: { profession: (typeof professionList)[number]; facts?: ProfessionHubFacts; lang: Lang }) {
  const c = professionsCopy[lang], best = facts?.best;
  return <article className={styles.hubCard}>
    <ProfessionIcon url={professionIconUrl(profession.icon)} size={44} />
    <h3 className={styles.hubName}><Link href={`${lang === "ru" ? "/ru" : ""}/wow/professions/${profession.slug}`}>{profession.name[lang]}</Link></h3>
    {facts?.leveling || best ? <dl className={styles.hubFacts}>
      {facts?.leveling ? <div><dt>{c.hubCost}</dt><dd><AtlasMoney value={Math.round(facts.leveling / 10000) * 10000} locale={lang} /></dd></div> : null}
      {best ? <div><dt>{best.kind === "craft" ? c.hubBest : c.hubTop}: <span>{best.name[lang]}</span></dt><dd data-profit={best.kind === "craft" || undefined}>{best.kind === "craft" ? "+" : null}<AtlasMoney value={Math.round(best.value / 100) * 100} locale={lang} /></dd></div> : null}
    </dl> : null}
  </article>;
}

/** /wow/professions: the thirteen Midnight professions by kind, each with its leveling cost and best profit right now. */
export async function ProfessionsHubPage({ lang }: { lang: Lang }) {
  await connection();
  const c = professionsCopy[lang];
  const prefix = lang === "ru" ? "/ru" : "";
  const facts = new Map<string, ProfessionHubFacts>((await loadProfessionHubFacts("eu")).map((f) => [f.slug, f]));
  const section = (kind: ProfessionKind, min: number) => <AtlasSection id={kind} title={c.kinds[kind]}>
    <AtlasFillGrid as="ul" min={min}>{professionList.filter((p) => p.kind === kind).map((p) => <ProfessionCard key={p.slug} profession={p} facts={facts.get(p.slug)} lang={lang} />)}</AtlasFillGrid>
  </AtlasSection>;
  return <AtlasFrame lang={lang} scene="articles" dataAttributes={{ "data-professions-hub": true }}>
    <JsonLd data={itemListLd(c.hubTitle, professionList.map((profession) => ({ name: profession.name[lang], href: `${prefix}/wow/professions/${profession.slug}` })), false)} />
    <AtlasHero align="start" title={c.hubTitle} lede={c.hubLede} breadcrumbs={trail(lang, "professions")} breadcrumbsLabel={trailLabel(lang)} />
    {section("crafting", 290)}
    <AtlasSplit className={styles.hubPair}>{section("gathering", 160)}{section("secondary", 160)}</AtlasSplit>
    <RelatedLinks label={relatedCopy[lang].label} links={auctionCategories.filter((category) => category.group === "materials").slice(0, 6).map((category) => ({
      href: auctionCategoryHref(lang, category.key), label: `${relatedCopy[lang].auction}: ${auctionCategoryNames[lang][category.key]}`,
      icon: <Image src={auctionIconUrl(category.icon)} alt="" width={20} height={20} unoptimized loading="lazy" />,
    }))} />
  </AtlasFrame>;
}
