"use client";
import { dungeonCopy } from "../shared/dungeons/dungeonCopy";
import type { Lang } from "@/lib/i18n-paths";
import { AtlasSegmented } from "@gildra/atlas-ui/AtlasSegmented";
import { usePartyRole } from "../shared/dungeons/useDungeonSave";
import { dungeonGuideCopy } from "./dungeonGuideCopy";
import styles from "./expedition.module.css";

export function PartyRole({ lang }: { lang: Lang }) {
  const [role, change] = usePartyRole();
  const t = dungeonGuideCopy[lang];
  return <div className={styles.party}>
    <strong>{dungeonCopy[lang].yourRole}</strong>
    <AtlasSegmented aria-label={t.role} size="sm" value={role} onValueChange={change}
      options={([ "all", "tank", "healer", "dps" ] as const).map(value => ({ value, label: t[value] }))} />
  </div>;
}
