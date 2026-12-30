import Image from "next/image";
import { AtlasGlide } from "@gildra/atlas-ui/AtlasGlide";
import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AtlasFrame, AtlasHero, AtlasSection } from "@/components/atlas";
import { LocaleQuerySignal } from "@/components/platform/locale/useLocaleQuery";
import { pairedAlternates, pageOpenGraph } from "@/lib/seo/metadata";
import { trail, trailLabel } from "@/lib/routes/registry";
import { loadProfession, loadProfessionPrices, loadProfessionRecords, professionList, professionRegion, PROFESSION_REGIONS, type ProfessionRegion } from "@/lib/wow/professions/data";
import { professionIconUrl, specializationUnlocks } from "@/lib/wow/professions/leveling";
import { runtimeFlags } from "@/lib/flags";
import type { ProfessionData } from "@/lib/wow/professions/types";
import { ProfessionGathered } from "./ProfessionGathered";
import { ProfessionKnowledge, ProfessionTrainer } from "./ProfessionKnowledge";
import { ProfessionLeveling } from "./ProfessionLeveling";
import { ProfessionProfits } from "./ProfessionProfits";
import { ProfessionSpecializations } from "./ProfessionSpecializations";
import { professionsCopy } from "./professionsCopy";
import styles from "./professions.module.css";
import { RelatedLinks } from "@/components/wow/shared/RelatedLinks";
import { auctionCategoryHref, professionAuctionCategories, relatedCopy } from "@/components/wow/shared/relatedLinksCopy";
import { auctionCategory, auctionCategoryNames, auctionIconUrl } from "@/lib/wow/auctionMarketCategories";
import { professionSeoTitle } from "@/lib/seo/titles";

type Lang = "en" | "ru";
const path = (lang: Lang, slug: string) => `${lang === "ru" ? "/ru" : ""}/wow/professions/${slug}`;

export async function professionMetadata(lang: Lang, slug: string): Promise<Metadata> {
  const data = await loadProfession(slug);
  if (!data) return {};
  const c = professionsCopy[lang], name = data.name[lang];
  const title = professionSeoTitle(lang, name);
  return { title, description: c.description(name), alternates: pairedAlternates(lang, `/wow/professions/${slug}`),
    openGraph: pageOpenGraph(lang, { title, description: c.description(name), path: path(lang, slug) }) };
}

const sum = (sources: ProfessionData["knowledge"]["weekly"]) => sources.reduce((total, s) => total + s.points * s.items.length, 0);

function RegionSwitch({ lang, slug, region, anchor }: { lang: Lang; slug: string; region: ProfessionRegion; anchor: string }) {
  const c = professionsCopy[lang];
  return <AtlasGlide className={styles.regions} aria-label={c.region}>
    <LocaleQuerySignal key={region} />
    {PROFESSION_REGIONS.map((code) => <Link key={code} href={`${path(lang, slug)}${code === "eu" ? "" : `?region=${code}`}#${anchor}`} className={styles.region}
      aria-current={code === region ? "true" : undefined} scroll={false} prefetch={false}>{c.regions[code]}</Link>)}
  </AtlasGlide>;
}

/** /wow/professions/<slug>: leveling at live prices, profitable crafts, trainer and knowledge, specializations. */
export async function ProfessionPage({ lang, slug, region: regionCode }: { lang: Lang; slug: string; region?: string }) {
  const data = await loadProfession(slug);
  if (!data) notFound();
  const c = professionsCopy[lang];
  const region = professionRegion(regionCode);
  const crafts = data.kind !== "gathering" && data.recipes.length > 3;
  // Fishing has recipes, but none of them gives a skill point: no road to show, only what the crafts are worth.
  const levels = crafts && data.recipes.some((recipe) => recipe.grey > 1);
  const [{ prices }, records] = await Promise.all([loadProfessionPrices(data, region), levels ? loadProfessionRecords(data, lang) : Promise.resolve({})]);
  const weekly = sum(data.knowledge.weekly.filter((s) => s.kind !== "gathering" && s.kind !== "disenchanting"));
  const oneTime = sum(data.knowledge.oneTime) + data.knowledge.treasures.reduce((t, x) => t + x.points, 0);
  const stats = [
    ...(weekly ? [{ value: String(weekly), label: c.statWeekly }] : []),
    ...(oneTime ? [{ value: String(oneTime), label: c.statOneTime }] : []),
  ];
  const gathered = (data.gathered ?? []).filter((id) => (data.items[id]?.ranks ?? [id]).some((rank) => prices[rank]));
  const hasKnowledge = data.knowledge.weekly.length + data.knowledge.oneTime.length + data.knowledge.treasures.length > 0;
  const others = professionList.filter((p) => p.slug !== slug);

  const profits = crafts && Object.keys(prices).length > 0 ? <ProfessionProfits lang={lang} recipes={data.recipes} items={data.items} prices={prices} /> : null;

  return <AtlasFrame lang={lang} scene="articles" dataAttributes={{ "data-profession": data.slug }}>
    <AtlasHero className={styles.hero} title={data.name[lang]} lede={c.lede[crafts && !levels ? "gathering" : data.kind]}
      emblem={<span className={styles.emblem}><Image src={professionIconUrl(data.icon) ?? ""} alt="" width={56} height={56} unoptimized priority /></span>}
      stats={stats} breadcrumbs={trail(lang, "professions", { label: data.name[lang] })} breadcrumbsLabel={trailLabel(lang)} />

    {levels ? <AtlasSection id="leveling" title={c.leveling} aside={<RegionSwitch lang={lang} slug={slug} region={region} anchor="leveling" />}>
      <ProfessionLeveling lang={lang} slug={slug} recipes={data.recipes} items={data.items} prices={prices} maxSkill={data.maxSkill} trainer={data.trainer}
        unlocks={specializationUnlocks(data.specializations)} currencies={data.currencies ?? {}} records={records} libraryOpen={runtimeFlags().catalogPublic}>
        {profits ? <AtlasSection id="profit" title={c.profit} className={styles.profits}>{profits}</AtlasSection> : null}
      </ProfessionLeveling>
    </AtlasSection> : null}
    {profits && !levels ? <AtlasSection id="profit" title={c.profit} aside={<RegionSwitch lang={lang} slug={slug} region={region} anchor="profit" />}>{profits}</AtlasSection> : null}

    {gathered.length ? <AtlasSection id="gathered" title={c.gathered} aside={profits && !levels ? undefined : <RegionSwitch lang={lang} slug={slug} region={region} anchor="gathered" />}>
      <ProfessionGathered lang={lang} ids={gathered} items={data.items} prices={prices} plaque={!crafts} />
    </AtlasSection> : null}

    <AtlasSection id="knowledge" title={hasKnowledge ? `${c.trainer} · ${c.knowledge}` : c.trainer} aside={<ProfessionTrainer data={data} lang={lang} />}>
      <ProfessionKnowledge data={data} lang={lang} />
    </AtlasSection>

    {data.specializations.length ? <AtlasSection id="specializations" title={c.specializations}>
      <ProfessionSpecializations data={data} lang={lang} />
    </AtlasSection> : null}

    <RelatedLinks label={relatedCopy[lang].label} links={(professionAuctionCategories[slug] ?? []).flatMap((key) => {
      const category = auctionCategory(key);
      return category ? [{ href: `${auctionCategoryHref(lang, key)}&region=${region}`, label: `${relatedCopy[lang].auction}: ${auctionCategoryNames[lang][category.key]}`,
        icon: <Image src={auctionIconUrl(category.icon)} alt="" width={20} height={20} unoptimized loading="lazy" /> }] : [];
    })} />
    <nav className={styles.others} aria-label={c.otherProfessions}>
      {others.map((p) => <Link key={p.slug} href={path(lang, p.slug)} className={styles.otherLink}>
        <Image src={professionIconUrl(p.icon) ?? ""} alt="" width={24} height={24} unoptimized loading="lazy" />{p.name[lang]}
      </Link>)}
    </nav>
  </AtlasFrame>;
}
