"use client";

import { EyeOff } from "lucide-react";
import type { TransmogSlot } from "@/lib/wow/transmog/model";
import { SlotGlyph } from "./TransmogSlotGlyph";
import { TransmogIcon } from "./TransmogIcon";
import { transmogCopy } from "./transmogCopy";
import { qualityStyle } from "./TransmogPicker";
import type { TransmogOutfit } from "./useTransmogOutfit";
import styles from "./transmog.module.css";

/** A slot of the doll with the worn look, or its outline. */
export function TransmogSlotButton({ lang, slot, outfit, selected, compact = false, panelId, onClick }: {
  lang: "ru" | "en"; slot: TransmogSlot; outfit: TransmogOutfit; selected: boolean; compact?: boolean; panelId: string; onClick: () => void;
}) {
  const c = transmogCopy[lang], look = outfit.looks[slot], hidden = outfit.state.hidden.includes(slot);
  return (
    <button type="button" className={compact ? `${styles.slot} ${styles.slotCompact}` : styles.slot} style={look ? qualityStyle(look.quality) : undefined}
      aria-pressed={selected} data-hidden={hidden || undefined} data-empty={look ? undefined : ""} data-slot={slot} data-busy={outfit.busySlots.includes(slot) || undefined}
      data-previewing={outfit.preview?.slot === slot || undefined} aria-controls={panelId}
      aria-label={c.slotButton(c.slots[slot], look?.name ?? null, hidden)} title={look ? `${c.slots[slot]}: ${look.name}` : c.slots[slot]}
      onClick={onClick}>
      {look ? <TransmogIcon name={look.iconName} itemId={look.itemId} size={56} eager fallback={<SlotGlyph slot={slot} />} /> : <SlotGlyph slot={slot} />}
      {hidden ? <span className={styles.slotHidden} aria-hidden="true"><EyeOff /></span> : null}
    </button>
  );
}
