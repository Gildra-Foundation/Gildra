"use client";

import { useSyncExternalStore } from "react";
import { AtlasHidden } from "./AtlasHidden";
import { setSiteMotionReduced, siteMotionReduced, subscribeSiteMotion } from "./motionPreference";
import styles from "./AtlasFrame.module.css";

const copy = {
  en: { label: "Less motion", on: "on", off: "off" },
  ru: { label: "Меньше движения", on: "вкл", off: "выкл" },
} as const;

/** The reader's own "less motion" switch, kept in the browser. `AtlasFrameFooter` has it already. */
export function AtlasMotionToggle({ locale }: { locale: "en" | "ru" }) {
  const reduced = useSyncExternalStore(subscribeSiteMotion, siteMotionReduced, () => false);
  const t = copy[locale];
  return (
    <button type="button" className={styles.motionToggle} aria-pressed={reduced} onClick={() => setSiteMotionReduced(!reduced)}>
      <span className={styles.motionSwitch} aria-hidden="true" />
      {t.label}
      <AtlasHidden>: {reduced ? t.on : t.off}</AtlasHidden>
    </button>
  );
}
