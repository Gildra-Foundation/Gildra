import Link from "next/link";
import type { CSSProperties } from "react";
import { AtlasFillGrid, AtlasFrame, AtlasHero, AtlasShareButton } from "@/components/atlas";
import { p, type Lang } from "@/lib/i18n-paths";
import { trail, trailLabel } from "@/lib/routes/registry";
import { mistsClasses } from "@/lib/wow/mists/data";
import type { MistsBuild, MistsClass } from "@/lib/wow/mists/types";
import { MistsCalculator, type CalculatorClass } from "./MistsCalculator";
import { mistsCopy } from "./mistsCopy";
import styles from "./mists.module.css";

/** The other classes above a calculator: one strip, the current class marked. */
function ClassPicker({ lang, current }: { lang: Lang; current: string }) {
  return <nav className={styles.classPicker} aria-label={mistsCopy[lang].classes}>
    {mistsClasses.map(cls => <Link key={cls.slug} href={p(lang, `/wow/mists/talents/${cls.slug}`)} prefetch={false}
      className={styles.classPick} style={{ "--class-color": cls.color } as CSSProperties} title={cls.name[lang]}
      aria-current={cls.slug === current ? "page" : undefined}>
      {/* eslint-disable-next-line @next/next/no-img-element -- Blizzard's icon server */}
      <img src={cls.icon} alt="" width={24} height={24} decoding="async" />
      <span>{cls.name[lang]}</span>
    </Link>)}
  </nav>;
}

const crumbs = (lang: Lang, ...tail: { label: string; href?: string }[]) =>
  trail(lang, "wow", { label: mistsCopy[lang].title, href: p(lang, "/wow/mists") }, ...tail);

/** /wow/mists/talents: choose a class or go straight to a specialization. */
export function MistsTalentIndex({ lang }: { lang: Lang }) {
  const t = mistsCopy[lang];
  return <AtlasFrame lang={lang} scene="classes">
    <AtlasHero title={t.calculator} breadcrumbsLabel={trailLabel(lang)} breadcrumbs={crumbs(lang, { label: t.talents })} />
    <AtlasFillGrid as="ul" min={300} max={4} className={styles.roster}>
      {mistsClasses.map(cls => <section key={cls.slug} className={styles.classCard} style={{ "--class-color": cls.color } as CSSProperties}>
        <div className={styles.classHead}>
          {/* eslint-disable-next-line @next/next/no-img-element -- Blizzard's icon server */}
          <img src={cls.icon} alt="" width={36} height={36} decoding="async" />
          <h2 className={styles.className}><Link href={p(lang, `/wow/mists/talents/${cls.slug}`)} prefetch={false}>{cls.name[lang]}</Link></h2>
        </div>
        <ul className={styles.specLinks} aria-label={t.specsOf(cls.name[lang])}>
          {cls.specs.map(spec => <li key={spec.slug}><Link href={p(lang, `/wow/mists/talents/${cls.slug}?spec=${spec.slug}`)} prefetch={false}>
            {/* eslint-disable-next-line @next/next/no-img-element -- Blizzard's icon server */}
            <img src={spec.icon} alt="" width={24} height={24} decoding="async" />{spec.name[lang]}
          </Link></li>)}
        </ul>
      </section>)}
    </AtlasFillGrid>
  </AtlasFrame>;
}

/** Only what the calculator shows, in the page's language. */
function forCalculator(cls: MistsClass, lang: Lang): CalculatorClass {
  return {
    slug: cls.slug,
    color: cls.color,
    specs: cls.specs.map(spec => ({ slug: spec.slug, name: spec.name[lang], icon: spec.icon })),
    tiers: cls.tiers.map(tier => ({
      level: tier.level,
      talents: tier.talents.map(talent => ({
        name: talent.name[lang],
        icon: talent.icon,
        meta: [talent.cost, talent.range, talent.castTime, talent.cooldown].flatMap(line => line ? [line[lang]] : []),
        description: talent.description[lang],
      })),
    })),
  };
}

/** /wow/mists/talents/<class>: the calculator, the build in the address. */
export function MistsClassTalentsPage({ lang, cls, build }: { lang: Lang; cls: MistsClass; build: MistsBuild }) {
  const t = mistsCopy[lang];
  const title = t.classTalents(cls.name[lang]);
  return <AtlasFrame lang={lang} scene="classes">
    <AtlasHero title={title} breadcrumbsLabel={trailLabel(lang)}
      breadcrumbs={crumbs(lang, { label: t.talents, href: p(lang, "/wow/mists/talents") }, { label: cls.name[lang] })}
      actions={<AtlasShareButton title={`${title} — ${t.title}`} locale={lang} />} />
    <ClassPicker lang={lang} current={cls.slug} />
    <MistsCalculator cls={forCalculator(cls, lang)} initial={build}
      copy={{ spec: t.spec, level: t.level, tiers: t.tiers, reset: t.reset }} />
  </AtlasFrame>;
}
