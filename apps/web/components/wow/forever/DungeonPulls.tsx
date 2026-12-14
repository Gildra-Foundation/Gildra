"use client";
import { dungeonCopy } from "../shared/dungeons/dungeonCopy";
import { navigateDungeon } from "./map/navigation";
import { instanceName } from "./instanceLocalization";
import { DungeonModel } from "./DungeonModel";
import { DungeonPortrait } from "../shared/dungeons/DungeonPortrait";
import type { Lang } from "@/lib/i18n-paths";
import { unitImage } from "./dungeonMedia";
import styles from "./dungeonGuide.module.css";

import type { Pull } from "./map/pullNotes";

export function DungeonPulls({ pulls, lang, positions = [], roster = [] }: { positions?: number[]; roster?: { name: string; portrait?: string }[]; pulls: Pull[]; lang: Lang }) {
  return <ul className={styles.pulls} data-forever-cascade="">{pulls.map((pull, i) => <li key={pull.en}>
    <ul className={styles.routeBosses}>{pull.enemies.map(name => <li className={styles.routeBoss} key={name}>
      <DungeonPortrait src={roster.find(unit => unit.name === name)?.portrait || unitImage(name)} size={40} shape="circle" />{instanceName(name, lang)}
      <DungeonModel name={name} label={instanceName(name, lang)} lang={lang}
        portrait={roster.find(unit => unit.name === name)?.portrait || unitImage(name)} />
    </li>)}</ul>
    <p>{pull[lang]} {!!positions[i] && <a href={`#pull-${positions[i]}`} onClick={event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      navigateDungeon(event.currentTarget.hash);
      document.getElementById("map")?.scrollIntoView();
    }}>{dungeonCopy[lang].pull} {positions[i]} ↑</a>}</p>
  </li>)}</ul>;
}
