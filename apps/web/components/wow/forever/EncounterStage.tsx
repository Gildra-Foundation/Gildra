"use client";
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { settle } from "@gildra/atlas-ui/motion";
import { BossStrip } from "../shared/BossStrip";
import styles from "./encounters.module.css";

const bossOf = (hash: string) => Number(/^#encounter-(\d+)$/.exec(hash)?.[1] ?? 0);

/** A phone comes to the strip of names over the boss, a wide screen to the boss itself. */
function goTo(row: HTMLElement) {
  const strip = row.parentElement?.previousElementSibling;
  (strip?.getClientRects().length ? strip : row).scrollIntoView({ block: "start" });
}

/**
 * The bosses of a dungeon: one under another on a wide screen; on a phone one at a time under a strip
 * of names, like the bosses of a raid. All of them stay in the page's HTML.
 */
export function EncounterStage({ label, bosses }: { label: string; bosses: { name: string; loot: boolean; row: ReactNode }[] }) {
  const [current, setCurrent] = useState(1);
  const list = useRef<HTMLOListElement>(null);
  const before = useRef(current);
  // A link to a boss from the route, a pull or another page opens it; a hidden row has no place to scroll to until then.
  const follow = useRef(false);
  useEffect(() => {
    const open = () => {
      const boss = bossOf(window.location.hash);
      if (!boss || boss > bosses.length) return;
      follow.current = true;
      setCurrent(boss);
      const row = list.current?.children[boss - 1] as HTMLElement | undefined;
      if (before.current === boss && row) goTo(row);
    };
    open();
    window.addEventListener("hashchange", open);
    return () => window.removeEventListener("hashchange", open);
  }, [bosses.length]);
  useLayoutEffect(() => {
    if (before.current === current) return;
    before.current = current;
    const row = list.current?.children[current - 1] as HTMLElement | undefined;
    if (!row) return;
    if (follow.current) goTo(row);
    else settle(row);
    follow.current = false;
  }, [current]);
  return <>
    {bosses.length > 1 ? <div className={styles.strip}>
      <BossStrip label={label} current={String(current)} items={bosses.map(({ name }, index) => ({ id: String(index + 1), href: `#encounter-${index + 1}`, name }))}
        onSelect={(id, event) => { event.preventDefault(); setCurrent(Number(id)); }} />
    </div> : null}
    <ol ref={list} className={styles.bosses}>{bosses.map(({ name, loot, row }, index) =>
      <li key={name} id={`encounter-${index + 1}`} className={styles.boss} data-loot={loot ? "" : undefined} data-away={index + 1 === current ? undefined : ""}>{row}</li>)}</ol>
  </>;
}
