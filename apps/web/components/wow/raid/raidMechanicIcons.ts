import {
  AddsIcon, BloodlustIcon, DefensiveIcon, DispelIcon, DodgeIcon, FrontalIcon, HealerIcon, InterruptIcon, StackIcon, SpreadIcon, StopIcon, TankIcon, MeleeIcon, RangedIcon, DamageIcon,
} from "@gildra/atlas-ui/icons/game";
import { ArrowUpFromLine, MapPin, Repeat2, UsersRound } from "lucide-react";
import type { ComponentType } from "react";
import type { RouteAction } from "./midnightRaidRoutes";
import type { RaidMechanicTag } from "./raidGuideTags";
import type { GuideRole } from "./raidGuideTypes";

type Icon = ComponentType<{ size?: number }>;

export const mechanicIcons: Record<RaidMechanicTag, Icon> = {
  interrupt: InterruptIcon, stun: StopIcon, dispel: DispelIcon, dodge: DodgeIcon, spread: SpreadIcon, moveOut: ArrowUpFromLine, soak: UsersRound, stack: StackIcon,
  position: MapPin, adds: AddsIcon, tank: TankIcon, swap: Repeat2, frontal: FrontalIcon, heal: HealerIcon, defensive: DefensiveIcon, burst: BloodlustIcon,
};
export const roleIcons: Record<GuideRole | "dps", Icon> = { tank: TankIcon, healer: HealerIcon, melee: MeleeIcon, ranged: RangedIcon, dps: DamageIcon };
export const pullActionIcons: Record<RouteAction, Icon> = { interrupt: InterruptIcon, stop: StopIcon, dispel: DispelIcon, move: DodgeIcon, defensive: DefensiveIcon, focus: AddsIcon };
