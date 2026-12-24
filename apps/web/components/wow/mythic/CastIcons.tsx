import type { ComponentType } from "react";
import type { AtlasIconProps } from "@gildra/atlas-ui/icons/AtlasIcon";
import { DamageIcon, DefensiveIcon, DispelIcon, DodgeIcon, HealerIcon, InterruptIcon, PurgeIcon, StopIcon, TankIcon } from "@gildra/atlas-ui/icons/game";
import { Crosshair } from "lucide-react";
import type { CastAction, CastRole } from "./dungeonPage.types";
import type { DungeonPageCopy } from "./dungeonPageCopy";
import styles from "./dungeonPage.module.css";

const actionIcons: Record<CastAction, ComponentType<AtlasIconProps>> = {
  interrupt: InterruptIcon, stop: StopIcon, dispel: DispelIcon, purge: PurgeIcon, focus: Crosshair, dodge: DodgeIcon, defend: DefensiveIcon,
};
export const roleIcons = { tank: TankIcon, healer: HealerIcon, dps: DamageIcon } as const;

/** What to do about a cast, and whose job it is when it isn't everyone's. */
export function CastDuty({ action, role, copy }: { action: CastAction; role?: CastRole; copy: DungeonPageCopy }) {
  const Icon = actionIcons[action];
  return <span className={styles.duty} data-action={action}><Icon size={16} aria-hidden="true" />{copy.actions[action]}{role && role !== "all" ? ` · ${copy.roles[role]}` : ""}</span>;
}
