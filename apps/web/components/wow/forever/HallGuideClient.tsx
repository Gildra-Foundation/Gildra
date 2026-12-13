"use client";
import { useEffect } from "react";
import type { Lang } from "@/lib/i18n-paths";
import { ForeverPanel } from "./shared/ForeverPanel";
import { ForeverChips } from "./shared/ForeverTabs";
import { abilityImage, unitImage } from "./dungeonMedia";
import routes from "./map/routes.json";
import { hallEncounters } from "./hallOfThanes";
import styles from "./hallGuide.module.css";
import { InstanceMaps } from "./InstanceMaps";
import { navigateDungeon, readDungeonLocation, useDungeonLocation } from "./map/navigation";
import { revealEncounter } from "./DungeonRoute";
import { hallGuideCopy as copy } from "./hallGuideCopy";

/** The encounters of Hall of Thanes: pick one by number, the map centres on its area and the fight opens beside it. */
export function HallGuideClient({ lang }: { lang: Lang }) {
  const hall = routes["hall-of-thanes"];
  const t = copy[lang];
  const location = readDungeonLocation(useDungeonLocation());
  const selected = location.encounter !== undefined ? location.encounter - 1 : 0;
  const active = selected >= 0 && selected < hallEncounters.length ? selected : 0;
  const encounter = hallEncounters[active];
  useEffect(() => {
    if (location.encounter && location.encounter <= hallEncounters.length) revealEncounter(`#encounter-${location.encounter}`);
  }, [location.encounter]);
  return <>
    <ForeverChips className={styles.choices} label={t.encounters} chips={hallEncounters.map((boss, index) => ({
      icon: unitImage(boss.name), label: `${index + 1} · ${boss.name}`, active: active === index,
      onClick: () => { navigateDungeon(`#encounter-${index + 1}`, 1); requestAnimationFrame(() => revealEncounter(`#encounter-${index + 1}`, true)); },
    }))} />
    <div className={styles.workspace}>
      <ForeverPanel>
        <InstanceMaps selectedEncounter={active + 1} lang={lang} name="Hall of Thanes" bosses={hallEncounters.map(boss => boss.name)}
          maps={hall.maps} associations={hall.associations} />
      </ForeverPanel>
      <ForeverPanel as="article" id={`encounter-${active + 1}`} tabIndex={-1} className={styles.encounter} aria-labelledby="hall-boss-name">
        <p className={styles.area}>{encounter.area}</p>
        <h3 className={styles.name} id="hall-boss-name"><span aria-hidden="true">{active + 1}</span>{encounter.name}</h3>
        <p className={styles.note}>{encounter.preparation[lang]}</p>
        <h4>{t.enemies}</h4>
        <ul className={styles.enemies}>{encounter.enemies.map(enemy => <li key={enemy}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={unitImage(enemy)} width={48} height={48} alt="" />{enemy}</li>)}</ul>
        <h4>{t.mechanics}</h4>
        <dl className={styles.mechanics}>{encounter.mechanics.map(mechanic => <div key={mechanic.name}><dt>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={abilityImage(mechanic.name)} width={36} height={36} alt="" />{mechanic.name}<span>{t[mechanic.role]}</span></dt><dd>{mechanic.response[lang]}</dd></div>)}</dl>
      </ForeverPanel>
    </div>
  </>;
}
