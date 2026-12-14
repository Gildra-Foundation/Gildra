import { AbilityTip, UnitFacts } from "./DungeonIntel";
import { instanceName } from "./instanceLocalization";
import { DungeonModel } from "./DungeonModel";
import { DungeonPortrait } from "../shared/dungeons/DungeonPortrait";
import { abilityImage, unitImage } from "./dungeonMedia";
import type { Lang } from "@/lib/i18n-paths";
import { ForeverPanel, foreverIconFrame, foreverPanelStyles } from "./shared";
import styles from "./dungeonGuide.module.css";

export type InstanceEnemy = { name: string; portrait?: string; ability: string; response: Record<Lang, string> };
const frame = foreverIconFrame(56);

/** Dangerous enemies between the bosses: every entry has the same build — portrait, name, ability, what to do. */
export function InstanceEnemies({ enemies, lang }: { enemies: readonly InstanceEnemy[]; lang: Lang }) {
  return <ForeverPanel>
    <ul className={styles.enemies} data-forever-cascade="">{enemies.map(enemy => <li key={enemy.name}>
      <span className={`${foreverPanelStyles.iconFrame} ${styles.portrait}`} style={frame}>
        <DungeonPortrait src={enemy.portrait || unitImage(enemy.name)} size={56} shape="framed" />
      </span>
      <div>
        <h3 className={styles.enemyName}>{instanceName(enemy.name, lang)}{" "}
          {enemy.name !== "Warpwood Pod" && <DungeonModel name={enemy.name} label={instanceName(enemy.name, lang)} lang={lang} portrait={enemy.portrait || unitImage(enemy.name)} />}
        </h3>
        <UnitFacts name={enemy.name} lang={lang} />
        <p className={styles.ability}>{enemy.ability.split(" · ").map(name => <span key={name}>
          <AbilityTip name={enemy.name} ability={name} lang={lang} advice={enemy.response[lang]} icon={abilityImage(name)} /><span>{instanceName(name, lang)}</span>
        </span>)}</p>
        <p className={styles.enemyText}>{enemy.response[lang]}</p>
      </div>
    </li>)}</ul>
  </ForeverPanel>;
}
