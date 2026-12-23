"use client";

import type { CSSProperties, ReactNode } from "react";
import clsx from "clsx";
import { AtlasHidden } from "@gildra/atlas-ui/AtlasHidden";
import { AtlasTable, type AtlasColumn } from "@gildra/atlas-ui/AtlasTable";
import { listColumns, type BoardEntry } from "./tierBoardRows";
import { SpecIcon } from "./TierBoard";
import { classStyle, tierStyle } from "./tierVisuals";
import styles from "./tierWorkspace.module.css";

export type TierListLabels = {
  caption: string; rank: string; spec: string; tier: string; score: string; rate: string; maxKey: string;
  trend: string; popularity: string; popularityShort: string; dps: string; behind: string;
  rating: string; players: string; winRate: string;
};

/** The compact list for readers who want numbers: rank, spec, tier, then only the metrics this source publishes. */
export function TierList({ entries, labels, href, format, trend, busy, empty }: {
  entries: BoardEntry[];
  labels: TierListLabels;
  href: (entry: BoardEntry) => string | undefined;
  format: { compact: (value?: number) => string; number: (value: number) => string; percent: (value: number) => string; behind: (entry: BoardEntry) => string };
  trend: (value?: number, change?: "up" | "down") => ReactNode;
  busy: boolean;
  empty: ReactNode;
}) {
  if (!entries.length) return busy ? <div className={styles.boardEmpty} aria-busy="true" /> : <p className={styles.empty}>{empty}</p>;
  const columns = listColumns(entries);
  const maxScore = Math.max(...entries.map((entry) => entry.score ?? 0), 1);
  const top = Math.max(...entries.map((entry) => entry.simDps ?? 0), 1);
  const ordered = [...entries].sort((a, b) => a.rank - b.rank);

  const bar = (width: number, className?: string, style?: CSSProperties) => (
    <span className={clsx(styles.bar, className)} style={style} aria-hidden="true"><span style={{ inlineSize: `${width.toFixed(1)}%` }} /></span>
  );
  const metric = (key: string, header: string, cell: (entry: BoardEntry) => ReactNode, secondary = true): AtlasColumn<BoardEntry> =>
    ({ key, header, cell, numeric: true, className: secondary ? styles.secondary : undefined });
  const table: (AtlasColumn<BoardEntry> | false)[] = [
    { key: "rank", header: labels.rank, className: styles.colRank, cell: (entry) => entry.rank },
    { key: "spec", header: labels.spec, rowHeader: true, cell: (entry) => <SpecCell entry={entry} href={href(entry)} icon={<SpecIcon entry={entry} size={36} />} /> },
    { key: "tier", header: labels.tier, className: styles.colTier, cell: (entry) => <span className={styles.tierChip}><AtlasHidden>{labels.tier} </AtlasHidden>{entry.tier}</span> },
    columns.score && { key: "score", header: labels.score, className: styles.colScore, cell: (entry) => (
      <span className={styles.scoreInner}>{bar(entry.score ? Math.max(4, entry.score / maxScore * 100) : 0)}<b>{format.compact(entry.score)}</b></span>
    ) },
    columns.sim && { key: "sim", header: labels.dps, className: styles.colScore, cell: (entry) => (
      <span className={styles.scoreInner}>{bar(entry.simDps ? Math.max(2, entry.simDps / top * 100) : 0, styles.classBar, classStyle(entry.classSlug))}<b>{entry.simDps ? format.compact(entry.simDps) : "—"}</b></span>
    ) },
    columns.sim && metric("behind", labels.behind, format.behind),
    columns.rate && metric("rate", labels.rate, (entry) => format.compact(entry.rate)),
    columns.rating && metric("rating", labels.rating, (entry) => entry.rating !== undefined ? format.number(Math.round(entry.rating)) : "—", false),
    columns.players && metric("players", labels.players, (entry) => entry.players !== undefined ? format.number(entry.players) : "—"),
    columns.winRate && metric("winRate", labels.winRate, (entry) => entry.winRate !== undefined ? format.percent(entry.winRate) : "—"),
    columns.maxKey && metric("maxKey", labels.maxKey, (entry) => entry.maxKey ? `+${format.number(entry.maxKey)}` : "—"),
    columns.popularity && {
      key: "popularity", numeric: true, cell: (entry) => entry.popularity !== undefined ? format.percent(entry.popularity) : "—",
      header: <><span className={styles.wideOnly}>{labels.popularity}</span><abbr className={styles.narrowOnly} title={labels.popularity}>{labels.popularityShort}</abbr></>,
    },
    (columns.trend || columns.change) && metric("trend", labels.trend, (entry) => trend(entry.rankChange, entry.change), false),
  ];

  return (
    <div className={styles.tableBox} aria-busy={busy} data-loading={busy || undefined}>
      <AtlasTable label={labels.caption} columns={table.filter((column) => column !== false)} rows={ordered} rowKey={(entry) => entry.key} rowProps={(entry) => ({ style: tierStyle(entry.tier) })} />
    </div>
  );
}

/** Icon, spec and class of a row; a link when the spec has a talents page. */
export function SpecCell({ entry, href, icon }: { entry: Pick<BoardEntry, "classSlug" | "specName" | "className">; href?: string; icon: ReactNode }) {
  const name = <><span className={styles.specName}>{entry.specName}</span><span className={styles.className}>{entry.className}</span></>;
  const link = { className: styles.specLink, style: classStyle(entry.classSlug) };
  return <span className={styles.specInner}>{icon}{href ? <a href={href} {...link}>{name}</a> : <span {...link}>{name}</span>}</span>;
}
