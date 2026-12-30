import Link from "next/link";
import { FooterNavigation } from "@/components/atlas/FooterNavigation";
import type { CSSProperties } from "react";
import { AtlasFillGrid, AtlasFrame, AtlasHero } from "@/components/atlas";
import { p, type Lang } from "@/lib/i18n-paths";
import { trail, trailLabel } from "@/lib/routes/registry";
import { mistsClasses } from "@/lib/wow/mists/data";
import { MistsRole } from "./MistsParts";
import { mistsCopy } from "./mistsCopy";
import styles from "./mists.module.css";

/** The Mists of Pandaria Classic hub: every class with its specializations and a way into its talents. */
export function MistsHome({ lang }: { lang: Lang }) {
  const t = mistsCopy[lang];
  return <AtlasFrame lang={lang} scene="classes" footer={{ links: <FooterNavigation locale={lang} mists /> }}>
    <AtlasHero title={t.title} breadcrumbsLabel={trailLabel(lang)} breadcrumbs={trail(lang, "wow", { label: t.title })} />
    <AtlasFillGrid as="ul" min={360} max={3} className={styles.roster}>
      {mistsClasses.map(cls => <section key={cls.slug} id={cls.slug} className={styles.classCard}
        style={{ "--class-color": cls.color } as CSSProperties} aria-labelledby={`${cls.slug}-name`}>
        <div className={styles.classHead}>
          {/* eslint-disable-next-line @next/next/no-img-element -- Blizzard's icon server */}
          <img src={cls.icon} alt="" width={36} height={36} loading="lazy" decoding="async" />
          <h2 id={`${cls.slug}-name`} className={styles.className}>{cls.name[lang]}</h2>
          <Link className={styles.talentsLink} href={p(lang, `/wow/mists/talents/${cls.slug}`)} prefetch={false} aria-label={t.classTalents(cls.name[lang])}>{t.talents}</Link>
        </div>
        <ul className={styles.specRows} aria-label={t.specsOf(cls.name[lang])}>
          {cls.specs.map(spec => <li key={spec.slug} className={styles.specRow}>
            {/* eslint-disable-next-line @next/next/no-img-element -- Blizzard's icon server */}
            <img src={spec.icon} alt="" width={36} height={36} loading="lazy" decoding="async" />
            <Link className={styles.specName} href={p(lang, `/wow/mists/talents/${cls.slug}?spec=${spec.slug}`)} prefetch={false}>{spec.name[lang]}</Link>
            <MistsRole role={spec.role} label={t.roles[spec.role]} />
            <p className={styles.specText}>{spec.description[lang]}</p>
          </li>)}
        </ul>
      </section>)}
    </AtlasFillGrid>
  </AtlasFrame>;
}
