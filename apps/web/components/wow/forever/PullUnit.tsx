import type { Lang } from "@/lib/i18n-paths";
import type { PartyRole } from "../shared/dungeons/useDungeonSave";
import { DungeonPortrait } from "../shared/dungeons/DungeonPortrait";
import { mapCopy } from "../shared/dungeons/foreverMap/mapCopy";
import styles from "../shared/dungeons/foreverMap/map.module.css";
import { dungeonText } from "../shared/dungeons/dungeonCopy";
import { AbilityTip, UnitFacts } from "./DungeonIntel";
import { DungeonModel } from "./DungeonModel";
import { DungeonCasts } from "./DungeonCasts";
import { Formation } from "./Formation";
import { dungeonLayouts } from "./formationCopy";
import { dungeonGuideCopy } from "./dungeonGuideCopy";
import { TacticBrief } from "./TacticBrief";
import { bossLootQuery } from "./lootSource";
import { updateGuide } from "./guideQuery";
import type { Stop } from "./map/pullModel";

export type Fight = { notes: string[]; source: string; count: number };
type Props = {
  unit: Stop["units"][number]; lang: Lang; role: PartyRole;
  fight?: Fight; plan?: string[]; closeMap?: () => void;
};

export function PullUnit({ unit, lang, role, fight, plan = [], closeMap }: Props) {
  const c = dungeonGuideCopy[lang];
  const skills = unit.skills.slice().sort((a,b) => Number(b.roles.includes(role)) - Number(a.roles.includes(role)));
  const abilities = skills.map(skill => <div key={skill.label} className={styles.skill} data-match={skill.roles.includes(role)}>
    <strong>
      {skill.icons.map((icon, i) => <AbilityTip key={i} name={unit.name} ability={skill.ability.split(" · ")[i]} lang={lang} advice={skill.advice} icon={icon} />)}
      <span>{skill.label}</span>
    </strong>
    <p>{skill.advice}</p>
  </div>);
  return <section>
    <h4><DungeonPortrait src={unit.portrait} size={48} shape="circle" />{unit.count > 1 && `${unit.count} × `}{unit.label}
      {unit.name !== "Warpwood Pod" && <DungeonModel name={unit.name} label={unit.label} lang={lang} portrait={unit.portrait} />}
    </h4>
    <UnitFacts name={unit.name} lang={lang} />
    {fight && <details className={styles.extra} data-fight="">
      <summary>{mapCopy[lang].fight}</summary>
      {fight.notes.map(note => <p key={note}>{note}</p>)}
      <Formation lang={lang} layout={[dungeonLayouts[unit.name]]} />
      <DungeonCasts boss={unit.name} lang={lang} />
      {fight.source ? <a href={`?lootFrom=${encodeURIComponent(fight.source)}#loot`} onClick={event => {
        if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        closeMap?.();
        updateGuide(bossLootQuery(fight.source), "loot");
        requestAnimationFrame(() => document.getElementById("loot")?.scrollIntoView());
      }}>{c.bossLoot} · {fight.count} ↓</a> : <small>{c.loot} · {dungeonText(lang === "ru").noVerifiedData}</small>}
    </details>}
    {fight ? <TacticBrief title={unit.label} lang={lang} lines={[...plan, ...skills.map(s => s.label + " — " + s.advice), ...fight.notes]}
      briefLines={skills.map(s => s.label + " — " + s.advice)}>{abilities}</TacticBrief> : abilities}
  </section>;
}
