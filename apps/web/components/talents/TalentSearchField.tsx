import { memo, startTransition, useEffect, useState } from "react";
import { Search, X } from "lucide-react";
import type { TalentCalculatorCopy } from "./talentCalculatorCopy";
import bench from "./talentWorkbench.module.css";

/** Keeps the typed text to itself: the trees dim a moment after the typing stops. */
export const TalentSearchField = memo(function TalentSearchField({ count, copy, onQueryChange, onFind }: { count: number; copy: TalentCalculatorCopy; onQueryChange: (value: string) => void; onFind: (value: string) => void }) {
  const [value, setValue] = useState("");

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      startTransition(() => onQueryChange(value));
    }, 250);
    return () => window.clearTimeout(timeout);
  }, [onQueryChange, value]);

  return <div className={bench.search} role="search">
    <label htmlFor="tc-search-input"><Search aria-hidden="true" /><span className="sr-only">{copy.searchTalents}</span></label>
    <input id="tc-search-input" type="search" value={value} onChange={(event) => setValue(event.target.value)} onKeyDown={(event) => {
      if (event.nativeEvent.isComposing) return;
      if (event.key === "Escape" && value) { event.preventDefault(); setValue(""); }
      if (event.key === "Enter" && value.trim()) { event.preventDefault(); onFind(value); }
    }} placeholder={copy.searchPlaceholder} autoComplete="off" />
    {value ? <output aria-live="polite">{count}</output> : null}
    {value ? <button type="button" aria-label={copy.clearSearch} onClick={() => setValue("")}><X aria-hidden="true" /></button> : null}
  </div>;
});
