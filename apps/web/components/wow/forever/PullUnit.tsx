import { ChevronDown } from "lucide-react";
import { BossIcon } from "@gildra/atlas-ui/icons/game";
import type { Lang } from "@/lib/i18n-paths";
import type { PartyRole } from "../shared/dungeons/useDungeonSave";
import { DungeonPortrait } from "../shared/dungeons/DungeonPortrait";
import { UnitFacts } from "./DungeonIntel";
import { DungeonModel } from "./DungeonModel";
import { DungeonCasts } from "./DungeonCasts";
import { Formation } from "./Formation";
import { dungeonLayouts } from "./formationCopy";
import { dungeonGuideCopy } from "./dungeonGuideCopy";
import type { Stop } from "./map/pullModel";
import styles from "./pullUnit.module.css";

type Props = {
  unit: Stop["units"][number]; lang: Lang; role: PartyRole;
  /** Number of the boss in the journal: its row below the map has the tactics and the loot. */
  boss?: number;
  notes?: string[]; open?: boolean; closeMap?: () => void;
};

/** One enemy of a pull; the first one is open. */
export function PullUnit({ unit, lang, role, boss, notes = [], open, closeMap }: Props) {
  return <details className={styles.unit} data-unit={unit.name} open={open}>
    <summary className={styles.head}>
      <DungeonPortrait src={unit.portrait} size={44} shape="square" />
      <span className={styles.name}>{boss ? <BossIcon size={16} /> : null}{unit.count > 1 ? `${unit.count} × ` : ""}{unit.label}</span>
      <ChevronDown className={styles.arrow} size={16} aria-hidden="true" />
    </summary>
    <div className={styles.body}>
      {notes.map(note => <p key={note}>{note}</p>)}
      <UnitFacts unit={unit} lang={lang} role={role} />
      {boss ? <>
        <Formation lang={lang} layout={[dungeonLayouts[unit.name]]} />
        <DungeonCasts boss={unit.name} lang={lang} />
      </> : null}
      <div className={styles.links}>
        {unit.name !== "Warpwood Pod" && <DungeonModel name={unit.name} label={unit.label} lang={lang} portrait={unit.portrait} />}
        {boss ? <a href={`#encounter-${boss}`} onClick={closeMap}>{dungeonGuideCopy[lang].bossLoot}</a> : null}
      </div>
    </div>
  </details>;
}
