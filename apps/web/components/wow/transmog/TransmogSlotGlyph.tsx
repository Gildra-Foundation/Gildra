import type { SVGProps } from "react";
import {
  BackSlotIcon, ChestSlotIcon, FeetSlotIcon, HandsSlotIcon, HeadSlotIcon, LegsSlotIcon, MainHandSlotIcon, OffHandSlotIcon, ShoulderSlotIcon, WaistSlotIcon, WristSlotIcon,
} from "@gildra/atlas-ui/icons/sections";
import type { TransmogSlot } from "@/lib/wow/transmog/model";
import styles from "./transmog.module.css";

/** The shirt and the tabard are transmog-only slots, so the kit's set has no icon for them. */
const outline = (d: string) => function Outline(props: SVGProps<SVGSVGElement>) {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinejoin="round" strokeLinecap="round" {...props}><path d={d} /></svg>;
};
const glyphs = {
  head: HeadSlotIcon, shoulder: ShoulderSlotIcon, back: BackSlotIcon, chest: ChestSlotIcon,
  shirt: outline("M8 4l-4 3 2 4 2-1v10h8V10l2 1 2-4-4-3-4 3z"), tabard: outline("M7 4h10v14l-5 3-5-3zM7 9h10"),
  wrist: WristSlotIcon, hands: HandsSlotIcon, waist: WaistSlotIcon, legs: LegsSlotIcon, feet: FeetSlotIcon, "main-hand": MainHandSlotIcon, "off-hand": OffHandSlotIcon,
};

/** Outline of an empty paper-doll slot, as the game draws an empty slot. */
export function SlotGlyph({ slot }: { slot: TransmogSlot }) {
  const Glyph = glyphs[slot];
  return <Glyph className={styles.slotGlyph} aria-hidden="true" />;
}
