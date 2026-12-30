"use client";

import { createContext, useCallback, useContext, useLayoutEffect, useState, type ReactNode } from "react";
import type { Lang } from "@/lib/i18n-paths";
import { searchCopy } from "./searchCopy";

const ExtraCount = createContext(0);
const ReportExtra = createContext<(game: string, count: number) => void>(() => {});

/** A search can stream one list per game. Only rows appended to those lists
 * (including rows restored from session storage) change the initial count. */
export function SearchCounts({ children }: { children: ReactNode }) {
  const [extras, setExtras] = useState<Record<string, number>>({});
  const report = useCallback((game: string, count: number) => {
    setExtras((previous) => (previous[game] ?? 0) === count ? previous : { ...previous, [game]: count });
  }, []);
  const extra = Object.values(extras).reduce((total, count) => total + count, 0);
  return <ReportExtra.Provider value={report}><ExtraCount.Provider value={extra}>{children}</ExtraCount.Provider></ReportExtra.Provider>;
}

export function useExtraRows(game: string, extra: number) {
  const report = useContext(ReportExtra);
  useLayoutEffect(() => {
    report(game, extra);
    return () => report(game, 0);
  }, [game, extra, report]);
}

export function SearchShownCount({ lang, initial, query }: { lang: Lang; initial: number; query: string }) {
  const count = initial + useContext(ExtraCount);
  return searchCopy[lang].resultsFor(count, query);
}
