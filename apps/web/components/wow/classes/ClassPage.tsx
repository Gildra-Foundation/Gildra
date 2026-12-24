import Image from "next/image";
import Link from "next/link";
import { AtlasFillGrid, AtlasFrame, AtlasHero, AtlasSection } from "@/components/atlas";
import { getMidnightClassSpecs } from "@/lib/data/wow";
import { armorWords, classArmor, heroTreeLines, specResource, specStrengths, strengthWords } from "@/lib/data/wow/classFacts";
import { loadSpecBoards, loadSpecTiers } from "@/lib/games/wow/classMeta";
import { trail } from "@/lib/routes/registry";
import { formatNumber, formatPercent } from "@/lib/format";
import { classCopy } from "./classCopy";
import {
  HeroShares, IconTitle, RoleBadge, SpecLinks, TierChip, classColorStyle, className, mythicTier, specHref, specName, talentsHref,
  type Locale,
} from "./ClassParts";
import styles from "./classCatalog.module.css";

/** /wow/classes/<class>: its specializations (role, tier, facts, links to the tools) and its hero talent trees. */
export async function ClassPage({ locale, classSlug }: { locale: Locale; classSlug: string }) {
  const copy = classCopy[locale];
  const specs = getMidnightClassSpecs(classSlug);
  const first = specs[0];
  const name = className(first, locale);
  const [tiers, boards] = await Promise.all([loadSpecTiers(), loadSpecBoards(specs)]);
  const heroTrees = [...new Map(specs.flatMap((spec) => spec.heroPaths.map((path) => [path.id, path] as const))).values()];

  return (
    <AtlasFrame lang={locale} scene="classes">
      <div style={classColorStyle(first.classKey)}>
        <AtlasHero
          breadcrumbs={trail(locale, "classes", { label: name })}
          breadcrumbsLabel={copy.breadcrumbs}
          title={<IconTitle src={first.classIconUrl}>{name}</IconTitle>}
          eyebrow={`${copy.armor}: ${armorWords[classArmor[first.classKey]][locale]}`}
          className={styles.classHero}
        />

        <AtlasSection id="specs" title={copy.specializations}>
          <AtlasFillGrid as="ul" min={290}>
            {specs.map((spec) => {
              const tier = mythicTier(tiers[spec.slug]);
              const board = boards[spec.slug];
              return (
                <article key={spec.slug} className={styles.panel} aria-labelledby={`${spec.slug}-title`}>
                  <div className={styles.specCardHead}>
                    <Image src={spec.iconUrl} alt="" width={48} height={48} />
                    <div>
                      <h3 id={`${spec.slug}-title`}><Link href={specHref(locale, spec)}>{specName(spec, locale)}</Link></h3>
                      <RoleBadge role={spec.role} copy={copy} />
                    </div>
                    {tier ? <span className={styles.tierPair}><span aria-hidden="true">Mythic+</span><TierChip tier={tier.tier} label={copy.tierAria(tier.tier)} /></span> : null}
                  </div>
                  <dl className={styles.facts}>
                    <dt>{copy.strengths}</dt><dd>{specStrengths[spec.slug]?.map((key) => strengthWords[key][locale]).join(", ")}</dd>
                    <dt>{copy.resource}</dt><dd>{specResource[spec.slug]?.[locale]}</dd>
                    <dt>{copy.heroTrees}</dt><dd><HeroShares board={board} spec={spec} locale={locale} /></dd>
                    {board?.top ? <><dt>{copy.topPlayer}</dt><dd>{board.top.name} <b>{formatNumber(board.top.score, locale)}</b></dd></> : null}
                  </dl>
                  <SpecLinks spec={spec} locale={locale} copy={copy} />
                </article>
              );
            })}
          </AtlasFillGrid>
        </AtlasSection>

        <AtlasSection id="hero-trees" title={copy.heroTrees}>
          <AtlasFillGrid as="ul" min={260}>
            {heroTrees.map((hero) => {
              const users = specs.filter((spec) => spec.heroPaths.some((path) => path.id === hero.id));
              return (
                <article key={hero.id} className={styles.panel} aria-labelledby={`hero-${hero.id}`}>
                  <h3 className={styles.panelTitle} id={`hero-${hero.id}`}>{locale === "ru" ? hero.nameRu : hero.name}</h3>
                  {heroTreeLines[hero.id] ? <p className={styles.text}>{heroTreeLines[hero.id][locale]}</p> : null}
                  <ul className={styles.heroSpecs} aria-label={copy.specializations}>
                    {users.map((spec) => {
                      const board = boards[spec.slug];
                      const share = board ? board.heroes.find((item) => item.id === hero.id)?.share ?? 0 : undefined;
                      return (
                        <li key={spec.slug}>
                          <Link href={`${talentsHref(locale, spec.slug)}?hero=${hero.id}`} prefetch={false}>
                            <Image src={spec.iconUrl} alt="" width={24} height={24} />
                            {specName(spec, locale)}
                            {share !== undefined ? <b>{formatPercent(share * 100, locale, 0)}</b> : null}
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                </article>
              );
            })}
          </AtlasFillGrid>
        </AtlasSection>
      </div>
    </AtlasFrame>
  );
}
