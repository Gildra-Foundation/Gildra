"use client";
import { lessMotion } from "@gildra/atlas-ui/motionPreference";
import { DungeonPortrait } from "../shared/dungeons/DungeonPortrait";
import type { Lang } from "@/lib/i18n-paths";
import type { DungeonGuide } from "./dungeonGuides";
import styles from "./dungeonGuide.module.css";
import mapStyles from "../shared/dungeons/foreverMap/map.module.css";
import { navigateDungeon, readDungeonLocation, useDungeonLocation } from "./map/navigation";
import { mapCopy } from "../shared/dungeons/foreverMap/mapCopy";

export function revealEncounter(hash: string, focus = false) {
  if (!/^#encounter-\d+$/.test(hash)) return;
  const target = document.getElementById(hash.slice(1));
  if (!target) return;
  const disclosure = target.querySelector("details");
  if (disclosure) disclosure.open = true;
  if (focus) target.focus({ preventScroll: true });
  target.scrollIntoView({ block: "start", behavior: lessMotion() ? "instant" : "smooth" });
}

/** A boss as the route names it: the guide's name is the key, the label is what the page shows. */
export type RouteBoss = { name: string; label: string; portrait?: string };

/** The way through the dungeon as numbered steps beside the map; each step names the bosses it leads to. */
export function DungeonRoute({ steps, bosses, lang }: { steps: (NonNullable<DungeonGuide["route"]>[number] & { pull?: number; floor?: number })[]; bosses: RouteBoss[]; lang: Lang }) {
  const url = useDungeonLocation();
  const location = readDungeonLocation(url);
  const pull = Number(url.split("#pull-")[1]);
  const names = bosses.map(boss => boss.name);
  return <ol className={styles.route} data-forever-cascade="">{steps.map((step, index) => <li key={step.title.en} id={`route-${index + 1}`} className={`${styles.step} ${mapStyles.step}`} data-active={step.pull === pull || location.route === index + 1 || (location.encounter !== undefined && step.bosses.includes(names[location.encounter - 1]))}>
    <span className={styles.stepNumber} aria-hidden="true">{index + 1}</span>
    <h4><a href={step.pull ? `#pull-${step.pull}` : `#route-${index + 1}`} aria-label={`${mapCopy[lang].step}: ${step.title[lang]}`} onClick={event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      navigateDungeon(event.currentTarget.hash, step.floor);
      if (step.pull) document.getElementById("map")?.scrollIntoView();
    }}>{step.title[lang]}</a></h4>
    {step.description[lang] && <p>{step.description[lang]}</p>}
    <ul className={styles.routeBosses}>{step.bosses.map(name => {
      const index = names.indexOf(name);
      if (index < 0) return <li key={name}><span className={styles.routeBoss}>{name}</span></li>;
      const boss = bosses[index];
      const href = `#encounter-${index + 1}`;
      return <li key={name}><a className={styles.routeBoss} href={href} onClick={event => {
        if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
        // The address and the step's mark change together, whatever the browser does with the anchor.
        event.preventDefault(); navigateDungeon(href); revealEncounter(href, true);
      }}>
        {boss.portrait && <DungeonPortrait src={boss.portrait} size={28} shape="circle" />}{boss.label}
      </a></li>;
    })}</ul>
  </li>)}</ol>;
}
