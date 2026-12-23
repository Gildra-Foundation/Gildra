"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import clsx from "clsx";
import { AtlasHidden } from "@gildra/atlas-ui/AtlasHidden";
import { AtlasTable, type AtlasColumn } from "@gildra/atlas-ui/AtlasTable";
import type { Lang } from "@/lib/i18n-paths";
import type { TierEntry, TierRole } from "@/lib/platform/games/intelligence";
import { tierSourcesCopy } from "./tierSourcesCopy";
import { listParams, sourceKey, type ListQuery, type SourceSlice, type TierMode, type TierSourceSlices } from "./tierSourceKeys";
import { SpecCell } from "./TierList";
import { tierStyle } from "./tierVisuals";
import styles from "./tierWorkspace.module.css";

const ROLES = ["dps", "healer", "tank"] as const;

type ListResponse = { entries: TierEntry[]; updatedAt: string; tiersDerived?: boolean };

/** Responses shared by every mount for the page view: switching back to a tab needs no new request. */
const listCache = new Map<string, Promise<SourceSlice>>();

function loadList(query: ListQuery) {
  const key = sourceKey(query);
  let request = listCache.get(key);
  if (!request) {
    request = Promise.all(ROLES.map(async (role) => {
      const response = await fetch(`/v1/meta/wow/tier-list?${listParams(query, role)}`);
      // A role the source does not rank (no tanks in an arena list) is an empty row, not a failure.
      if (response.status === 404) return { entries: [], updatedAt: "" } satisfies ListResponse;
      if (!response.ok) throw new Error(`tier list failed (${response.status})`);
      return await response.json() as ListResponse;
    })).then((snapshots) => {
      if (snapshots.every((item) => !item.entries.length)) throw new Error("tier list is empty");
      return {
        roles: Object.fromEntries(ROLES.map((role, index) => [role, snapshots[index].entries])) as Record<TierRole, TierEntry[]>,
        updatedAt: snapshots.map((item) => item.updatedAt).filter(Boolean).sort()[0] ?? "",
        tiersDerived: snapshots.some((item) => item.tiersDerived),
      };
    }).catch((error: unknown) => {
      listCache.delete(key);
      throw error;
    });
    listCache.set(key, request);
  }
  return request;
}

/** The three role lists of one source tab. Slices rendered on the server (`initial`) are used as they are;
 *  `null` loads nothing (another tab is open). */
export function useTierList(query: ListQuery | null, initial: TierSourceSlices) {
  const key = query ? sourceKey(query) : "";
  const preloaded = key ? initial[key] : undefined;
  const [state, setState] = useState<{ key: string; data?: SourceSlice; error?: boolean }>({ key: "" });

  useEffect(() => {
    if (!query || preloaded) return;
    let live = true;
    loadList(query).then((data) => { if (live) setState({ key, data }); }).catch(() => { if (live) setState({ key, error: true }); });
    return () => { live = false; };
    // The key carries every part of the query.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, preloaded]);

  const current = preloaded ? { key, data: preloaded } : state.key === key ? state : { key };
  return { data: current.data, error: Boolean(current.error), loading: Boolean(key) && !current.data && !current.error };
}

export type CompareColumn = { source: string; status: string; tiersDerived?: boolean; entries: TierEntry[] };
export type CompareResponse = { activity: TierMode; role: TierRole; bracket?: string; updatedAt: string; columns: CompareColumn[]; consensus: TierEntry[] };

const compareCache = new Map<string, Promise<CompareResponse>>();

/** Every source's list and the consensus for one mode and role (GET /v1/meta/wow/tier-list/compare). */
export function useTierCompare(params: { mode: TierMode; role: TierRole; bracket?: string; difficulty?: string } | null) {
  const search = useMemo(() => {
    if (!params) return "";
    const query = new URLSearchParams({ activity: params.mode, role: params.role });
    if (params.mode === "pvp" && params.bracket) query.set("bracket", params.bracket);
    if (params.mode === "raid" && params.difficulty) query.set("difficulty", params.difficulty);
    return query.toString();
  }, [params]);
  const [state, setState] = useState<{ key: string; data?: CompareResponse; error?: boolean }>({ key: "" });

  useEffect(() => {
    if (!search) return;
    let request = compareCache.get(search);
    if (!request) {
      request = fetch(`/v1/meta/wow/tier-list/compare?${search}`).then(async (response) => {
        if (!response.ok) throw new Error(`comparison failed (${response.status})`);
        return await response.json() as CompareResponse;
      }).catch((error: unknown) => {
        compareCache.delete(search);
        throw error;
      });
      compareCache.set(search, request);
    }
    let live = true;
    request.then((data) => { if (live) setState({ key: search, data }); }).catch(() => { if (live) setState({ key: search, error: true }); });
    return () => { live = false; };
  }, [search]);

  const current = state.key === search ? state : { key: search };
  return { data: current.data, error: Boolean(current.error), loading: Boolean(search) && !current.data && !current.error };
}

type Spec = { specName: string; className: string; classSlug: string; specSlug: string };

/** Spec rows (consensus order) × the consensus tier and every source's own tier, with how far they agree. */
export function SourceCompare({ lang, caption, data, sourceLabel, renderSpec, specNames, href, busy }: {
  lang: Lang;
  caption: string;
  data: CompareResponse;
  sourceLabel: (source: string) => string;
  renderSpec: (entry: Spec) => ReactNode;
  specNames: (entry: TierEntry) => Spec;
  href: (entry: Spec) => string | undefined;
  busy: boolean;
}) {
  const copy = tierSourcesCopy[lang];
  const columns = data.columns;
  const rows = useMemo(() => data.consensus.map((entry) => {
    const tiers = columns.map((column) => column.entries.find((item) => item.classSlug === entry.classSlug && item.specSlug === entry.specSlug)?.tier);
    // A+ and A share a band: agreement compares the letter, against the consensus letter.
    const letters = tiers.filter((tier): tier is string => Boolean(tier)).map((tier) => tier.charAt(0));
    return { entry, spec: specNames(entry), tiers, agree: letters.filter((letter) => letter === entry.tier.charAt(0)).length, known: letters.length };
  }), [columns, data.consensus, specNames]);

  return (
    <div className={clsx(styles.tableBox, styles.compareTable)} aria-busy={busy} data-loading={busy || undefined}>
      <AtlasTable label={caption} rows={rows} rowKey={({ entry }) => `${entry.classSlug}:${entry.specSlug}`} columns={[
        { key: "rank", header: "#", className: styles.compareRank, cell: (_row, index) => index + 1 },
        { key: "spec", header: copy.spec, rowHeader: true, className: styles.compareSpec, cell: ({ spec }) => <SpecCell entry={spec} href={href(spec)} icon={renderSpec(spec)} /> },
        { key: "consensus", header: copy.consensus, className: clsx(styles.compareCol, styles.compareConsensus), cell: ({ entry }) => <TierChip strong tier={entry.tier} label={copy.consensus} /> },
        ...columns.map((column, index): AtlasColumn<(typeof rows)[number]> => ({
          key: column.source, header: sourceLabel(column.source), className: styles.compareCol,
          cell: ({ tiers }) => tiers[index] ? <TierChip tier={tiers[index]} label={sourceLabel(column.source)} /> : <span className={styles.compareNone} aria-label={copy.noTier}>—</span>,
        })),
        { key: "agree", header: copy.agreement, numeric: true, className: styles.compareAgree, cell: ({ agree, known }) => (
          <span className={styles.agreeMeter} aria-label={copy.agreeSome(agree, known)} title={copy.agreeSome(agree, known)}>
            <span className={styles.agreeTrack} aria-hidden="true"><span style={{ inlineSize: `${known ? Math.round(agree / known * 100) : 0}%` }} /></span>
            <span aria-hidden="true">{agree}/{known}</span>
          </span>
        ) },
      ]} />
    </div>
  );
}

const TierChip = ({ tier, label, strong }: { tier: string; label: string; strong?: boolean }) => (
  <span className={clsx(styles.tierChip, strong && styles.tierChipStrong)} style={tierStyle(tier)}><AtlasHidden>{label} </AtlasHidden>{tier}</span>
);
