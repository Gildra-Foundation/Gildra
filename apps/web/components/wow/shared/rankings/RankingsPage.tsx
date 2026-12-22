import type { ReactNode } from "react";
import Link from "next/link";
import { AtlasFrame, AtlasHero } from "@/components/atlas";
import type { AtlasCrumb } from "@gildra/atlas-ui/AtlasBreadcrumbs";
import { trailLabel } from "@/lib/routes/registry";
import { rankingsCopy } from "./rankingsCopy";
import styles from "./rankings.module.css";

const pages = ["meta", "leaderboard", "comps", "routes", "stats"] as const;
export type RankingsPageKey = (typeof pages)[number];

const hubArt = "/assets/wow/mythic/hub/gateway.webp";

/**
 * The one shape of the Mythic+ statistics pages: heading with the few numbers that matter beside it,
 * links to the sister pages, then the tool. A run page passes its dungeon's picture as `art`.
 */
export function RankingsPage({ locale, current, breadcrumbs, eyebrow, title, lede, emblem, facts, note, art, before, children }: {
  locale: "en" | "ru";
  current: RankingsPageKey;
  breadcrumbs: AtlasCrumb[];
  eyebrow?: ReactNode;
  title: ReactNode;
  lede?: ReactNode;
  emblem?: ReactNode;
  facts?: RankFact[];
  /** A compact line under the lede (this week's affixes). */
  note?: ReactNode;
  art?: string;
  /** Structured data in front of the heading. */
  before?: ReactNode;
  children: ReactNode;
}) {
  const copy = rankingsCopy[locale];
  const base = `${locale === "ru" ? "/ru" : ""}/wow/mythic-plus`;
  return (
    <AtlasFrame lang={locale} className={styles.page} art={art ?? hubArt} artPosition="center 30%" foot={false} dataAttributes={{ "data-mythic-hub": true }}>
      {before}
      <AtlasHero
        breadcrumbsLabel={trailLabel(locale)}
        breadcrumbs={breadcrumbs}
        toolbar={
          <nav className={styles.pages} aria-label={copy.pages}>
            {pages.map((page) => <Link key={page} className={styles.pageLink} href={`${base}/${page}`} prefetch={false} aria-current={page === current ? "page" : undefined}>{copy[page]}</Link>)}
          </nav>
        }
        eyebrow={eyebrow}
        emblem={emblem}
        emblemShape="square"
        title={title}
        lede={lede}
        actions={note}
        aside={facts?.length ? <Facts items={facts} /> : undefined}
      />
      <div className={styles.body}>{children}</div>
    </AtlasFrame>
  );
}

export type RankFact = { key: string; value: ReactNode; label: ReactNode };

/** The numbers of the heading: value over its label, side by side on every width. */
function Facts({ items }: { items: RankFact[] }) {
  return (
    <dl className={styles.facts}>
      {items.map((item) => <div key={item.key}><dt>{item.label}</dt><dd>{item.value}</dd></div>)}
    </dl>
  );
}
