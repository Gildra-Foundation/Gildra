"use client";

import { useEffect, useState, type ReactNode } from "react";
import { Search } from "lucide-react";
import { AtlasButton } from "@gildra/atlas-ui/AtlasButton";
import { AtlasInput, AtlasSelect } from "@gildra/atlas-ui/AtlasField";
import type { Lang } from "@/lib/i18n-paths";
import type { CastAction } from "./dungeonPage.types";
import { dungeonPageCopy } from "./dungeonPageCopy";
import styles from "./dungeonPage.module.css";

type Row = { id: number; text: string; actions: CastAction[]; node: ReactNode };

/** Search and "what to do" over server-rendered rows: the filter hides them, all of them stay in the page. */
export function EnemyFilter({ rows, locale }: { rows: Row[]; locale: Lang }) {
  const copy = dungeonPageCopy[locale];
  const [query, setQuery] = useState(""), [action, setAction] = useState<CastAction | "">("");
  const [all, setAll] = useState(false);
  const term = query.trim().toLocaleLowerCase(locale);
  const matches = (row: Row) => row.text.includes(term) && (!action || row.actions.includes(action));
  const found = rows.filter(matches).length;

  // A link to an enemy (#npc-188244) shows its row even if the list is short or filtered.
  useEffect(() => {
    const follow = () => {
      const id = location.hash.match(/^#npc-(\d+)$/)?.[1];
      if (!id) return;
      setQuery(""); setAction(""); setAll(true);
      requestAnimationFrame(() => document.getElementById(`npc-${id}`)?.scrollIntoView({ block: "start" }));
    };
    const frame = requestAnimationFrame(follow);
    window.addEventListener("hashchange", follow);
    return () => { cancelAnimationFrame(frame); window.removeEventListener("hashchange", follow); };
  }, []);

  return <>
    <div className={styles.filters}>
      <AtlasInput type="search" icon={<Search />} value={query} onChange={(event) => setQuery(event.target.value)} placeholder={copy.searchEnemies} aria-label={copy.searchEnemies} />
      <AtlasSelect aria-label={copy.actionFilter} value={action} onChange={(event) => setAction(event.target.value as CastAction | "")}>
        <option value="">{copy.allActions}</option>
        {Object.entries(copy.actions).filter(([key]) => rows.some((row) => row.actions.includes(key as CastAction))).map(([key, text]) => <option key={key} value={key}>{text}</option>)}
      </AtlasSelect>
    </div>
    {!found ? <p role="status" className={styles.quiet}>{copy.noEnemies}</p> : null}
    <ul className={styles.enemies} data-short={(!all && !term && !action) || undefined}>
      {rows.map((row) => <li key={row.id} id={`npc-${row.id}`} hidden={!matches(row)}>{row.node}</li>)}
    </ul>
    {!all && !term && !action && rows.length > 5 ? <AtlasButton className={styles.showAll} data-wide={rows.length > 14 || undefined} onClick={() => setAll(true)}>{copy.showAll(rows.length)}</AtlasButton> : null}
  </>;
}
