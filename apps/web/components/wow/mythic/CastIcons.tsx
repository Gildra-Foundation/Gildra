import type { ComponentType } from "react";
import type { AtlasIconProps } from "@gildra/atlas-ui/icons/AtlasIcon";
import { DamageIcon, DefensiveIcon, DispelIcon, DodgeIcon, HealerIcon, InterruptIcon, PurgeIcon, StopIcon, TankIcon } from "@gildra/atlas-ui/icons/game";
import { Crosshair, Skull, Sparkles, ShoppingBag } from "lucide-react";
import { ResilientImage } from "@/components/media/ResilientImage";
import type { CastAction, CastRole } from "./dungeonPage.types";
import type { DungeonPageCopy } from "./dungeonPageCopy";
import styles from "./dungeonPage.module.css";

export const actionIcons: Record<CastAction, ComponentType<AtlasIconProps>> = {
  interrupt: InterruptIcon, stop: StopIcon, dispel: DispelIcon, purge: PurgeIcon, focus: Crosshair, dodge: DodgeIcon, defend: DefensiveIcon,
};
export const roleIcons = { tank: TankIcon, healer: HealerIcon, dps: DamageIcon } as const;

/** What to do about a cast, and whose job it is when it isn't everyone's. */
export function CastDuty({ action, role, copy }: { action: CastAction; role?: CastRole; copy: DungeonPageCopy }) {
  const Icon = actionIcons[action];
  return <span className={styles.duty} data-action={action}><Icon size={16} aria-hidden="true" />{copy.actions[action]}{role && role !== "all" ? ` · ${copy.roles[role]}` : ""}</span>;
}

export function SpellIcon({ src, size = 32, item = false }: { src?: string; size?: number; item?: boolean }) {
  const Fallback = item ? ShoppingBag : Sparkles;
  return <ResilientImage className={styles.icon} src={src} alt="" width={size} height={size} loading="lazy" fallback={<Fallback className={styles.icon} size={size} aria-hidden="true" />} />;
}

/** Keep an enemy marker when a portrait is unavailable. */
export function UnitPortrait({ src, name, size = 40 }: { src?: string; name: string; size?: number }) {
  return <ResilientImage className={styles.portrait} src={src} alt="" width={size} height={size} loading="lazy"
    fallback={<span className={styles.portrait} style={{ width: size, height: size }} aria-hidden="true" title={name}><Skull size={size * 0.65} /></span>} />;
}
