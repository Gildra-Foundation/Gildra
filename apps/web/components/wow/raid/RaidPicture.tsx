"use client";

import { useState, type ReactNode } from "react";
import { Maximize2, X } from "lucide-react";
import { AtlasDialog } from "@gildra/atlas-ui/AtlasDialog";
import { raidGuideCopy } from "./raidGuideCopy";
import { useRaidGuide } from "./RaidGuideShell";
import { RaidMap, type RaidMapView } from "./RaidMap";
import styles from "./raidGuide.module.css";

/** A map or an arena on the page: the picture, the choice of its views under it, and a large copy to zoom and draw on. */
export function RaidPicture({ view, framed, sizes, children }: { view: RaidMapView; framed?: boolean; sizes: string; children?: ReactNode }) {
  const { locale } = useRaidGuide();
  const t = raidGuideCopy[locale];
  const [open, setOpen] = useState(false);
  return <>
    <RaidMap {...view} framed={framed} sizes={sizes} />
    <div className={styles.pictureBar}>
      {children}
      <button type="button" className={styles.textButton} onClick={() => setOpen(true)}><Maximize2 aria-hidden="true" />{t.enlarge}</button>
    </div>
    <AtlasDialog open={open} onClose={() => setOpen(false)} label={view.alt} className={styles.pictureDialog}>
      <div className={styles.pictureLarge}>
        <button type="button" className={styles.textButton} onClick={() => setOpen(false)}><X aria-hidden="true" />{t.close}</button>
        <RaidMap {...view} framed tools sizes="(max-width: 1240px) 100vw, 1200px" />
      </div>
    </AtlasDialog>
  </>;
}
