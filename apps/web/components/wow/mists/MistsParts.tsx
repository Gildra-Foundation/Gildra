import { DamageIcon, HealerIcon, TankIcon } from "@gildra/atlas-ui/icons/game";
import type { MistsRole as Role } from "@/lib/wow/mists/types";
import styles from "./mists.module.css";

const roleIcons = { tank: TankIcon, healer: HealerIcon, damage: DamageIcon } as const;

export function MistsRole({ role, label }: { role: Role; label: string }) {
  const Icon = roleIcons[role];
  return <span className={styles.role} data-role={role}><Icon aria-hidden="true" />{label}</span>;
}
