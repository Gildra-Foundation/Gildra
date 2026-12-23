import type { CSSProperties, ReactNode } from "react";
import clsx from "clsx";
import { AtlasHidden } from "./AtlasHidden";
import styles from "./AtlasActionBar.module.css";

export type AtlasAction = {
  id: string;
  name: string;
  /** The key that presses it. */
  hotkey?: string;
  /** Address of a square picture; `icon` stands in without it. */
  image?: string;
  icon?: ReactNode;
  /** Seconds left and the length of the whole cooldown. */
  cooldown?: { left: number; of: number };
  /** The next one to press. */
  next?: boolean;
  /** Cannot be used now for another reason than its cooldown. */
  disabled?: boolean;
};

/** A row of abilities with their keys and cooldowns: a rotation, a macro bar, a trainer. On a phone the row breaks in half. */
export function AtlasActionBar({ label, slots, onUse, columns = 12, className }: {
  label: string;
  /** The abilities in order; `null` leaves the slot empty. */
  slots: ReadonlyArray<AtlasAction | null>;
  /** Makes the slots buttons; not called while an ability cools down. */
  onUse?: (id: string) => void;
  /** Slots in one row of a wide screen. */
  columns?: number;
  className?: string;
}) {
  return (
    <ul className={clsx(styles.bar, className)} aria-label={label} style={{ "--bar-columns": columns, "--bar-half": Math.ceil(columns / 2) } as CSSProperties}>
      {slots.map((slot, index) => {
        if (!slot) return <li key={index} className={styles.slot} data-empty="" aria-hidden="true" />;
        const { left = 0, of = 1 } = slot.cooldown ?? {};
        const body = (
          <>
            <span className={styles.art} aria-hidden="true" data-cooling={left > 0 || undefined} style={{ "--cooldown": `${(Math.max(0, Math.min(1, left / of)) * 360).toFixed(0)}deg` } as CSSProperties}>
              {slot.image ? <img src={slot.image} alt="" width={48} height={48} loading="lazy" draggable={false} /> : slot.icon}
              {left > 0 ? <b>{left < 10 ? left.toFixed(1) : Math.ceil(left)}</b> : null}
            </span>
            <AtlasHidden>{slot.name}</AtlasHidden>
            {slot.hotkey ? <kbd>{slot.hotkey}</kbd> : null}
          </>
        );
        return (
          <li key={slot.id}>
            {onUse
              ? <button type="button" className={styles.slot} title={slot.name} data-next={slot.next || undefined} disabled={slot.disabled} aria-disabled={left > 0 || undefined} onClick={() => { if (left <= 0) onUse(slot.id); }}>{body}</button>
              : <span className={styles.slot} title={slot.name} data-next={slot.next || undefined}>{body}</span>}
          </li>
        );
      })}
    </ul>
  );
}
