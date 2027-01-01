import Link from "next/link";
import { FooterNavigation } from "@/components/atlas/FooterNavigation";
import type { CSSProperties } from "react";
import { AtlasFrame, AtlasHero, AtlasShareButton } from "@/components/atlas";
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
    {mistsClasses.map(cls => {
      const props = { className: styles.classPick, style: { "--class-color": cls.color } as CSSProperties, title: cls.name[lang] };
      const label = <>
        {/* eslint-disable-next-line @next/next/no-img-element -- Blizzard's icon server */}
        <img src={cls.icon} alt="" width={24} height={24} decoding="async" />
        <span>{cls.name[lang]}</span>
      </>;
      // A link to the bare class URL would discard the build before Share reads it.
      return cls.slug === current ? <span key={cls.slug} {...props} aria-current="page">{label}</span>
        : <Link key={cls.slug} {...props} href={p(lang, `/wow/mists/talents/${cls.slug}`)} prefetch={false}>{label}</Link>;
    })}
  </nav>;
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
  return <AtlasFrame lang={lang} scene="classes" footer={{ links: <FooterNavigation locale={lang} mists /> }}>
    <AtlasHero title={title} breadcrumbsLabel={trailLabel(lang)}
      breadcrumbs={trail(lang, "wow", { label: t.title, href: p(lang, "/wow/mists") }, { label: title })} />
    <ClassPicker lang={lang} current={cls.slug} />
    <MistsCalculator key={cls.slug} cls={forCalculator(cls, lang)} initial={build}
      copy={{ spec: t.spec, level: t.level, tiers: t.tiers, reset: t.reset, repair: t.repair,
        invalidSpec: t.invalidSpec, extraTalents: t.extraTalents, accept: t.accept, choose: t.choose, remove: t.remove }}
      share={<AtlasShareButton title={`${title} — ${t.title}`} locale={lang} />} />
  </AtlasFrame>;
}
