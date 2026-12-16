import { ChevronDown, Gem, ScrollText, Skull } from "lucide-react";
import type { Lang } from "@/lib/i18n-paths";
import type { PartyRole } from "../shared/dungeons/useDungeonSave";
import { DungeonPortrait } from "../shared/dungeons/DungeonPortrait";
import { UnitFacts } from "./DungeonIntel";
import { DungeonModel } from "./DungeonModel";
import { DungeonCasts } from "./DungeonCasts";
import { Formation } from "./Formation";
import { dungeonLayouts } from "./formationCopy";
import { dungeonGuideCopy } from "./dungeonGuideCopy";
import { bossLootQuery } from "./lootSource";
import { updateGuide } from "./guideQuery";
import type { Stop } from "./map/pullModel";
import styles from "./pullUnit.module.css";

export type Fight = { notes: string[]; source: string; count: number };
type Props = {
  unit: Stop["units"][number]; lang: Lang; role: PartyRole;
  fight?: Fight; plan?: string[]; closeMap?: () => void; otherBoss?: number;
};

export function PullUnit({ unit, lang, role, fight, plan = [], closeMap, otherBoss }: Props) {
  const notes = [...new Set([...plan, ...(fight?.notes ?? [])].filter(Boolean))];
  return <details className={styles.unit} data-unit={unit.name} data-other-boss={otherBoss} data-fight={fight ? "" : undefined}>
    <summary className={styles.head}>
      <span className={styles.face}>
        <DungeonPortrait src={unit.portrait} size={44} shape="circle" />
        {unit.count > 1 && <b>×{unit.count}</b>}
      </span>
      <span className={styles.name}>{fight && <Skull size={15} aria-hidden="true" />}{unit.label}</span>
      <ChevronDown className={styles.arrow} size={16} aria-hidden="true" />
    </summary>
    <div className={styles.body}>
      {unit.name !== "Warpwood Pod" && <DungeonModel name={unit.name} label={unit.label} lang={lang} portrait={unit.portrait} />}
      <UnitFacts unit={unit} lang={lang} role={role} />
      {notes.map(note => <p key={note} className={styles.note}><ScrollText size={16} aria-hidden="true" />{note}</p>)}
      {fight && <>
        <Formation lang={lang} layout={[dungeonLayouts[unit.name]]} />
        <DungeonCasts boss={unit.name} lang={lang} />
        {fight.source && <a className={styles.loot} href={`?lootFrom=${encodeURIComponent(fight.source)}#loot`} onClick={event => {
          if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
          event.preventDefault();
          closeMap?.();
          updateGuide(bossLootQuery(fight.source), "loot");
          requestAnimationFrame(() => document.getElementById("loot")?.scrollIntoView());
        }}><Gem size={16} aria-hidden="true" />{dungeonGuideCopy[lang].bossLoot} · {fight.count}</a>}
      </>}
    </div>
  </details>;
}
