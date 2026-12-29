import { connection } from "next/server";
import Image from "next/image";
import Link from "next/link";
import { AtlasFillGrid, AtlasFrame, AtlasHero } from "@/components/atlas";
import { midnightSpecializations } from "@/lib/data/wow";
import { armorWords, classArmor } from "@/lib/data/wow/classFacts";
import { loadSpecBoards, loadSpecTiers, type SpecBoard, type SpecTier } from "@/lib/games/wow/classMeta";
import { trail } from "@/lib/routes/registry";
import { JsonLd, itemListLd } from "@/lib/seo/jsonld";
import { formatNumber } from "@/lib/format";
import { classCopy, type ClassCopy } from "./classCopy";
import { RoleFilter } from "./ClassClient";
import {
  RoleBadge, TierChip, className, classColorStyle, classHref, mythicTier, rotationHref, specHref, specName, talentsHref,
  type Locale, type SpecEntry,
} from "./ClassParts";
import styles from "./classCatalog.module.css";

const roleGroup = (role: SpecEntry["role"]) => (role === "tank" || role === "healer" ? role : "dps");

/** /wow/classes: every playable class in the game's order with its specializations as rows — role, tier, best score, talents, rotation. */
export async function ClassCatalogPage({ locale }: { locale: Locale }) {
  const copy = classCopy[locale];
  // Read the cached standings at request time, including on the first visit after a build without API access.
  await connection();
  const [tiers, boards] = await Promise.all([loadSpecTiers(), loadSpecBoards(midnightSpecializations)]);
  const bySlug = new Map<string, SpecEntry[]>();
  for (const spec of midnightSpecializations) bySlug.set(spec.classSlug, [...(bySlug.get(spec.classSlug) ?? []), spec]);
  const classes = [...bySlug.values()].sort((left, right) => left[0].classId - right[0].classId);

  return (
    <AtlasFrame lang={locale} scene="classes">
      <JsonLd data={itemListLd(copy.title, classes.map((specs) => ({ name: className(specs[0], locale), href: classHref(locale, specs[0].classSlug) })), false)} />
      <AtlasHero
        breadcrumbs={trail(locale, "classes")}
        breadcrumbsLabel={copy.breadcrumbs}
        title={copy.title}
        lede={Object.keys(boards).length || Object.keys(tiers).length ? copy.standings : copy.standingsUnavailable}
        actions={<RoleFilter target="class-roster" label={copy.roleFilter} labels={copy.filters} />}
      />
      <div className={styles.roster} id="class-roster" data-role-filter="all">
        <AtlasFillGrid as="ul" min={360} max={3}>
          {classes.map((specs) => {
            const first = specs[0];
            const name = className(first, locale);
            return (
              <section key={first.classSlug} id={first.classSlug} className={styles.classCard} style={classColorStyle(first.classKey)} aria-labelledby={`${first.classSlug}-name`}>
                <div className={styles.classHead}>
                  <Image className={styles.classIcon} src={first.classIconUrl} alt="" width={36} height={36} />
                  <h2 id={`${first.classSlug}-name`} className={styles.className}><Link prefetch={false} href={classHref(locale, first.classSlug)}>{name}</Link></h2>
                  <span className={styles.classMeta}>{armorWords[classArmor[first.classKey]][locale]}</span>
                </div>
                <ul className={styles.specRows} aria-label={copy.specsOf(name)}>
                  {specs.map((spec) => <SpecRow key={spec.slug} spec={spec} tiers={tiers[spec.slug]} board={boards[spec.slug]} locale={locale} copy={copy} />)}
                </ul>
              </section>
            );
          })}
        </AtlasFillGrid>
      </div>
    </AtlasFrame>
  );
}

function SpecRow({ spec, tiers, board, locale, copy }: { spec: SpecEntry; tiers?: SpecTier[]; board?: SpecBoard; locale: Locale; copy: ClassCopy }) {
  const tier = mythicTier(tiers);
  const name = specName(spec, locale);
  return (
    <li className={styles.specRow} data-role={roleGroup(spec.role)}>
      <Image className={styles.specIcon} src={spec.iconUrl} alt="" width={36} height={36} />
      <span className={styles.specMain}>
        <Link prefetch={false} className={styles.specName} href={specHref(locale, spec)}>{name}</Link>
        <RoleBadge role={spec.role} copy={copy} />
      </span>
      {tier ? <TierChip tier={tier.tier} label={copy.tierAria(tier.tier)} /> : null}
      {board?.top ? <span className={styles.score}><b>{formatNumber(board.top.score, locale)}</b><span>{copy.bestScore}</span></span> : null}
      <span className={styles.rowLinks}>
        <Link href={talentsHref(locale, spec.slug)} prefetch={false} aria-label={`${copy.talents}: ${name}`}>{copy.talents}</Link>
        <Link href={rotationHref(locale, spec.slug)} prefetch={false} aria-label={`${copy.rotation}: ${name}`}>{copy.rotation}</Link>
      </span>
    </li>
  );
}
