import { SpellIcon } from "./PictureIcons";
import type { PullMechanic } from "./mdtPullIntel";
import { mechanicEffect, mechanicKind, toolsForMechanic, type PlayerSpec } from "./playerTools";
import { playerToolsCopy } from "./playerToolsCopy";
import type { TalentSpellSelection } from "./mythicTalentImport";
import styles from "./talentBuilds.module.css";

export function PlayerSpellAdvice({ spec, mechanic, locale, selectedSpells }: { spec: PlayerSpec; mechanic: PullMechanic; locale: "ru" | "en"; selectedSpells?: TalentSpellSelection }) {
  const kind = mechanicKind(mechanic);
  if (!kind) return null;
  const t = playerToolsCopy[locale];
  const effect = mechanicEffect(mechanic);
  const options = toolsForMechanic(spec, mechanic, selectedSpells);
  const missing = selectedSpells ? t.notInBuild : kind === "interrupt" ? t.noInterrupt : kind === "stop" ? t.noStop : !effect ? t.noEffect : t.noDispel;
  return <div className={styles.playerAdvice} data-testid="player-spell-advice" data-action={kind} data-effect={effect}>
    <b>{kind === "defend" ? t.personal : t.tools}{effect && (kind === "dispel" || kind === "purge") ? ` · ${t.effects[effect]}` : ""}</b>
    {options.length ? <ul>{options.map(option => <li key={option.spell.id} data-player-spell={option.spell.id}>
      <div className={styles.playerSpell}><SpellIcon src={option.spell.iconUrl} size={28} /><span>{option.spell.name[locale]}</span></div>
      {option.talents.map(talent => <small key={talent.id}>{selectedSpells ? t.selectedTalent : t.talent}: {talent.name[locale]}</small>)}
      {option.note && <small>{option.note[locale]}</small>}
    </li>)}</ul> : <p data-testid="player-spell-unavailable">{missing}</p>}
  </div>;
}
