import Link from "next/link";
import { p } from "@/lib/i18n-paths";
import { AtlasBadge, AtlasFrame, AtlasHero, AtlasTimeline, formatAtlasDate, type AtlasBadgeTone } from "@/components/atlas";
import { changelog, type ChangeKind } from "./changelog";
import { whatsNewCopy } from "./whatsNewCopy";
import styles from "./whatsNew.module.css";
import { trail } from "@/lib/routes/registry";

const tone: Record<ChangeKind, AtlasBadgeTone> = { new: "accent", better: "info", fixed: "positive" };

/** Player-facing changelog of the site (roadmap item 99): dates on the left, the changes of a day in up to two columns. */
export function WhatsNewPage({ locale }: { locale: "en" | "ru" }) {
  const copy = whatsNewCopy[locale];
  return (
    <AtlasFrame lang={locale} scene="articles">
      <AtlasHero breadcrumbs={trail(locale, "whatsNew")} breadcrumbsLabel={copy.breadcrumbs} title={copy.title} />
      <AtlasTimeline className={styles.releases} entries={changelog.map((release) => ({
        id: `release-${release.date}`,
        title: <time dateTime={release.date}>{formatAtlasDate(release.date, locale)}</time>,
        children: (
          <ul className={styles.changes}>
            {release.changes.map((change) => (
              <li key={change.en}>
                <AtlasBadge tone={tone[change.kind]}>{copy.kinds[change.kind]}</AtlasBadge>
                <span>{change.href ? <Link href={p(locale, change.href)}>{change[locale]}</Link> : change[locale]}</span>
              </li>
            ))}
          </ul>
        ),
      }))} />
    </AtlasFrame>
  );
}
